import { register } from "node:module";
register("./hooks.mjs", import.meta.url);

// Minimal Deno globals used by the functions.
const handlers = [];
globalThis.Deno = {
  serve: (h) => { handlers.push(h); return {}; },
  env: { get: (k) => process.env[k] },
};
globalThis.__viralaiHandlers = handlers;
