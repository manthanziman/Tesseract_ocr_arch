import { getTesseractWorker } from './ocrWorker.js';
import { preprocessBuffer } from './preprocessing/ImagePreprocessingService.js';
import { extractFields } from './DocumentFieldExtractor.js';
import { createWorker, OEM  } from 'tesseract.js';
import { correctOrientation } from './preprocessing/orientation.js'
// import { parseHocrData } from './hOCRParser.js'

export async function runOcrOnBuffer(buffer, options = {}, logger = () => {}) {
  const start = Date.now();
  // Preprocess image
  logger('preprocessing:start');
  // Choose preprocess options by documentType hint to improve accuracy
  const docType = (options && options.documentType) ? String(options.documentType).toUpperCase() : 'UNKNOWN';

  const preprocessDefaults = {
    AADHAAR: { targetWidth: 3000, cropAadhaar: true, leftFraction: 0.25, topFraction: 0.18, rightFraction: 0.80,  bottomFraction: 0.88 },
    PASSPORT: { targetWidth: 3500, cropMRZ: true, mrzFraction: 0.25 },
    VISA: { targetWidth: 3500, cropMRZ: true, mrzFraction: 0.30, blur: true },
    EVISA: { targetWidth: 4500, cropEVisa: true, leftFraction: 0.05, topFraction: 0.32, rightFraction: 0.95,  bottomFraction: 0.60 },
    PAN: { targetWidth: 2500 },
    'DRIVING LICENCE': { targetWidth: 3000, cropDL: true, leftFraction: 0.01, topFraction: 0.12, rightFraction: 0.80,  bottomFraction: 0.75 },
    DEFAULT: { targetWidth: 2500 }
  };

  const prepOptions = preprocessDefaults[docType] || preprocessDefaults.DEFAULT;
  // correctOrientation returns { corrected, detectedAngle, appliedCorrection, confidence }
  const { corrected, detectedAngle, confidence: orientationConfidence } = await correctOrientation(buffer);
  // console.log({ detectedAngle, orientationConfidence });

  const prep = await preprocessBuffer(corrected, { ...(options.preprocess || {}), ...prepOptions });
  logger('preprocessing:done');

  // Run tesseract
  logger('ocr:start');
  

  const worker = await getTesseractWorker(docType, (m) => logger({ phase: 'tesseract', m }));

  // Configure worker parameters based on document type
  const paramsByDoc = {
    AADHAAR: {
      // tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz/: ',
      tessedit_pageseg_mode: '6'
    },
    PASSPORT: {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
      tessedit_pageseg_mode: '6'
    },
    VISA: {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
      tessedit_pageseg_mode: '6'
    },
    EVISA: {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz/< ',
      tessedit_pageseg_mode: '6'
    },
    PAN: {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/',
      tessedit_pageseg_mode: '7'
    },
    'DRIVING LICENCE': {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/:- ',
      tessedit_pageseg_mode: '6'
    },
    DEFAULT: {
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz/< ',
      tessedit_pageseg_mode: '6'
    }
  };

  const chosenParams = paramsByDoc[docType] || paramsByDoc.DEFAULT;
  try {
    await worker.setParameters({
      ...chosenParams
      // tessjs_create_hocr: '1',
      // tessjs_create_tsv: '1',
    });
  } catch (e) {
    // setParameters may not be supported by older tesseract.js versions; ignore
    logger('tesseract:params:set:error');
  }

  const { data } = await worker.recognize(prep.buffer, {}, {
    text: true,
    hocr: true,
    tsv: true
  });

  console.log('tesseract data:', data);
  // console.log('hOCR data: ', parseHocrData(data.hocr))
  // Compute average confidence
  let confidence = 0;
  try {
    const words = data?.words || [];
    if (words.length) {
      confidence = words.reduce((s,w)=>s+(w.confidence||0),0) / words.length / 100;
    } else {
      confidence = (data?.confidence || 0) / 100;
    }
  } catch (e) { confidence = (data?.confidence || 0) / 100; }

  logger('ocr:done');

  const rawText = data?.text || '';
  const rawHocr = data?.hocr || '';
  const rawTsv = data?.tsv || '';
  const fields = extractFields(rawText, docType);

  const processingTimeMs = Date.now() - start;

  return {
    text: rawText,
    hocr: rawHocr,
    tsv: rawTsv,
    confidence: Math.min(1, Math.max(0, confidence || 0)),
    processingTimeMs,
    fields,
    skewAngle: prep.skewAngle || 0,
    previews: prep.previews || [],
  };
}
