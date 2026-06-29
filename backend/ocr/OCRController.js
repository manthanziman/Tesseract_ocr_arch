import express from 'express';
import multer from 'multer';
import { validateFile } from './utils/FileValidationService.js';
import { runOcrOnBuffer } from './OCRService.js';
import { renderPdfToPngBuffers } from './preprocessing/PDFService.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/ocr', upload.single('image'), async (req, res) => {
  try {
    const file = req.file;
    const v = validateFile(file);
    if (!v.ok) return res.status(400).json({ success: false, error: v.reason });

    const documentType = (req.body && req.body.documentType) ? String(req.body.documentType).trim() : '';
    if (!documentType) return res.status(400).json({ success: false, error: 'documentType is required' });

    const start = Date.now();

    // If PDF, convert pages to high-resolution PNGs and OCR each page
    if (file.mimetype === 'application/pdf') {
      try {
        const pageBuffers = await renderPdfToPngBuffers(file.buffer, { dpi: 400 });
        
        if (!pageBuffers || !pageBuffers.length) return res.status(500).json({ success: false, error: 'Failed to render PDF pages' });

        const pageResults = [];
        for (let i = 0; i < pageBuffers.length; i++) {
          try {
            const pageBuf = pageBuffers[i];
            const r = await runOcrOnBuffer(pageBuf, { documentType }, (m)=>{ /* small operational log */ });
            pageResults.push(r);
          } catch (e) {
            console.error('OCR failed for PDF page', i, e && e.message); // continue other pages
          }
        }

        if (!pageResults.length) return res.status(500).json({ success: false, error: 'OCR failed for all PDF pages' });

        // Merge results: concatenate text, average confidence, merge fields preferring earlier values
        const combinedText = pageResults.map(p=>p.text||'').join('\n\n---PAGE---\n\n');
        const confidences = pageResults.map(p=>typeof p.confidence === 'number' ? p.confidence : 0);
        const avgConfidence = confidences.reduce((s,v)=>s+v,0)/confidences.length;

        const mergedFields = {};
        const previews = []
        for (const p of pageResults) {
          const f = p.fields || {};
          previews.push(...p.previews)
          for (const k of Object.keys(f)) {
            if (!mergedFields[k] && f[k]) mergedFields[k] = f[k];
          }
        }

        const processingTimeMs = Date.now() - start;

        const hocrPages = pageResults.map(p => p.hocr || '');
        const tsvPages = pageResults.map(p => p.tsv || '');

        return res.json({
          success: true,
          text: combinedText,
          confidence: Math.min(1, Math.max(0, avgConfidence || 0)),
          processingTimeMs,
          previews,
          hocr: hocrPages,
          tsv: tsvPages,
          fields: {
            documentType: mergedFields.documentType || '',
            name: mergedFields.name || '',
            sex: mergedFields.sex || '',
            documentNumber: mergedFields.documentNumber || '',
            dob: mergedFields.dob || '',
            nationality: mergedFields.nationality || '',
            expiryDate: mergedFields.expiryDate || '',
          }
        });
      } catch (e) {
        console.error('PDF processing failed:', e && e.message ? e.message : e);
        return res.status(500).json({ success: false, error: 'PDF processing failed' });
      }
    }

    // run OCR pipeline (forward documentType so backend can pick pipelines/workers)
    const result = await runOcrOnBuffer(file.buffer, { documentType }, (m)=>{
      // operational log; do not log document content
      // console.log('OCR:', m);
    });


    // ensure we do not persist any file content
    const processingTimeMs = Date.now() - start;

    return res.json({
      success: true,
      text: result.text,
      hocr: result.hocr || '',
      tsv: result.tsv || '',
      confidence: result.confidence,
      processingTimeMs: processingTimeMs,
      previews: result.previews || [],
      fields: {
        documentType: result.fields.documentType || '',
        name: result.fields.name || '',
        sex: result.fields.sex || '',
        documentNumber: result.fields.documentNumber || '',
        dob: result.fields.dob || '',
        nationality: result.fields.nationality || '',
        expiryDate: result.fields.expiryDate || '',
      }
    });
  } catch (err) {
    console.error('OCR processing failed:', err.message || err);
    return res.status(500).json({ success: false, error: 'OCR processing failed' });
  }
});

export default router;
