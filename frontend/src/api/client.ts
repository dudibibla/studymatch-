import { clearAuth, getRefreshToken, getToken, setToken } from "../utils/storage";

export const API_BASE = import.meta.env.VITE_API_BASE ?? "http://127.0.0.1:8000";

export class ApiError extends Error {
  status: number;
  detail: any;

  constructor(status: number, message: string, detail?: any) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export function isApiError(e: any): e is ApiError {
  return e && typeof e === "object" && e.name === "ApiError" && typeof e.status === "number";
}

type ApiInit = RequestInit & {
  _retry?: boolean;
};

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh: refreshToken }),
      });

      if (!res.ok) {
        clearAuth();
        return null;
      }

      const data = (await res.json()) as { access?: string };
      if (!data?.access) {
        clearAuth();
        return null;
      }

      setToken(data.access);
      return data.access;
    })();

    try {
      return await refreshPromise;
    } finally {
      refreshPromise = null;
    }
  }

  return refreshPromise;
}

export async function apiMultipart<T>(path: string, body: FormData): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { method: "POST", headers, body });

  if (!res.ok) {
    const raw = await res.text().catch(() => "");
    let parsed: any = null;
    try { parsed = raw ? JSON.parse(raw) : null; } catch { parsed = null; }
    const detail = parsed?.detail ?? raw;
    const msg = typeof detail === "string" ? detail : `HTTP ${res.status}`;
    throw new ApiError(res.status, msg, detail);
  }

  return (await res.json()) as T;
}

export async function api<T>(path: string, init?: ApiInit): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (res.status === 401 && !init?._retry) {
    const newAccess = await tryRefreshAccessToken();

    if (newAccess) {
      const retryHeaders: Record<string, string> = {
        "Content-Type": "application/json",
        ...(init?.headers as Record<string, string> | undefined),
        Authorization: `Bearer ${newAccess}`,
      };

      const retryRes = await fetch(`${API_BASE}${path}`, {
        ...init,
        headers: retryHeaders,
      });

      if (!retryRes.ok) {
        const raw = await retryRes.text().catch(() => "");
        let parsed: any = null;

        try {
          parsed = raw ? JSON.parse(raw) : null;
        } catch {
          parsed = null;
        }

        const detail = parsed?.detail ?? raw;
        const msg =
          typeof detail === "string"
            ? detail
            : (detail?.message ?? parsed?.message ?? `HTTP ${retryRes.status}`);

        throw new ApiError(retryRes.status, msg, detail);
      }

      return (await retryRes.json()) as T;
    }
  }

  if (!res.ok) {
    if (res.status === 401) {
      clearAuth();
    }

    const raw = await res.text().catch(() => "");
    let parsed: any = null;

    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = null;
    }

    const detail = parsed?.detail ?? raw;
    const msg =
      typeof detail === "string"
        ? detail
        : (detail?.message ?? parsed?.message ?? `HTTP ${res.status}`);

    throw new ApiError(res.status, msg, detail);
  }

  return (await res.json()) as T;
}