// Admin, run once after the first deploy (Admin → Setup → "Create starter data").
// Safe to run again: it only creates records that don't exist yet and never overwrites edits.
// Creates: the Runway provider, its models, default settings, and the launch styles (as "testing").

import { handler, ok, requireAdmin } from "../../shared/http.ts";
import { audit } from "../../shared/records.ts";
import { DEFAULT_MODELS, LAUNCH_TEMPLATES } from "../../shared/seed.ts";
import { DEFAULT_SETTINGS, SETTING_KEYS } from "../../shared/settings.ts";

Deno.serve(handler(async ({ base44, svc }) => {
  const admin = await requireAdmin(base44);
  const created = { providers: 0, models: 0, settings: 0, templates: 0 };

  const providers = (await svc.entities.AIProvider.filter({ key: "runway" }, "created_date", 1)) || [];
  if (!providers.length) {
    await svc.entities.AIProvider.create({ key: "runway", name: "Runway (developer API)", enabled: true, is_default: true, status: "unknown" });
    created.providers++;
  }

  for (const m of DEFAULT_MODELS) {
    const rows = (await svc.entities.AIModel.filter({ provider_key: m.provider_key, model_id: m.model_id }, "created_date", 1)) || [];
    if (!rows.length) { await svc.entities.AIModel.create({ enabled: true, ...m }); created.models++; }
  }

  for (const key of SETTING_KEYS) {
    const rows = (await svc.entities.AppSetting.filter({ key }, "created_date", 1)) || [];
    if (!rows.length) {
      await svc.entities.AppSetting.create({ key, value: (DEFAULT_SETTINGS as any)[key], description: `VIRALAI ${key} settings` });
      created.settings++;
    }
  }

  for (const t of LAUNCH_TEMPLATES) {
    const rows = (await svc.entities.StyleTemplate.filter({ slug: t.slug }, "created_date", 1)) || [];
    if (!rows.length) {
      await svc.entities.StyleTemplate.create({
        provider_key: "runway", model_id: "", ratio: "720:1280", duration: 5, credit_cost: 10,
        required_plan: "free", input_count: 1, allow_user_prompt: true, status: "testing",
        featured: false, preview_is_sample: true, success_count: 0, failure_count: 0, total_provider_cost_usd: 0,
        ...t,
      });
      created.templates++;
    }
  }

  await audit(svc, admin, "setup.seed_defaults", undefined, undefined, undefined, created);
  return ok({ created });
}));
