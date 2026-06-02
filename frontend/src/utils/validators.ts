const HEB = /[֐-׿]/;
const LATIN_NAME = /^[a-zA-Z\s'\-.]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_IL = /^0[0-9]{9}$/;

export function nameError(v: string): string | null {
  if (!v) return null;
  if (HEB.test(v)) return "Use English characters only.";
  if (/\d/.test(v)) return "Name cannot contain numbers.";
  if (!LATIN_NAME.test(v.trim())) return "Only letters, spaces, hyphens, and apostrophes allowed.";
  if (v.trim().length < 2) return "At least 2 characters required.";
  if (v.trim().length > 60) return "Maximum 60 characters.";
  return null;
}

export function emailError(v: string): string | null {
  if (!v) return null;
  if (!EMAIL_RE.test(v.trim())) return "Enter a valid email address.";
  return null;
}

export function latinFieldError(label: string, v: string): string | null {
  if (!v.trim()) return null;
  if (HEB.test(v)) return "Use English characters only.";
  if (v.trim().length < 2) return `${label} must be at least 2 characters.`;
  return null;
}

export function phoneError(v: string): string | null {
  if (!v.trim()) return null;
  if (!PHONE_IL.test(v.trim())) return "Use Israeli format: 0XXXXXXXXX (10 digits).";
  return null;
}
