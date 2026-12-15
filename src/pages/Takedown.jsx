import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Button, Card, ErrorState, Field, inputCls } from "@/components/ui";
import { callFn } from "@/lib/api";

const REASONS = [
  ["shows_me_without_consent", "It shows me, and I didn't agree"],
  ["minor", "It shows someone under 18"],
  ["impersonation", "It impersonates someone"],
  ["copyright", "It uses my copyrighted work"],
  ["other", "Something else"],
];

export default function Takedown() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ requester_name: "", requester_email: "", video_url: params.get("video") || "", reason: "shows_me_without_consent", description: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try { await callFn("submitTakedown", form); setDone(true); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  if (done) return (
    <Card className="mx-auto max-w-lg text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden />
      <h1 className="mt-3 font-display text-h2">Request received</h1>
      <p className="mt-2 text-muted">If the video shows you without consent or shows a minor, we've already hidden it while we review. We'll reply by email.</p>
    </Card>
  );

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-display text-h2">Report a video or request removal</h1>
      <p className="mt-2 text-muted">You don't need a VIRALAI account. If a video shows you without your consent, tell us and we'll act quickly.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Field label="Link to the video" id="url"><input id="url" className={inputCls} value={form.video_url} onChange={set("video_url")} placeholder="https://…/v/…" /></Field>
        <Field label="Reason" id="reason">
          <select id="reason" className={inputCls} value={form.reason} onChange={set("reason")}>
            {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="Details" id="desc"><textarea id="desc" rows={4} className={inputCls} value={form.description} onChange={set("description")} maxLength={2000} /></Field>
        <Field label="Your name" id="name"><input id="name" className={inputCls} value={form.requester_name} onChange={set("requester_name")} maxLength={100} /></Field>
        <Field label="Your email" hint="So we can tell you what we did." id="email"><input id="email" type="email" required className={inputCls} value={form.requester_email} onChange={set("requester_email")} /></Field>
        {error && <ErrorState message={error} />}
        <Button type="submit" loading={busy} className="w-full">Send request</Button>
      </form>
    </div>
  );
}
