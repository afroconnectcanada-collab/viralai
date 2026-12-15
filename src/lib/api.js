import { base44 } from "@/api/base44Client";

export class AppError extends Error {
  constructor(error = {}, body = {}) {
    super(error.message || "Something went wrong. Please try again.");
    this.code = error.code || "unknown";
    this.body = body;
  }
}

/** Calls a backend function and returns its JSON body. Throws AppError with a friendly message. */
export async function callFn(name, data = {}) {
  let res;
  try {
    res = await base44.functions.invoke(name, data);
  } catch (e) {
    const body = e?.response?.data ?? e?.data;
    if (body?.error) throw new AppError(body.error, body);
    if (e?.status === 401 || e?.response?.status === 401) throw new AppError({ code: "unauthenticated", message: "Please log in to continue." });
    throw new AppError({ code: "network", message: "We couldn't reach VIRALAI. Check your connection and try again." });
  }
  const body = res?.data ?? res;
  if (body && body.ok === false) throw new AppError(body.error, body);
  return body;
}

export function login(next = window.location.href) {
  base44.auth.redirectToLogin(next);
}

export function logout() {
  base44.auth.logout(window.location.origin);
}

/** Random idempotency key (URL-safe, 32 chars). */
export function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const storage = {
  get(k, fallback = null) { try { const v = window.localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { window.localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

export const session = {
  get(k, fallback = null) { try { const v = window.sessionStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { window.sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { window.sessionStorage.removeItem(k); } catch { /* storage unavailable */ } },
};
