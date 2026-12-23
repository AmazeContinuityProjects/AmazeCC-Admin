import { getAccessTokenSync, handleUnauthorized } from "./oauth2";

// AmazeCC API (api.amazecc.com primary, backup.amazecc.com failover).
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "https://api.amazecc.com").replace(/\/+$/, "");
export const BACKUP_API_BASE = (process.env.NEXT_PUBLIC_BACKUP_API_BASE ?? "https://backup.amazecc.com").replace(/\/+$/, "");
// Amaze ID (auth.amazecc.com). Static export, so we call it cross-origin -
// the worker answers CORS preflights with `access-control-allow-origin: *`.
export const AUTH_BASE = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.amazecc.com";

export function apiUrl(path: string, base: string = API_BASE) {
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getAdminToken() {
  if (typeof window === "undefined") return null;
  // OIDC access token (authorization_code + PKCE). Refresh is handled by
  // src/lib/oauth2.ts (ensureFreshAccessToken, called on app mount).
  return getAccessTokenSync();
}

async function requestWithBase(base: string, path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = getAdminToken();

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(apiUrl(path, base), {
    ...init,
    headers,
  });
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  try {
    const res = await requestWithBase(API_BASE, path, init);
    // Access token expired mid-session: re-authorize silently.
    if (res.status === 401) handleUnauthorized();
    return res;
  } catch (err) {
    // Network error on primary - try backup.
    if (BACKUP_API_BASE && BACKUP_API_BASE !== API_BASE) {
      const res = await requestWithBase(BACKUP_API_BASE, path, init);
      if (res.status === 401) handleUnauthorized();
      return res;
    }
    throw err;
  }
}

export const fetcher = async (path: string) => {
  const res = await apiFetch(path);

  if (!res.ok) {
    const error = new Error("An error occurred while fetching the data.") as any;
    error.info = await res.json().catch(() => ({}));
    error.status = res.status;
    throw error;
  }

  return res.json();
};
