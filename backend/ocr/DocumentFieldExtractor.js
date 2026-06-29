import { normalizeText }
from './utils/TextNormalizer.js';

import { extractPassportFields }
from './extractors/PassportParser.js';

import { extractAadhaarFields }
from './extractors/AadhaarParser.js';

import { extractDrivingLicenceFields } 
from './extractors/DLParser.js';

import { extractVisaFields } 
from './extractors/VisaParser.js';

import { extractEVisaFields }
from './extractors/eVisaParser.js';

export function extractFields(
  rawText,
  hintDocType = ''
) {

  const text =
    normalizeText(rawText);

  const documentType =
    String(hintDocType || '')
      .trim()
      .toUpperCase();

  switch (documentType) {

    case 'PASSPORT':
      return extractPassportFields(text);
    
    case 'VISA':
      return extractVisaFields(text);

    case 'EVISA':
      return extractEVisaFields(text);

    case 'AADHAAR':
      return extractAadhaarFields(text);
    
    case 'DRIVING LICENCE':
      return extractDrivingLicenceFields(text);

    default:
      return {
        documentType: 'UNKNOWN',

        name: '',
        sex: '',
        dob: '',
        nationality: '',
        documentNumber: '',
        expiryDate: ''
      };
  }
}


