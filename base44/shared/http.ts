// Shared request/response helpers for VIRALAI backend functions.
//
// Convention: app-level errors are returned as HTTP 200 with { ok: false, error: { code, message } }
// so the frontend always receives the friendly message, whatever the SDK does with non-2xx responses.
// Real HTTP status codes are reserved for webhooks and cron calls.

import { createClientFromRequest } from "npm:@base44/sdk";

export type AppError = { code: string; message: string };

export class HttpError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 200) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function ok(data: Record<string, unknown> = {}) {
  return Response.json({ ok: true, ...data });
}

export function fail(code: string, message: string, extra: Record<string, unknown> = {}, status = 200) {
  return Response.json({ ok: false, error: { code, message }, ...extra }, { status });
}

export async function readBody(req: Request): Promise<Record<string, any>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}

export type Ctx = {
  req: Request;
  base44: any; // user-scoped client
  svc: any; // service-role client (bypasses RLS — use only after checking permissions)
  body: Record<string, any>;
};

/** Wraps a handler: builds clients, parses the body, converts thrown HttpErrors into friendly JSON. */
export function handler(fn: (ctx: Ctx) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    try {
      const base44 = createClientFromRequest(req);
      const svc = base44.asServiceRole;
      const body = req.method === "GET" ? {} : await readBody(req);
      return await fn({ req, base44, svc, body });
    } catch (err) {
      if (err instanceof HttpError) return fail(err.code, err.message, {}, err.status);
      console.error("[viralai] unhandled error", err);
      return fail("unknown", "Something went wrong on our side. Please try again.");
    }
  };
}

export async function currentUser(base44: any): Promise<any | null> {
  try {
    const user = await base44.auth.me();
    return user && user.id ? user : null;
  } catch {
    return null;
  }
}

export async function requireUser(base44: any) {
  const user = await currentUser(base44);
  if (!user) throw new HttpError("unauthenticated", "Please log in to continue.");
  return user;
}

export async function requireAdmin(base44: any) {
  const user = await requireUser(base44);
  if (user.role !== "admin") throw new HttpError("forbidden", "This area is for VIRALAI admins only.");
  return user;
}

export function str(v: unknown, max = 500): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, max);
}

export function nowIso() {
  return new Date().toISOString();
}

export function startOfUtcDay(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
}

export function randomId(len = 12) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

/** Earliest record first, by created_date then id (deterministic tie-break for race arbitration). */
export function byCreated(a: any, b: any) {
  const ta = new Date(a.created_date || 0).getTime();
  const tb = new Date(b.created_date || 0).getTime();
  if (ta !== tb) return ta - tb;
  return String(a.id).localeCompare(String(b.id));
}
