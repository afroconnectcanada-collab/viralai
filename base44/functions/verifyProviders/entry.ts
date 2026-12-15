// Admin: checks each provider's credentials and reachability, and records the result.
// Shows "Awaiting API credentials" until RUNWAYML_API_SECRET is added.

import { handler, nowIso, ok, requireAdmin } from "../../shared/http.ts";
import { listProviders } from "../../shared/providers/index.ts";
import { getSecret, SECRET_NAMES } from "../../shared/secrets.ts";
import { getSettings } from "../../shared/settings.ts";

Deno.serve(handler(async ({ base44, svc }) => {
  await requireAdmin(base44);
  const settings = await getSettings(svc);
  const results = [];
  for (const p of listProviders()) {
    const r = await p.verify(settings);
    results.push({ key: p.key, name: p.name, ...r, models: p.listModels(settings) });
    const rows = (await svc.entities.AIProvider.filter({ key: p.key }, "created_date", 1)) || [];
    if (rows[0]) {
      await svc.entities.AIProvider.update(rows[0].id, {
        status: r.status === "connected" ? "operational" : r.status === "error" ? "down" : "unknown",
        last_checked_at: nowIso(),
      });
    }
  }
  return ok({
    providers: results,
    secrets: {
      [SECRET_NAMES.runway]: !!(await getSecret(SECRET_NAMES.runway)),
      [SECRET_NAMES.cron]: !!(await getSecret(SECRET_NAMES.cron)),
    },
    runway: { base_url: settings.runway.base_url, api_version: settings.runway.api_version, default_model: settings.runway.default_model },
  });
}));
