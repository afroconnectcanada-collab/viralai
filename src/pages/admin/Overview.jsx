import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Badge, Button, Card, ErrorState, Skeleton, useToast } from "@/components/ui";
import { callFn } from "@/lib/api";

const fmt = (v, unit = "") => (v === null || v === undefined ? "—" : `${unit === "$" ? "$" : ""}${v}${unit && unit !== "$" ? unit : ""}`);

function Stat({ label, value, note }) {
  return (
    <Card className="p-4">
      <p className="text-caption text-muted">{label}</p>
      <p className="mt-1 font-display text-h2">{value}</p>
      {note && <p className="text-caption text-muted">{note}</p>}
    </Card>
  );
}

export default function Overview() {
  const toast = useToast();
  const [days, setDays] = useState(7);
  const [status, setStatus] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try { setData(await callFn("adminDashboard", { days, status, limit: 100 })); setError(""); }
    catch (e) { setError(e.message); }
  }, [days, status]);
  useEffect(() => { load(); }, [load]);

  async function run(name, label) {
    setBusy(name);
    try {
      const r = await callFn(name);
      toast({ tone: "success", title: label, message: JSON.stringify(r.summary || { fixed: r.mismatches_fixed, attention: r.jobs_needing_attention }) });
      load();
    } catch (e) { toast({ tone: "error", message: e.message }); }
    finally { setBusy(""); }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Skeleton className="h-64" />;
  const m = data.measured;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <select className="rounded-full border border-line bg-surface2 px-3 py-2 text-sm" value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Period">
          {[1, 7, 30, 90].map((d) => <option key={d} value={d}>Last {d} day{d > 1 ? "s" : ""}</option>)}
        </select>
        <Button size="sm" variant="secondary" onClick={load}><RefreshCw className="h-4 w-4" /> Refresh</Button>
        <Button size="sm" variant="secondary" loading={busy === "sweepJobs"} onClick={() => run("sweepJobs", "Sweeper finished")}>Run job sweeper</Button>
        <Button size="sm" variant="secondary" loading={busy === "reconcileLedger"} onClick={() => run("reconcileLedger", "Ledger reconciled")}>Reconcile credits</Button>
      </div>

      <section>
        <h2 className="text-h3">Measured <Badge tone="success">from records</Badge></h2>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Jobs" value={m.jobs} note={`${m.active} running now`} />
          <Stat label="Success rate" value={fmt(m.success_rate_pct, "%")} note={`${m.completed} done · ${m.failed} failed`} />
          <Stat label="Median generation time" value={fmt(m.median_generation_seconds, "s")} />
          <Stat label="Provider cost" value={`$${m.provider_cost_usd}`} note={`${fmt(m.cost_per_successful_generation_usd, "$")} per video`} />
          <Stat label="Credits charged" value={m.credits_charged} />
          <Stat label="Sign-ups" value={m.signups} />
          <Stat label="Median time to first video" value={fmt(m.median_time_to_first_video_seconds, "s")} note="sign-up → first finished video" />
        </div>
      </section>

      <section>
        <h2 className="text-h3">Estimates <Badge tone="warning">assumed values</Badge></h2>
        <p className="text-sm text-muted">{data.estimates.note}</p>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Est. revenue" value={`$${data.estimates.est_revenue_usd}`} />
          <Stat label="Est. gross margin" value={`$${data.estimates.est_gross_margin_usd}`} />
        </div>
      </section>

      <section>
        <h2 className="text-h3">By style</h2>
        <div className="mt-3 overflow-x-auto rounded-xl2 border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface2 text-caption text-muted"><tr>{["Style", "Jobs", "Done", "Failed", "Success", "Provider $", "Credits", "Est. margin $"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
            <tbody>{data.templates.map((t) => (
              <tr key={t.template} className="border-t border-line">
                <td className="px-3 py-2 font-medium">{t.template}</td><td className="px-3 py-2">{t.jobs}</td><td className="px-3 py-2">{t.completed}</td><td className="px-3 py-2">{t.failed}</td>
                <td className="px-3 py-2">{fmt(t.success_rate, "%")}</td><td className="px-3 py-2">{t.provider_cost_usd}</td><td className="px-3 py-2">{t.credits_charged}</td>
                <td className={`px-3 py-2 ${t.est_margin_usd < 0 ? "text-danger" : ""}`}>{t.est_margin_usd}</td>
              </tr>))}</tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-h3">Recent jobs</h2>
          <select className="rounded-full border border-line bg-surface2 px-3 py-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
            <option value="">All statuses</option>
            {["queued", "submitted", "processing", "finalizing", "completed", "failed", "cancelled"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl2 border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface2 text-caption text-muted"><tr>{["Created", "Style", "Model", "Status", "Credits", "Cost $", "Error", "Provider task"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
            <tbody>{data.jobs.map((j) => (
              <tr key={j.id} className="border-t border-line align-top">
                <td className="whitespace-nowrap px-3 py-2">{new Date(j.created_date).toLocaleString()}</td>
                <td className="px-3 py-2">{j.template_slug}</td><td className="px-3 py-2">{j.model}</td>
                <td className="px-3 py-2"><Badge tone={j.status === "completed" ? "success" : j.status === "failed" ? "danger" : "primary"}>{j.status}</Badge><div className="text-caption text-muted">{j.provider_status}</div></td>
                <td className="px-3 py-2">{j.credits_charged || j.credits_reserved} <span className="text-caption text-muted">{j.credit_state}</span></td>
                <td className="px-3 py-2">{j.provider_cost_usd ?? "—"}</td>
                <td className="max-w-[240px] px-3 py-2 text-caption">{j.error_code !== "none" && j.error_code}<div className="text-muted">{j.internal_error}</div></td>
                <td className="px-3 py-2 font-mono text-caption">{j.provider_job_id}</td>
              </tr>))}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
