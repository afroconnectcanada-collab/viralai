// Node module hooks: map Base44-only specifiers to local test doubles so the real backend
// functions can run under Node for automated tests.
const MAP = {
  "npm:@base44/sdk": new URL("./sdk-stub.mjs", import.meta.url).href,
  "base44:runtime": new URL("./runtime-stub.mjs", import.meta.url).href,
};

export async function resolve(specifier, context, next) {
  if (MAP[specifier]) return { url: MAP[specifier], shortCircuit: true };
  return next(specifier, context);
}
