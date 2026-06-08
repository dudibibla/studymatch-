const HEB = /[\u0590-\u05FF]/;
const LATIN_NAME = /^[a-zA-Z\s'\-.]+$/;
const CITY_NAME = /^[A-Za-z\u0590-\u05FF\s.'-]+$/;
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

export function cityError(v: string): string | null {
  const city = v.trim();
  if (!city) return null;
  if (city.length < 2) return "City must be at least 2 characters.";
  if (city.length > 100) return "City must be 100 characters or less.";
  if (!CITY_NAME.test(city)) return "Use Hebrew or English letters, spaces, hyphens, apostrophes, or periods.";
  return null;
}

export function phoneError(v: string): string | null {
  if (!v.trim()) return null;
  if (!PHONE_IL.test(v.trim())) return "Use Israeli format: 0XXXXXXXXX (10 digits).";
  return null;
}
