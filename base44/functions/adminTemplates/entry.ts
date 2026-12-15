// Admin: list, create and edit creation styles, including the hidden prompt.
// body: { action: "list" } | { action: "save", template: {...} }

import { HttpError, handler, ok, requireAdmin, str } from "../../shared/http.ts";
import { audit } from "../../shared/records.ts";

const FIELDS = [
  "slug", "name", "description", "collection", "emoji", "preview_url", "preview_is_sample", "thumbnail_url",
  "prompt_text", "safety_notes", "provider_key", "model_id", "ratio", "duration", "credit_cost", "required_plan",
  "input_count", "allow_user_prompt", "status", "featured", "sort_order",
];

Deno.serve(handler(async ({ base44, svc, body }) => {
  const admin = await requireAdmin(base44);
  if (body.action !== "save") {
    const templates = (await svc.entities.StyleTemplate.list("sort_order", 500)) || [];
    return ok({ templates });
  }

  const input = body.template || {};
  const data: Record<string, unknown> = {};
  for (const f of FIELDS) if (input[f] !== undefined) data[f] = input[f];
  if (data.slug !== undefined) {
    data.slug = str(data.slug, 60).toLowerCase();
    if (!/^[a-z0-9-]{3,60}$/.test(data.slug as string)) throw new HttpError("invalid", "Slug: lowercase letters, numbers and dashes.");
  }
  if (data.credit_cost !== undefined && (!Number.isInteger(Number(data.credit_cost)) || Number(data.credit_cost) < 0)) {
    throw new HttpError("invalid", "Credit cost must be a whole number, 0 or more.");
  }
  if (data.credit_cost !== undefined) data.credit_cost = Number(data.credit_cost);
  if (data.duration !== undefined) data.duration = Number(data.duration);
  if (data.input_count !== undefined) data.input_count = Number(data.input_count) === 2 ? 2 : 1;
  if (data.status !== undefined && !["testing", "live", "retired"].includes(data.status as string)) throw new HttpError("invalid", "Invalid status.");

  if (input.id) {
    const before = await svc.entities.StyleTemplate.get(input.id);
    if (!before) throw new HttpError("not_found", "Style not found.");
    if (data.slug && data.slug !== before.slug) {
      const clash = (await svc.entities.StyleTemplate.filter({ slug: data.slug }, "created_date", 2)) || [];
      if (clash.some((t: any) => t.id !== before.id)) throw new HttpError("invalid", "Another style already uses that slug.");
    }
    await svc.entities.StyleTemplate.update(before.id, data);
    await audit(svc, admin, "template.update", "StyleTemplate", before.id, before, data);
    return ok({ template: await svc.entities.StyleTemplate.get(before.id) });
  }

  if (!data.slug || !data.name || !data.prompt_text) throw new HttpError("invalid", "Slug, name and prompt are required.");
  const clash = (await svc.entities.StyleTemplate.filter({ slug: data.slug }, "created_date", 1)) || [];
  if (clash.length) throw new HttpError("invalid", "Another style already uses that slug.");
  const created = await svc.entities.StyleTemplate.create({ status: "testing", provider_key: "runway", ...data });
  await audit(svc, admin, "template.create", "StyleTemplate", created.id, undefined, data);
  return ok({ template: created });
}));
