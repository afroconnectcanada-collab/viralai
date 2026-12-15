import { useEffect, useState } from "react";
import { Button, Card, ErrorState, inputCls, Skeleton, Toggle, useToast } from "@/components/ui";
import { callFn } from "@/lib/api";
import { useApp } from "@/lib/AppState";

const FLAG_HELP = {
  photo_safety_check: "Automated check on every uploaded photo (recommended: on).",
  duo_styles: "Two-photo styles (Hug Me, Dance Battle). Turn on after testing.",
  light_mode_toggle: "Let users switch to light mode.",
  notifications_page: "Show the notifications page and bell.",
  social_feed: "Phase 2 — leave off until the feed is built.",
  explore: "Phase 2 — leave off until discovery is built.",
  challenges: "Phase 4 — leave off.",
  messages: "Phase 4 — leave off.",
  monetization: "Phase 3 — leave off until Stripe is connected.",
  referrals: "Phase 4 — leave off.",
  waitlist_mode: "Pre-launch waitlist (not built yet) — leave off.",
};

function JsonEditor({ k, value, onSave }) {
  const [text, setText] = useState(JSON.stringify(value, null, 2));
  const [err, setErr] = useState("");
  useEffect(() => setText(JSON.stringify(value, null, 2)), [value]);
  return (
    <Card>
      <h2 className="text-h3 capitalize">{k.replace(/_/g, " ")}</h2>
      <textarea className={`${inputCls} mt-3 font-mono text-sm`} rows={Math.min(22, text.split("\n").length + 1)} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      {err && <p className="mt-1 text-caption text-danger">{err}</p>}
      <Button className="mt-3" size="sm" onClick={() => { try { const v = JSON.parse(text); setErr(""); onSave(k, v); } catch { setErr("That isn't valid JSON."); } }}>Save {k}</Button>
    </Card>
  );
}

export default function SettingsPanel() {
  const toast = useToast();
  const { loadConfig } = useApp();
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { callFn("adminSettings").then((r) => setSettings(r.settings)).catch((e) => setError(e.message)); }, []);

  async function save(key, value) {
    try {
      const r = await callFn("adminSettings", { action: "update", key, value });
      setSettings(r.settings); loadConfig();
      toast({ tone: "success", message: `Saved ${key}. Change recorded in the audit log.` });
    } catch (e) { toast({ tone: "error", message: e.message }); }
  }

  if (error) return <ErrorState message={error} />;
  if (!settings) return <Skeleton className="h-64" />;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <h2 className="text-h3">Feature flags</h2>
        <p className="text-sm text-muted">Unfinished features stay hidden from users while their flag is off.</p>
        <div className="mt-3 divide-y divide-line">
          {Object.entries(settings.feature_flags).map(([k, v]) => (
            <Toggle key={k} label={k} description={FLAG_HELP[k]} checked={!!v} onChange={(nv) => save("feature_flags", { ...settings.feature_flags, [k]: nv })} />
          ))}
        </div>
      </Card>
      {["limits", "economics", "runway", "safety"].map((k) => <JsonEditor key={k} k={k} value={settings[k]} onSave={save} />)}
    </div>
  );
}
