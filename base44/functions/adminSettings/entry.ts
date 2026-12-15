// Admin: read or change settings (feature flags, limits, economics, Runway model and rates, safety).
// body: { action: "get" } | { action: "update", key, value }
// Every change is written to the audit log with the value before and after.

import { HttpError, handler, ok, requireAdmin } from "../../shared/http.ts";
import { audit } from "../../shared/records.ts";
import { DEFAULT_SETTINGS, getSettings, SETTING_KEYS } from "../../shared/settings.ts";

Deno.serve(handler(async ({ base44, svc, body }) => {
  const admin = await requireAdmin(base44);
  if (body.action !== "update") {
    return ok({ settings: await getSettings(svc), defaults: DEFAULT_SETTINGS });
  }

  const key = body.key;
  if (!SETTING_KEYS.includes(key)) throw new HttpError("invalid", `Unknown setting "${key}".`);
  const value = body.value;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new HttpError("invalid", "Setting value must be an object.");

  const rows = (await svc.entities.AppSetting.filter({ key }, "created_date", 5)) || [];
  const before = rows[0]?.value;
  if (rows[0]) await svc.entities.AppSetting.update(rows[0].id, { value });
  else await svc.entities.AppSetting.create({ key, value, description: `VIRALAI ${key} settings` });

  await audit(svc, admin, "settings.update", "AppSetting", key, before, value);
  return ok({ settings: await getSettings(svc) });
}));
