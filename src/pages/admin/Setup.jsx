import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, Clock } from "lucide-react";
import { Badge, Button, Card, ErrorState, Skeleton, useToast } from "@/components/ui";
import { callFn } from "@/lib/api";
import { useApp } from "@/lib/AppState";

const STATUS = {
  connected: { tone: "success", label: "Implemented — connected", Icon: CheckCircle2 },
  awaiting_credentials: { tone: "warning", label: "Awaiting API credentials", Icon: Clock },
  error: { tone: "danger", label: "Error", Icon: CircleAlert },
};

export default function Setup() {
  const toast = useToast();
  const { loadConfig } = useApp();
  const [check, setCheck] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const verify = useCallback(() => callFn("verifyProviders").then(setCheck).catch((e) => setError(e.message)), []);
  useEffect(() => { verify(); }, [verify]);

  async function seed() {
    setBusy(true);
    try {
      const r = await callFn("seedDefaults");
      toast({ tone: "success", title: "Starter data ready", message: `Created ${r.created.templates} styles, ${r.created.settings} settings, ${r.created.models} models.` });
      loadConfig();
    } catch (e) { toast({ tone: "error", message: e.message }); }
    finally { setBusy(false); }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <h2 className="text-h3">1. Create starter data</h2>
        <p className="text-sm text-muted">Adds the Runway provider and models, default settings, and the 11 launch styles (as "testing"). Safe to run again — it never overwrites your edits.</p>
        <Button onClick={seed} loading={busy}>Create starter data</Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-h3">2. Secrets</h2>
        <p className="text-sm text-muted">Add these in Base44 → Dashboard → Secrets. They never reach the browser.</p>
        {!check ? <Skeleton className="h-16" /> : (
          <ul className="space-y-2 text-sm">
            {Object.entries(check.secrets).map(([k, v]) => (
              <li key={k} className="flex items-center justify-between gap-3">
                <code className="rounded bg-surface2 px-2 py-0.5">{k}</code>
                {v ? <Badge tone="success">set</Badge> : <Badge tone={k === "RUNWAYML_API_SECRET" ? "danger" : "default"}>{k === "RUNWAYML_API_SECRET" ? "missing — required" : "optional"}</Badge>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-3 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="text-h3">3. Video provider</h2>
          <Button size="sm" variant="secondary" onClick={verify}>Check again</Button>
        </div>
        {error && <ErrorState message={error} />}
        {!check ? <Skeleton className="h-20" /> : check.providers.map((p) => {
          const s = STATUS[p.status] || STATUS.error;
          return (
            <div key={p.key} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <s.Icon className="h-5 w-5" aria-hidden /><span className="font-semibold">{p.name}</span><Badge tone={s.tone}>{s.label}</Badge>
              </div>
              <p className="text-sm text-muted">{p.detail}</p>
              <p className="text-caption text-muted">API {check.runway.base_url} · X-Runway-Version {check.runway.api_version} · default model {check.runway.default_model}</p>
              <ul className="text-caption text-muted">
                {p.models.map((m) => <li key={m.id}>{m.id}: {m.providerCreditsPerSecond} credits/s × ${m.usdPerProviderCredit} · ratios {m.ratios.join(", ")} · {m.durations.join("/")}s</li>)}
              </ul>
            </div>
          );
        })}
      </Card>

      <Card className="space-y-2 lg:col-span-2">
        <h2 className="text-h3">4. Schedule the job sweeper</h2>
        <p className="text-sm text-muted">
          In Base44, create a workflow that runs every 5 minutes and calls the <code>sweepJobs</code> function. It finishes, times out and refunds jobs even when users close the app.
          Until then, jobs still progress whenever the user (or an admin on the Jobs tab) has the app open.
        </p>
      </Card>
    </div>
  );
}
