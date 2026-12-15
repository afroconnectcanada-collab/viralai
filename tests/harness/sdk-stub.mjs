// In-memory stand-in for the Base44 SDK used by backend functions in tests.
// Entities: list/filter/get/create/update/delete with sort + limit. Service role ignores RLS
// (as on Base44); these tests only exercise backend functions, which use the service role.

let clock = Date.parse("2026-12-14T12:00:00Z");
export const tick = (ms = 1) => (clock += ms);

// Controllable clock: Date.now() and new Date() follow `clock`, so tests can jump ahead in time.
const RealDate = Date;
class FakeDate extends RealDate {
  constructor(...args) { if (args.length) super(...args); else super(clock); }
  static now() { return clock; }
}
globalThis.Date = FakeDate;
const iso = () => new Date(tick()).toISOString();
let seq = 0;

export const db = {};
export const files = {};

function table(name) {
  db[name] ??= new Map();
  return db[name];
}

function sortRows(rows, sort) {
  if (!sort) return rows;
  const desc = sort.startsWith("-");
  const key = desc ? sort.slice(1) : sort;
  return rows.sort((a, b) => {
    const va = a[key] ?? "", vb = b[key] ?? "";
    if (va < vb) return desc ? 1 : -1;
    if (va > vb) return desc ? -1 : 1;
    return String(a.id).localeCompare(String(b.id));
  });
}

function entityApi(name) {
  const t = () => table(name);
  return {
    async list(sort, limit = 50) { return sortRows([...t().values()].map((r) => ({ ...r })), sort).slice(0, limit); },
    async filter(q = {}, sort, limit = 50) {
      const rows = [...t().values()].filter((r) => Object.entries(q).every(([k, v]) => r[k] === v));
      return sortRows(rows.map((r) => ({ ...r })), sort).slice(0, limit);
    },
    async get(id) { const r = t().get(id); if (!r) throw Object.assign(new Error("not found"), { status: 404 }); return { ...r }; },
    async create(data) {
      const id = `${name.toLowerCase()}_${++seq}`;
      const row = { ...data, id, created_date: iso(), updated_date: iso() };
      t().set(id, row);
      return { ...row };
    },
    async update(id, patch) {
      const r = t().get(id);
      if (!r) throw Object.assign(new Error("not found"), { status: 404 });
      Object.assign(r, patch, { updated_date: iso() });
      return { ...r };
    },
    async delete(id) { t().delete(id); return {}; },
  };
}

const entities = new Proxy({}, { get: (_, name) => entityApi(String(name)) });

export const llm = { result: { is_photo_of_real_person: true, face_count: 1, nudity_or_sexual_content: false, violence_or_gore: false, any_person_appears_under_18: false } };

const integrations = {
  Core: {
    async UploadPrivateFile({ file }) {
      const uri = `private/${++seq}-${file.name}`;
      files[uri] = new Uint8Array(await file.arrayBuffer());
      return { file_uri: uri };
    },
    async CreateFileSignedUrl({ file_uri }) { return { signed_url: `https://files.test/${file_uri}` }; },
    async InvokeLLM() { if (llm.throw) throw new Error("llm down"); return llm.result; },
  },
};

export const auth = { user: null };

export function createClientFromRequest() {
  const svc = { entities, integrations };
  return {
    auth: { async me() { if (!auth.user) throw Object.assign(new Error("unauth"), { status: 401 }); return auth.user; } },
    entities,
    integrations,
    asServiceRole: svc,
  };
}

export function reset() {
  for (const k of Object.keys(db)) delete db[k];
  for (const k of Object.keys(files)) delete files[k];
  auth.user = null;
  llm.throw = false;
}
