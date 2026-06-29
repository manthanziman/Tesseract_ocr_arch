export function extractAadhaarFields(text) {

  const lines = text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  let name = '';
  let dob = '';
  let sex = '';
  let documentNumber = '';

  const aadhaarLineIndex =
    lines.findIndex(line =>
      /\b\d{4}\s?\d{4}\s?\d{4}\b/.test(line)
    );

  if (aadhaarLineIndex !== -1) {

    documentNumber =
      lines[aadhaarLineIndex]
        .match(/\d{4}\s?\d{4}\s?\d{4}/)?.[0]
        ?.replace(/\s/g, '') || '';
  }

  const dobIndex =
    lines.findIndex(line =>
      /DOB/i.test(line) ||
      /\d{2}\/\d{2}\/\d{4}/.test(line)
    );

  if (dobIndex !== -1) {

    dob =
      lines[dobIndex]
        .match(/\d{2}\/\d{2}\/\d{4}/)?.[0] || '';

    if (dobIndex >= 1) {

      const candidate =
        lines[dobIndex - 1];

      if (
        /^[A-Za-z .'-]+$/.test(candidate)
      ) {
        name = candidate;
      }
    }
  }

  const genderLine =
    lines.find(line =>
      /MALE|FEMALE|TRANSGENDER/i.test(line)
    );

  if (genderLine) {

    if (/FEMALE/i.test(genderLine))
      sex = 'Female';

    else if (/MALE/i.test(genderLine))
      sex = 'Male';

    else
      sex = 'Other';
  }
  console.log('sex', sex)
  return {
    documentType: 'AADHAAR',

    name,
    sex,
    dob,

    nationality: 'Indian',

    documentNumber,

    expiryDate: ''
  };
}