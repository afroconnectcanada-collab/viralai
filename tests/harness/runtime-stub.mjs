export const secrets = {
  get: (name) => globalThis.__secrets?.[name],
};
