import { createWorker } from 'tesseract.js';

// Pool of workers keyed by language string
const workerPool = {};
const initializing = {};

function docTypeToLang(docType = 'DEFAULT') {
  const dt = String(docType || '').toUpperCase();
  switch (dt) {
    case 'AADHAAR':
      return 'eng+hin';
    case 'PASSPORT':
      return 'mrz';
    case 'VISA':
      return 'mrz';
    case 'EVISA':
      return 'eng';
    case 'PAN':
      return 'eng';
    default:
      return 'eng';
  }
}

export async function getTesseractWorker(docType = 'DEFAULT', logger = () => {}) {
  const lang = docTypeToLang(docType);

  if (workerPool[lang]) return workerPool[lang];
  if (initializing[lang]) return initializing[lang];

  initializing[lang] = (async () => {
    // Using Tesseract v7 style createWorker signature (language, cores, options)
    const opts = { 
      logger: (m) => logger(m), 
      output: {
        text: true,
        hocr: true,
        tsv: true
      }
    };

    // Only set langPath for MRZ traineddata located in model_config
    if (lang === 'mrz') opts.langPath = 'model_config';

    const worker = await createWorker(lang, 1, opts);

    workerPool[lang] = worker;
    delete initializing[lang];

    return workerPool[lang];
  })();

  return initializing[lang];
}

export async function terminateWorker(lang) {
  if (lang) {
    const w = workerPool[lang];
    if (w) {
      try { await w.terminate(); } catch (e) { console.error(e); }
      delete workerPool[lang];
    }
    return;
  }

  // terminate all
  const keys = Object.keys(workerPool);
  await Promise.all(keys.map(async (k) => {
    try { await workerPool[k].terminate(); } catch (e) { console.error(e); }
    delete workerPool[k];
  }));
}