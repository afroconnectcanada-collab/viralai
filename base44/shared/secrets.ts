// Reads app secrets on the server. Secrets are added in the Base44 dashboard (Secrets page)
// or with `base44 secrets set NAME=value`. They never reach the browser.
//
// Base44 documents secrets.get() from the built-in "base44:runtime" module; older docs describe
// Deno.env.get(). We try both so the code works on either runtime version.

export const SECRET_NAMES = {
  runway: "RUNWAYML_API_SECRET",
  cron: "CRON_SECRET",
} as const;

export async function getSecret(name: string): Promise<string | undefined> {
  try {
    const runtime: any = await import("base44:runtime");
    const value = runtime?.secrets?.get?.(name);
    if (value) return String(value);
  } catch {
    // module not available on this runtime — fall through
  }
  try {
    const value = Deno.env.get(name);
    if (value) return value;
  } catch {
    // env access not permitted
  }
  return undefined;
}
