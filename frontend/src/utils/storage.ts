const USER_ID_KEY = "studymatch_user_id";
const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

function notify() {
  window.dispatchEvent(new Event("auth-changed"));
}

/* ================= USER ================= */

export function setUserId(id: number) {
  localStorage.setItem(USER_ID_KEY, String(id));
  notify();
}

export function getUserId(): number | null {
  const v = localStorage.getItem(USER_ID_KEY);
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function clearUserId() {
  localStorage.removeItem(USER_ID_KEY);
  notify();
}

/* ================= ACCESS TOKEN ================= */

export function setToken(t: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, t);
  notify();
}

export function getToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function clearToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  notify();
}

/* ================= REFRESH TOKEN ================= */

export function setRefreshToken(t: string) {
  localStorage.setItem(REFRESH_TOKEN_KEY, t);
  notify();
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function clearRefreshToken() {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  notify();
}

/* ================= FULL AUTH CLEANUP ================= */

export function clearAuth() {
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  notify();
}