import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Field, inputCls, Modal, ErrorState } from "@/components/ui";
import { callFn } from "@/lib/api";
import { useApp } from "@/lib/AppState";

export default function OnboardingModal() {
  const { user, profile, setProfile, config } = useApp();
  const minAge = config?.limits?.min_age_upload ?? 16;
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState(user?.full_name || "");
  const [age, setAge] = useState(false);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!user || !profile || profile.onboarding_complete) return null;

  const AGE_TEXT = `I confirm I am ${minAge} or older.`;
  const TERMS_TEXT = "I agree to the VIRALAI Terms of Service, Privacy Policy and Community Guidelines.";

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await callFn("completeOnboarding", {
        username, display_name: displayName, age_confirmed: age, terms_accepted: terms,
        age_wording: AGE_TEXT, terms_wording: TERMS_TEXT,
      });
      setProfile(r.profile);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open title="Welcome to VIRALAI 🎉" dismissable={false}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-muted">Pick a username and you're ready to create.</p>
        <Field label="Username" hint="3–24 characters: lowercase letters, numbers, underscores" id="ob-username">
          <input id="ob-username" className={inputCls} value={username} autoComplete="username"
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} maxLength={24} required />
        </Field>
        <Field label="Display name" id="ob-name">
          <input id="ob-name" className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={40} />
        </Field>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--c-primary))]" checked={age} onChange={(e) => setAge(e.target.checked)} />
          <span>{AGE_TEXT}</span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--c-primary))]" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>I agree to the <Link className="underline" to="/terms" target="_blank">Terms of Service</Link>, <Link className="underline" to="/privacy" target="_blank">Privacy Policy</Link> and <Link className="underline" to="/guidelines" target="_blank">Community Guidelines</Link>.</span>
        </label>
        {error && <ErrorState message={error} />}
        <Button type="submit" className="w-full" size="lg" loading={busy} disabled={!username || !age || !terms}>Let's go</Button>
      </form>
    </Modal>
  );
}
