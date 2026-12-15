import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Badge, Button, Card, ErrorState, Field, inputCls, Modal, Skeleton, Toggle, useToast } from "@/components/ui";
import { callFn } from "@/lib/api";
import { useApp } from "@/lib/AppState";

const EMPTY = {
  slug: "", name: "", description: "", collection: "other", emoji: "✨", prompt_text: "", safety_notes: "",
  model_id: "", ratio: "720:1280", duration: 5, credit_cost: 10, required_plan: "free", input_count: 1,
  allow_user_prompt: true, status: "testing", featured: false, sort_order: 100, preview_url: "", thumbnail_url: "", preview_is_sample: true,
};

function Editor({ value, onClose, onSaved }) {
  const toast = useToast();
  const [t, setT] = useState({ ...EMPTY, ...value });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setT({ ...t, [k]: e?.target ? e.target.value : e });

  async function save() {
    setBusy(true);
    try { await callFn("adminTemplates", { action: "save", template: t }); toast({ tone: "success", message: "Style saved" }); onSaved(); }
    catch (e) { toast({ tone: "error", message: e.message }); }
    finally { setBusy(false); }
  }

  return (
    <Modal open onClose={onClose} title={value?.id ? `Edit ${value.name}` : "New style"}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" id="n"><input id="n" className={inputCls} value={t.name} onChange={set("name")} /></Field>
          <Field label="Slug" id="s"><input id="s" className={inputCls} value={t.slug} onChange={set("slug")} /></Field>
        </div>
        <Field label="Description (shown to users)" id="d"><input id="d" className={inputCls} value={t.description} onChange={set("description")} /></Field>
        <Field label="Hidden prompt (server-side only)" hint="No real people, brands, logos or studio characters." id="p">
          <textarea id="p" rows={5} className={inputCls} value={t.prompt_text} onChange={set("prompt_text")} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Collection" id="c">
            <select id="c" className={inputCls} value={t.collection} onChange={set("collection")}>
              {["caribbean_vibes", "funny_transformations", "main_character", "duo", "seasonal", "other"].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Status" id="st">
            <select id="st" className={inputCls} value={t.status} onChange={set("status")}>
              <option value="testing">testing (admins only)</option><option value="live">live</option><option value="retired">retired</option>
            </select>
          </Field>
          <Field label="Credit cost" id="cc"><input id="cc" type="number" min={0} className={inputCls} value={t.credit_cost} onChange={set("credit_cost")} /></Field>
          <Field label="Duration (s)" id="du"><input id="du" type="number" className={inputCls} value={t.duration} onChange={set("duration")} /></Field>
          <Field label="Default ratio" id="r"><input id="r" className={inputCls} value={t.ratio} onChange={set("ratio")} /></Field>
          <Field label="Model (blank = default)" id="m"><input id="m" className={inputCls} value={t.model_id} onChange={set("model_id")} placeholder="gen4_turbo" /></Field>
          <Field label="Photos needed" id="ic">
            <select id="ic" className={inputCls} value={t.input_count} onChange={set("input_count")}><option value={1}>1</option><option value={2}>2 (duo)</option></select>
          </Field>
          <Field label="Emoji" id="e"><input id="e" className={inputCls} value={t.emoji} onChange={set("emoji")} /></Field>
          <Field label="Sort order" id="so"><input id="so" type="number" className={inputCls} value={t.sort_order} onChange={set("sort_order")} /></Field>
          <Field label="Required plan" id="rp">
            <select id="rp" className={inputCls} value={t.required_plan} onChange={set("required_plan")}><option>free</option><option>plus</option><option>pro</option></select>
          </Field>
        </div>
        <Field label="Preview video URL" hint="Use a real VIRALAI generation (with permission) or mark it as a sample." id="pv"><input id="pv" className={inputCls} value={t.preview_url} onChange={set("preview_url")} /></Field>
        <Toggle label="Preview is sample content" checked={!!t.preview_is_sample} onChange={set("preview_is_sample")} />
        <Toggle label="Users can add their own prompt" checked={!!t.allow_user_prompt} onChange={set("allow_user_prompt")} />
        <Toggle label="Featured on homepage" checked={!!t.featured} onChange={set("featured")} />
        <Field label="Safety notes (admins only)" id="sn"><textarea id="sn" rows={2} className={inputCls} value={t.safety_notes} onChange={set("safety_notes")} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={busy}>Save</Button>
        </div>
      </div>
    </Modal>
  );
}

export default function Styles() {
  const { loadConfig } = useApp();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const load = useCallback(() => callFn("adminTemplates").then((r) => setRows(r.templates)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!rows) return <Skeleton className="h-64" />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted">Test every style on many different selfies before setting it live. Retire styles with low success rates.</p>
        <Button size="sm" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> New style</Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((t) => {
          const done = (t.success_count || 0) + (t.failure_count || 0);
          const rate = done ? Math.round(((t.success_count || 0) / done) * 100) : null;
          const avgCost = t.success_count ? (t.total_provider_cost_usd / t.success_count).toFixed(3) : "—";
          return (
            <Card key={t.id} className="flex items-start gap-3">
              <span className="text-3xl" aria-hidden>{t.emoji}</span>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{t.name}</p>
                  <Badge tone={t.status === "live" ? "success" : t.status === "testing" ? "warning" : "default"}>{t.status}</Badge>
                  {t.input_count > 1 && <Badge>duo</Badge>}
                </div>
                <p className="text-caption text-muted">{t.slug} · {t.credit_cost} credits · {t.duration}s · {t.ratio}</p>
                <p className="mt-1 text-caption text-muted">Success {rate === null ? "—" : `${rate}%`} ({done} runs) · avg cost ${avgCost}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setEditing(t)}>Edit</Button>
            </Card>
          );
        })}
      </div>
      {editing && <Editor value={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); loadConfig(); }} />}
    </div>
  );
}
