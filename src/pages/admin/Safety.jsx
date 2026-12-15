import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, ErrorState, Skeleton, useToast } from "@/components/ui";
import { callFn } from "@/lib/api";

export default function Safety() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => callFn("adminModeration").then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function act(body, msg) {
    try { await callFn("adminModeration", body); toast({ tone: "success", message: msg }); load(); }
    catch (e) { toast({ tone: "error", message: e.message }); }
  }

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Skeleton className="h-64" />;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h2 className="text-h3">Takedown requests</h2>
        <p className="text-sm text-muted">Consent, minor and impersonation requests hide the video automatically until you decide.</p>
        <div className="mt-3 space-y-3">
          {!data.takedowns.length && <p className="text-muted">None yet.</p>}
          {data.takedowns.map((t) => (
            <Card key={t.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={t.status === "new" ? "danger" : t.status === "removed" ? "success" : "default"}>{t.status}</Badge>
                <span className="text-sm font-semibold">{t.reason.replace(/_/g, " ")}</span>
                <span className="text-caption text-muted">{new Date(t.created_date).toLocaleString()}</span>
              </div>
              <p className="break-all text-sm">{t.video_url}</p>
              {t.description && <p className="text-sm text-muted">{t.description}</p>}
              <p className="text-caption text-muted">From {t.requester_name || "—"} · {t.requester_email}</p>
              {t.status !== "removed" && t.status !== "rejected" && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="danger" onClick={() => act({ action: "resolve_takedown", id: t.id, status: "removed", notes: "Removed after review" }, "Video removed")}>Remove video</Button>
                  <Button size="sm" variant="secondary" onClick={() => act({ action: "resolve_takedown", id: t.id, status: "rejected", notes: "No violation found" }, "Request rejected")}>Reject</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-h3">Moderation events</h2>
        <div className="mt-3 space-y-2">
          {!data.events.length && <p className="text-muted">None yet.</p>}
          {data.events.map((e) => (
            <Card key={e.id} className="flex items-start justify-between gap-3 p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={e.decision === "blocked" || e.decision === "removed" ? "danger" : "warning"}>{e.decision}</Badge>
                  <span className="text-sm font-semibold">{e.source.replace(/_/g, " ")}</span>
                </div>
                <p className="mt-1 text-caption text-muted">{e.category} · {new Date(e.created_date).toLocaleString()}</p>
              </div>
              {!e.reviewed ? <Button size="sm" variant="secondary" onClick={() => act({ action: "mark_reviewed", event_id: e.id }, "Marked reviewed")}>Reviewed</Button> : <Badge>reviewed</Badge>}
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
