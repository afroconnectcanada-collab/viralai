import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Check, Copy, Download, Link2, Lock, RotateCcw, Share2, Trash2, Wand2, X } from "lucide-react";
import VideoPlayer, { ratioToCss } from "@/components/VideoPlayer";
import { Badge, Button, Card, ErrorState, Field, inputCls, Modal, Skeleton, useToast } from "@/components/ui";
import { callFn } from "@/lib/api";
import { useApp } from "@/lib/AppState";

const ACTIVE = ["queued", "submitted", "processing", "finalizing"];
const WAIT_LINES = [
  "Warming up the AI studio…",
  "Studying your best angle…",
  "Setting the scene…",
  "Rolling camera… 🎬",
  "Adding the magic ✨",
  "Almost there — great things take a minute.",
];

function statusLine(job, tick) {
  if (job.status === "queued" || job.status === "submitted") return "In the queue — your video starts in a moment.";
  if (job.status === "finalizing") return "Saving your video…";
  return WAIT_LINES[tick % WAIT_LINES.length];
}

function ShareBox({ output, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = output.share_id ? `${window.location.origin}/v/${output.share_id}` : "";
  const shared = output.visibility !== "private";

  async function setVisibility(v) {
    setBusy(true);
    try {
      const r = await callFn("updateSharing", { asset_id: output.id, visibility: v });
      onChange({ ...output, ...r.asset });
    } catch (e) { toast({ tone: "error", message: e.message }); }
    finally { setBusy(false); }
  }
  async function share() {
    if (!shared) await setVisibility("unlisted");
    const url = `${window.location.origin}/v/${output.share_id}`;
    if (navigator.share) {
      try { await navigator.share({ title: "My VIRALAI video", text: "Made with VIRALAI ✨", url }); return; } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button onClick={share} loading={busy}><Share2 className="h-4 w-4" /> Share</Button>
        {shared && (
          <Button variant="secondary" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } }}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy link"}
          </Button>
        )}
      </div>
      <p className="flex items-center gap-1.5 text-caption text-muted">
        {shared ? <><Link2 className="h-3.5 w-3.5" /> Anyone with the link can watch.</> : <><Lock className="h-3.5 w-3.5" /> Private — only you can see it.</>}
        {shared && <button className="focus-ring ml-1 font-semibold underline" onClick={() => setVisibility("private")} disabled={busy}>Make private</button>}
      </p>
    </div>
  );
}

export default function Job() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { refresh, styles, profile } = useApp();
  const [job, setJob] = useState(null);
  const [output, setOutput] = useState(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState("");
  const timer = useRef(null);

  const poll = useCallback(async () => {
    try {
      const r = await callFn("checkJob", { job_id: id });
      setJob(r.job); setError("");
      if (r.output) { setOutput(r.output); setTitle(r.output.title || ""); }
      if (!ACTIVE.includes(r.job.status)) { clearInterval(timer.current); refresh(); }
    } catch (e) { setError(e.message); }
  }, [id, refresh]);

  useEffect(() => {
    poll();
    timer.current = setInterval(() => { setTick((t) => t + 1); poll(); }, 5000);
    return () => clearInterval(timer.current);
  }, [poll]);

  async function cancel() {
    try { const r = await callFn("cancelJob", { job_id: id }); setJob(r.job); refresh(); }
    catch (e) { toast({ tone: "error", message: e.message }); }
  }
  async function saveTitle() {
    if (!output) return;
    try { await callFn("updateSharing", { asset_id: output.id, title }); toast({ tone: "success", message: "Saved" }); }
    catch (e) { toast({ tone: "error", message: e.message }); }
  }
  async function remove() {
    try { await callFn("deleteMedia", { asset_id: output.id }); toast({ message: "Video deleted" }); navigate("/library"); }
    catch (e) { toast({ tone: "error", message: e.message }); }
  }
  async function download() {
    try {
      const res = await fetch(output.url);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `viralai-${job.template_slug || "video"}.mp4`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch {
      window.open(output.url, "_blank", "noopener"); // storage didn't allow a direct download; open it instead
    }
  }

  if (error && !job) return <ErrorState message={error} onRetry={poll} />;
  if (!job) return <div className="mx-auto max-w-sm"><Skeleton className="aspect-[9/16]" /></div>;

  const style = styles.find((s) => s.slug === job.template_slug);
  const ratio = ratioToCss(job.settings?.ratio);

  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-[minmax(0,420px)_1fr]">
      <div>
        {job.status === "completed" && output ? (
          <VideoPlayer src={output.url} ratio={ratio} watermark={(profile?.plan || "free") === "free"} />
        ) : (
          <div className="relative grid place-items-center overflow-hidden rounded-xl2 bg-surface2" style={{ aspectRatio: ratio }}>
            {ACTIVE.includes(job.status) ? (
              <>
                <div className="brand-gradient shimmer absolute inset-0 opacity-25" aria-hidden />
                <div className="relative px-6 text-center">
                  <div className="mx-auto mb-4 text-6xl" aria-hidden>{style?.emoji || "🎬"}</div>
                  <p className="font-display text-h3" aria-live="polite">{statusLine(job, tick)}</p>
                  <div className="mx-auto mt-5 h-2 w-48 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((job.progress || 0) * 100)}>
                    <div className="brand-gradient h-full rounded-full transition-all" style={{ width: `${Math.max(8, Math.round((job.progress || 0) * 100))}%` }} />
                  </div>
                  <p className="mt-4 text-sm text-muted">Usually 1–3 minutes. You can leave this page — we'll let you know when it's ready.</p>
                </div>
              </>
            ) : (
              <div className="px-6 text-center">
                <X className="mx-auto h-10 w-10 text-danger" aria-hidden />
                <p className="mt-3 font-semibold">{job.error_message || "This video couldn't be made."}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-5">
        <div>
          <Badge tone={job.status === "completed" ? "success" : ACTIVE.includes(job.status) ? "primary" : "danger"}>
            {job.status === "completed" ? "Ready" : ACTIVE.includes(job.status) ? "Making your video" : job.status === "cancelled" ? "Cancelled" : "Couldn't be made"}
          </Badge>
          <h1 className="mt-2 font-display text-h2">{style?.name || "Your video"}</h1>
          <p className="text-sm text-muted">Started {new Date(job.created_date).toLocaleString()}</p>
        </div>

        {ACTIVE.includes(job.status) && (
          <Card className="space-y-3">
            <p className="text-sm">While you wait:</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" to="/">Browse styles</Button>
              {job.status !== "finalizing" && <Button variant="ghost" onClick={cancel}><X className="h-4 w-4" /> Cancel</Button>}
            </div>
            <p className="text-caption text-muted">{job.credits_reserved} credits are on hold and are only charged when your video is ready.</p>
          </Card>
        )}

        {job.status === "completed" && output && (
          <>
            <ShareBox output={output} onChange={setOutput} />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={download}><Download className="h-4 w-4" /> Download</Button>
              {style && <Button variant="secondary" to={`/create?style=${style.slug}`}><Wand2 className="h-4 w-4" /> Make another</Button>}
              <Button variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> Delete</Button>
            </div>
            <Field label="Title (optional)" id="title">
              <div className="flex gap-2">
                <input id="title" className={inputCls} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="Name your video" />
                <Button variant="secondary" onClick={saveTitle}>Save</Button>
              </div>
            </Field>
            <p className="text-caption text-muted">{job.credits_charged} credits used. Downloads are AI-generated content — please keep the "Made with AI" context when you post.</p>
          </>
        )}

        {(job.status === "failed" || job.status === "cancelled") && (
          <Card className="space-y-3">
            <p>{job.error_message}</p>
            <Button to={`/create?style=${job.template_slug}`}><RotateCcw className="h-4 w-4" /> Try again</Button>
          </Card>
        )}
        {error && <ErrorState message={error} />}
        <Link to="/library" className="inline-block text-sm font-semibold text-muted underline">All my videos</Link>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete this video?">
        <p className="text-muted">It will disappear right away and any share links will stop working. This can't be undone.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Keep it</Button>
          <Button variant="danger" onClick={remove}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
