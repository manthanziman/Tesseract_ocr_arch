export function extractDrivingLicenceFields(text) {

  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  let name = '';
  let dob = '';
  let sex = '';
  let documentNumber = '';
  let expiryDate = '';

  const dlMatch = text.match(
    /\b[A-Z]{2}[- ]?\d{2}[- ]?\d{4}[- ]?\d{7}\b/i
  );

  if (dlMatch) {
    documentNumber =
      dlMatch[0].replace(/[- ]/g, '');
  }

  const dobLine = lines.find(line =>
    /DOB|Date of Birth/i.test(line)
  );

  if (dobLine) {
    dob =
      dobLine.match(/\d{2}[\/\-]\d{2}[\/\-]\d{4}/)?.[0] || '';
  } else {
    dob =
      text.match(/\d{2}[\/\-]\d{2}[\/\-]\d{4}/)?.[0] || '';
  }


  const expiryLine = lines.find(line =>
    /Valid Till|Validity|Valid upto|Valid Upto/i.test(line)
  );

  if (expiryLine) {
    expiryDate =
      expiryLine.match(/\d{2}[\/\-]\d{2}[\/\-]\d{4}/)?.[0] || '';
  }


  const nameLine = lines.find(line =>
    /^Name[:\s]/i.test(line)
  );

  if (nameLine) {
    name = nameLine
      .replace(/^Name[:\s]*/i, '')
      .trim();
  }


  const genderLine = lines.find(line =>
    /MALE|FEMALE|OTHER/i.test(line)
  );

  if (genderLine) {

    if (/FEMALE/i.test(genderLine))
      sex = 'Female';

    else if (/MALE/i.test(genderLine))
      sex = 'Male';

    else
      sex = 'Other';
  }

  return {
    documentType: 'DRIVING_LICENSE',

    name,
    sex,
    dob,

    nationality: 'Indian',

    documentNumber,

    expiryDate
  };
}