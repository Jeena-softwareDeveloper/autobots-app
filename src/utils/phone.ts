const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export function normalizeIndianPhone(rawPhone: string): string | null {
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (!INDIAN_MOBILE_REGEX.test(digits)) {
    return null;
  }

  return `+91${digits}`;
}

export function stripToTenDigits(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function formatDisplayPhone(phoneE164: string): string {
  const ten = stripToTenDigits(phoneE164);
  if (ten.length === 10) {
    return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
  }
  return phoneE164;
}
