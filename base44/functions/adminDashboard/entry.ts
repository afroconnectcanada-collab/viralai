// Admin: jobs, costs and Phase 1 health numbers. Every number says whether it is MEASURED
// (counted from records) or an ESTIMATE (uses an assumed value, e.g. revenue per credit).
// body: { days?: number (default 7), status?: string, limit?: number }

import { handler, ok, requireAdmin, str } from "../../shared/http.ts";
import { getSettings } from "../../shared/settings.ts";

function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

Deno.serve(handler(async ({ base44, svc, body }) => {
  await requireAdmin(base44);
  const settings = await getSettings(svc);
  const days = Math.min(90, Math.max(1, Number(body.days) || 7));
  const since = new Date(Date.now() - days * 86400_000).toISOString();

  const all = ((await svc.entities.GenerationJob.list("-created_date", 2000)) || []).filter((j: any) => !j.is_duplicate);
  const recent = all.filter((j: any) => j.created_date >= since);
  const completed = recent.filter((j: any) => j.status === "completed");
  const failed = recent.filter((j: any) => j.status === "failed");
  const finished = completed.length + failed.length;
  const providerCost = completed.reduce((s: number, j: any) => s + (Number(j.provider_cost_usd) || 0), 0);
  const creditsCharged = completed.reduce((s: number, j: any) => s + (Number(j.credits_charged) || 0), 0);
  const genSeconds = completed
    .filter((j: any) => j.completed_at && j.created_date)
    .map((j: any) => Math.round((new Date(j.completed_at).getTime() - new Date(j.created_date).getTime()) / 1000));

  const events = ((await svc.entities.AnalyticsEvent.filter({ event: "generation_completed" }, "-created_date", 1000)) || [])
    .filter((e: any) => e.created_date >= since);
  const ttfv = events.map((e: any) => e.properties?.time_to_first_video_seconds).filter((x: any) => typeof x === "number");
  const signups = ((await svc.entities.AnalyticsEvent.filter({ event: "signup" }, "-created_date", 1000)) || []).filter((e: any) => e.created_date >= since);

  const byTemplate: Record<string, any> = {};
  for (const j of recent) {
    const k = j.template_slug || "unknown";
    byTemplate[k] ??= { template: k, jobs: 0, completed: 0, failed: 0, provider_cost_usd: 0, credits_charged: 0 };
    byTemplate[k].jobs++;
    if (j.status === "completed") { byTemplate[k].completed++; byTemplate[k].provider_cost_usd += Number(j.provider_cost_usd) || 0; byTemplate[k].credits_charged += Number(j.credits_charged) || 0; }
    if (j.status === "failed") byTemplate[k].failed++;
  }
  const usdPerCredit = settings.economics.usd_value_per_credit;
  const templates = Object.values(byTemplate).map((t: any) => ({
    ...t,
    provider_cost_usd: Math.round(t.provider_cost_usd * 100) / 100,
    success_rate: t.completed + t.failed ? Math.round((t.completed / (t.completed + t.failed)) * 100) : null,
    est_margin_usd: Math.round((t.credits_charged * usdPerCredit - t.provider_cost_usd) * 100) / 100,
  }));

  const statusFilter = str(body.status, 20);
  const limit = Math.min(200, Number(body.limit) || 50);
  const list = (statusFilter ? all.filter((j: any) => j.status === statusFilter) : all).slice(0, limit).map((j: any) => ({
    id: j.id, user_id: j.user_id, template_slug: j.template_slug, model: j.model, status: j.status,
    provider_status: j.provider_status, error_code: j.error_code, internal_error: j.internal_error,
    credits_reserved: j.credits_reserved, credits_charged: j.credits_charged, credit_state: j.credit_state,
    provider_cost_usd: j.provider_cost_usd, provider_job_id: j.provider_job_id, created_date: j.created_date,
    completed_at: j.completed_at, poll_count: j.poll_count,
  }));

  return ok({
    period_days: days,
    measured: {
      jobs: recent.length,
      completed: completed.length,
      failed: failed.length,
      active: all.filter((j: any) => ["queued", "submitted", "processing", "finalizing"].includes(j.status)).length,
      success_rate_pct: finished ? Math.round((completed.length / finished) * 100) : null,
      median_generation_seconds: median(genSeconds),
      provider_cost_usd: Math.round(providerCost * 100) / 100,
      cost_per_successful_generation_usd: completed.length ? Math.round((providerCost / completed.length) * 1000) / 1000 : null,
      credits_charged: creditsCharged,
      signups: signups.length,
      median_time_to_first_video_seconds: median(ttfv),
    },
    estimates: {
      note: `Revenue uses an assumed $${usdPerCredit} per credit (Settings → economics). Replace with real Stripe data in Phase 3.`,
      est_revenue_usd: Math.round(creditsCharged * usdPerCredit * 100) / 100,
      est_gross_margin_usd: Math.round((creditsCharged * usdPerCredit - providerCost) * 100) / 100,
    },
    templates,
    jobs: list,
  });
}));
