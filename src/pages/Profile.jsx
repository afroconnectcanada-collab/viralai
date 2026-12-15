import { useEffect, useState } from "react";
import { Coins, LogOut, Moon, Sun } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Badge, Button, Card, EmptyState, ErrorState, Field, inputCls, Skeleton, Toggle, useToast } from "@/components/ui";
import { callFn, login, logout } from "@/lib/api";
import { useApp } from "@/lib/AppState";
import { preparePhoto } from "@/lib/image";

const TYPE_LABELS = {
  grant: "Welcome credits", purchase: "Purchase", subscription_allowance: "Plan allowance", reserve: "Held for a video",
  commit: "Video made", release: "Returned", refund: "Refund", expiry: "Expired", admin_adjustment: "Adjustment",
};

function Credits() {
  const { user, balance } = useApp();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    base44.entities.CreditLedgerEntry.filter({ user_id: user.id }, "-created_date", 50)
      .then((r) => setRows(r || [])).catch((e) => setError(e.message));
  }, [user.id, balance]);
  return (
    <Card id="credits" className="scroll-mt-20">
      <div className="flex items-center justify-between">
        <h2 className="text-h3">Credits</h2>
        <span className="inline-flex items-center gap-1.5 font-display text-h2"><Coins className="h-6 w-6 text-accent" />{balance}</span>
      </div>
      <p className="mt-1 text-sm text-muted">Credits are held when a video starts and only charged when it's ready. Failed videos give them back.</p>
      {error && <ErrorState message={error} />}
      {!rows ? <Skeleton className="mt-4 h-24" /> : !rows.length ? <p className="mt-4 text-muted">No activity yet.</p> : (
        <ul className="mt-4 divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <span>
                <span className="font-medium">{TYPE_LABELS[r.type] || r.type}</span>
                <span className="block text-caption text-muted">{r.reason} · {new Date(r.created_date).toLocaleString()}</span>
              </span>
              <span className={r.amount > 0 ? "font-semibold text-success" : r.amount < 0 ? "font-semibold" : "text-muted"}>
                {r.amount > 0 ? `+${r.amount}` : r.amount === 0 ? "—" : r.amount}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Profile() {
  const { user, profile, setProfile, loading, theme, setTheme, flags } = useApp();
  const toast = useToast();
  const [form, setForm] = useState({ display_name: "", bio: "", profile_visibility: "public" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) setForm({ display_name: profile.display_name || "", bio: profile.bio || "", profile_visibility: profile.profile_visibility || "public" });
  }, [profile]);

  if (loading) return <Skeleton className="h-60" />;
  if (!user) return <EmptyState title="Your profile" body="Log in to see your profile and credits." action={<Button onClick={() => login()}>Log in</Button>} />;

  async function save(e) {
    e.preventDefault(); setBusy(true);
    try { const r = await callFn("updateProfile", form); setProfile(r.profile); toast({ tone: "success", message: "Profile saved" }); }
    catch (err) { toast({ tone: "error", message: err.message }); }
    finally { setBusy(false); }
  }
  async function onAvatar(file) {
    if (!file) return;
    try {
      const prepared = await preparePhoto(file, { minPx: 64 }); // strips EXIF/location before it becomes public
      const up = await base44.integrations.Core.UploadFile({ file: prepared.file });
      const url = up?.file_url || up?.data?.file_url;
      const r = await callFn("updateProfile", { avatar_url: url });
      setProfile(r.profile);
    } catch (err) { toast({ tone: "error", message: err.message || "Upload failed" }); }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <label className="focus-ring relative grid h-20 w-20 cursor-pointer place-items-center overflow-hidden rounded-full bg-surface2 text-2xl font-bold">
          {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : (profile?.display_name || "?")[0]}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => onAvatar(e.target.files?.[0])} aria-label="Change profile photo" />
        </label>
        <div>
          <h1 className="font-display text-h2">{profile?.display_name || user.full_name}</h1>
          {profile?.username && <p className="text-muted">@{profile.username}</p>}
          <Badge tone="primary" className="mt-1 capitalize">{profile?.plan || "free"}</Badge>
        </div>
      </div>

      <Credits />

      <Card>
        <h2 className="text-h3">Edit profile</h2>
        <form onSubmit={save} className="mt-4 space-y-4">
          <Field label="Display name" id="dn"><input id="dn" className={inputCls} maxLength={40} value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></Field>
          <Field label="Bio" hint={`${form.bio.length}/160`} id="bio"><textarea id="bio" rows={2} className={inputCls} maxLength={160} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></Field>
          <Toggle label="Private profile" description="Hide your name on shared video pages." checked={form.profile_visibility === "private"}
            onChange={(v) => setForm({ ...form, profile_visibility: v ? "private" : "public" })} />
          <Button type="submit" loading={busy}>Save</Button>
        </form>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-h3">Settings</h2>
        {flags.light_mode_toggle !== false && (
          <Button variant="secondary" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {theme === "dark" ? "Light mode" : "Dark mode"}
          </Button>
        )}
        <p className="text-sm text-muted">Signed in as {user.email}. To get a copy of your data or delete your account, see the Privacy page.</p>
        <Button variant="ghost" onClick={logout}><LogOut className="h-4 w-4" /> Log out</Button>
      </Card>
    </div>
  );
}
