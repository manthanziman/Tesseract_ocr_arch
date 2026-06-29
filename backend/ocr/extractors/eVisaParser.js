export function extractEVisaFields(text) {

  const cleanText = text
    .replace(/\r/g, '')
    .replace(/\t/g, ' ');

  const extract = (label) => {
    const regex = new RegExp(
      `${label}\\s*[:\\-]?\\s*([^\\n]+)`,
      'i'
    );

    return cleanText.match(regex)?.[1]?.trim() || '';
  };

  const applicationId =
    extract('Application ID');

  const etaNumber =
    extract('ETA Number');

  const passportNumber =
    extract('Passport Number');

  const name =
    extract('Name');

  const dob =
    extract('Date of Birth');

  const gender =
    extract('Gender');

  const nationality =
    extract('Nationality');

  const issueDate =
    extract('e-Visa Issue Date');

  const expiryDate =
    extract('e-Visa Expiry Date');

  const numberOfEntries =
    extract('Number of Entries');

  const permittedDurationOfStay =
    extract('Permitted duration of stay');

  let sex = '';

  if (/female/i.test(gender)) {
    sex = 'Female';
  } else if (/male/i.test(gender)) {
    sex = 'Male';
  } else if (gender) {
    sex = 'Other';
  }

  // Example:
  // ETA for e-Transit Visa
  const visaType =
    cleanText.match(
      /ETA\s+for\s+([^\n]+)/i
    )?.[1]?.trim() || '';

  return {
    documentType: 'E_VISA',

    name,
    sex,
    dob,

    nationality,

    documentNumber: passportNumber,

    applicationId,
    etaNumber,

    visaType,

    issueDate,

    expiryDate,

    numberOfEntries,

    permittedDurationOfStay
  };
}