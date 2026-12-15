import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Camera, Coins, ImagePlus, ShieldCheck, Wand2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import StyleCard, { COLLECTIONS } from "@/components/StyleCard";
import { Badge, Button, Card, EmptyState, ErrorState, Field, inputCls, Skeleton, cx } from "@/components/ui";
import { callFn, login, newKey, session } from "@/lib/api";
import { useApp } from "@/lib/AppState";
import { compositeDuo, PhotoError, preparePhoto } from "@/lib/image";

const CONSENT_TEXT = "I am the person in this photo, or I have their permission.";
const SECOND_TEXT = "I have the other person's permission to use their photo in this video.";
const DRAFT = "viralai:create-draft";
const RATIOS = [
  { value: "720:1280", label: "Vertical", hint: "Reels, TikTok, Shorts" },
  { value: "960:960", label: "Square", hint: "Feed posts" },
  { value: "1280:720", label: "Wide", hint: "YouTube" },
];

function dataUrlToFile(dataUrl, name) {
  const [meta, b64] = dataUrl.split(",");
  const mime = meta.match(/data:(.*?);/)?.[1] || "image/jpeg";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], name, { type: mime });
}
const fileToDataUrl = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });

function PhotoPicker({ label, photo, onPick, busy }) {
  const ref = useRef(null);
  return (
    <div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="sr-only"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPick(f); }} aria-label={label} />
      <button type="button" onClick={() => ref.current?.click()} disabled={busy}
        className="focus-ring group relative grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-surface2 transition hover:border-primary">
        {photo ? (
          <img src={photo.previewUrl} alt="Your selected photo" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 p-4 text-center text-muted">
            <ImagePlus className="h-10 w-10" aria-hidden />
            <span className="font-semibold text-ink">{label}</span>
            <span className="text-caption">Clear, well-lit, facing the camera</span>
          </span>
        )}
        {photo && <span className="absolute bottom-2 rounded-full bg-black/60 px-3 py-1 text-caption font-semibold text-white">Change photo</span>}
      </button>
    </div>
  );
}

export default function Create() {
  const { styles, loading, user, profile, balance, setBalance, config, flags } = useApp();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const draft = useMemo(() => session.get(DRAFT, {}), []);

  const [slug, setSlug] = useState(params.get("style") || draft.slug || "");
  const style = styles.find((s) => s.slug === slug);
  const isDuo = (style?.input_count || 1) > 1;

  const [photoA, setPhotoA] = useState(null);
  const [photoB, setPhotoB] = useState(null);
  const [consent, setConsent] = useState(false);
  const [second, setSecond] = useState(false);
  const [prompt, setPrompt] = useState(draft.prompt || "");
  const [ratio, setRatio] = useState(draft.ratio || "");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [needCredits, setNeedCredits] = useState(false);
  const submitting = useRef(false);

  // Restore a photo saved before the login redirect.
  useEffect(() => {
    if (draft.photoA) setPhotoA({ file: dataUrlToFile(draft.photoA, "photo.jpg"), previewUrl: draft.photoA });
    if (draft.photoB) setPhotoB({ file: dataUrlToFile(draft.photoB, "photo2.jpg"), previewUrl: draft.photoB });
    if (draft.consent) setConsent(true);
    if (draft.second) setSecond(true);
  }, [draft]);

  useEffect(() => { if (style && !ratio) setRatio(style.ratio || "720:1280"); }, [style, ratio]);

  // A new idempotency key whenever what would be generated changes. The same key is reused on
  // refresh or retry, so the server returns the same job instead of charging twice.
  const keyRef = useRef(draft.key || newKey());
  const fingerprint = `${slug}|${photoA?.previewUrl?.slice(-32)}|${photoB?.previewUrl?.slice(-32)}|${prompt}|${ratio}`;
  const lastFp = useRef(draft.fp || fingerprint);
  if (lastFp.current !== fingerprint) { lastFp.current = fingerprint; keyRef.current = newKey(); }

  function pickStyle(s) {
    setSlug(s.slug); setRatio(s.ratio || "720:1280"); setError("");
    setParams((p) => { p.set("style", s.slug); return p; }, { replace: true });
    if ((s.input_count || 1) === 1) setPhotoB(null);
  }

  async function onPick(which, file) {
    setError("");
    try {
      setBusy("Preparing photo…");
      const p = await preparePhoto(file, { minPx: config?.limits?.min_image_px || 256, maxMb: config?.limits?.max_upload_mb || 10 });
      which === "A" ? setPhotoA(p) : setPhotoB(p);
    } catch (e) {
      setError(e instanceof PhotoError ? e.message : "We couldn't use that photo. Please try another.");
    } finally {
      setBusy("");
    }
  }

  async function saveDraftAndLogin() {
    try {
      session.set(DRAFT, {
        slug, prompt, ratio, consent, second, key: keyRef.current, fp: fingerprint,
        photoA: photoA ? await fileToDataUrl(photoA.file) : null,
        photoB: photoB ? await fileToDataUrl(photoB.file) : null,
      });
    } catch { session.set(DRAFT, { slug, prompt, ratio }); }
    login(`${window.location.origin}/create?style=${encodeURIComponent(slug)}`);
  }

  async function generate() {
    if (submitting.current) return;
    setError(""); setNeedCredits(false);
    if (!user) return saveDraftAndLogin();
    if (!profile?.onboarding_complete) { setError("Finish setting up your account first."); return; }
    submitting.current = true;
    try {
      // 1. Upload the photo (composite for duo styles) and let the server check it.
      setBusy("Checking your photo…");
      const prepared = isDuo ? await compositeDuo(photoA.file, photoB.file) : photoA;
      const up = await base44.integrations.Core.UploadPrivateFile({ file: prepared.file });
      const fileUri = up?.file_uri || up?.data?.file_uri;
      const reg = await callFn("registerUpload", {
        file_uri: fileUri, kind: isDuo ? "duo_composite" : "single",
        consent: { accepted: consent, wording: CONSENT_TEXT },
        second_person: isDuo ? { accepted: second, wording: SECOND_TEXT } : undefined,
      });
      if (!reg.allowed) { setError(reg.message); return; }

      // 2. Create the job (one per idempotency key).
      setBusy("Starting your video…");
      session.set(DRAFT, { slug, prompt, ratio, key: keyRef.current, fp: fingerprint });
      const r = await callFn("createGeneration", {
        idempotency_key: keyRef.current, template_slug: slug, input_asset_ids: [reg.asset.id],
        prompt: style?.allow_user_prompt ? prompt : "", ratio,
      });
      session.del(DRAFT);
      setBalance((b) => Math.max(0, b - (r.job?.credits_reserved || 0)));
      navigate(`/jobs/${r.job.id}`);
    } catch (e) {
      if (e.code === "insufficient_credits") setNeedCredits(true);
      if (e.body?.job?.id && e.code !== "insufficient_credits") { session.del(DRAFT); navigate(`/jobs/${e.body.job.id}`); return; }
      setError(e.message);
    } finally {
      setBusy(""); submitting.current = false;
    }
  }

  const ready = style && photoA && (!isDuo || photoB) && consent && (!isDuo || second);
  const canAfford = !user || balance >= (style?.credit_cost || 0);
  const groups = Object.keys(COLLECTIONS).map((k) => ({ k, ...COLLECTIONS[k], items: styles.filter((s) => s.collection === k) })).filter((g) => g.items.length);

  if (loading) return <div className="grid gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>;
  if (!styles.length) return <EmptyState icon={Wand2} title="Styles are on the way" body="We're testing our first styles. Check back very soon!" />;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div id="styles-list" className={cx(style && "order-2 lg:order-none")}>
        <h1 className="font-display text-h2">Create a video</h1>
        <p className="mt-1 text-muted">Pick a style, add your photo, and we'll do the rest.</p>
        {groups.map((g) => (
          <section key={g.k} className="mt-6" aria-label={g.title}>
            <h2 className="text-h3">{g.title}</h2>
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-4 xl:grid-cols-5">
              {g.items.map((s) => <StyleCard key={s.slug} style={s} selected={s.slug === slug} onSelect={pickStyle} />)}
            </div>
          </section>
        ))}
      </div>

      <aside className={cx("lg:sticky lg:top-20 lg:self-start", style && "order-1 lg:order-none")} aria-label="Your video">
        <Card className="space-y-5">
          {!style ? (
            <p className="flex items-center gap-2 text-muted"><ArrowLeft className="h-4 w-4" /> Choose a style to start</p>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-caption font-semibold uppercase tracking-wide text-muted">Style</p>
                  <a href="#styles-list" className="focus-ring text-caption font-semibold text-primary underline lg:hidden">Change style</a>
                </div>
                <p className="font-display text-h3">{style.emoji} {style.name}</p>
                <p className="text-sm text-muted">{style.description}</p>
              </div>

              <div className={cx("grid gap-3", isDuo ? "grid-cols-2" : "mx-auto w-full max-w-[240px] lg:max-w-none")}>
                <PhotoPicker label={isDuo ? "Photo of you" : "Add your photo"} photo={photoA} busy={!!busy} onPick={(f) => onPick("A", f)} />
                {isDuo && <PhotoPicker label="Photo of your friend" photo={photoB} busy={!!busy} onPick={(f) => onPick("B", f)} />}
              </div>

              <div className="space-y-2">
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--c-primary))]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                  <span>{CONSENT_TEXT}</span>
                </label>
                {isDuo && (
                  <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[rgb(var(--c-primary))]" checked={second} onChange={(e) => setSecond(e.target.checked)} />
                    <span>{SECOND_TEXT}</span>
                  </label>
                )}
                <p className="flex items-center gap-1.5 text-caption text-muted"><ShieldCheck className="h-3.5 w-3.5" /> Location data is removed. Your photo stays private.</p>
              </div>

              {!isDuo && (
                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold">Shape</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {RATIOS.map((r) => (
                      <button key={r.value} type="button" onClick={() => setRatio(r.value)} aria-pressed={ratio === r.value}
                        className={cx("focus-ring rounded-xl border px-2 py-2 text-center text-sm", ratio === r.value ? "border-primary bg-primary/10" : "border-line")}>
                        <span className="block font-semibold">{r.label}</span><span className="block text-[11px] text-muted">{r.hint}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {style.allow_user_prompt && (
                <Field label="Add a twist (optional)" hint={`${prompt.length}/${config?.limits?.max_prompt_chars || 300}`} id="prompt">
                  <textarea id="prompt" rows={2} className={inputCls} maxLength={config?.limits?.max_prompt_chars || 300}
                    placeholder="e.g. confetti falling, big smile" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
                </Field>
              )}

              <div className="flex items-center justify-between rounded-xl bg-surface2 px-4 py-3 text-sm">
                <span className="inline-flex items-center gap-1.5"><Coins className="h-4 w-4 text-accent" /> Costs <b>{style.credit_cost}</b> credits</span>
                {user && <span className="text-muted">You have {balance}</span>}
              </div>
              <p className="text-caption text-muted">You're only charged if your video is made. If anything fails, your credits come back automatically.</p>

              {error && <ErrorState message={error} />}
              {needCredits && (
                <Card className="border-warning/40 bg-warning/10 p-4 text-sm">
                  You're out of credits for this style. Free accounts get new videos daily{flags.monetization ? <> — or <Link className="underline" to="/profile#credits">get more credits</Link></> : ". Paid plans are coming soon"}.
                </Card>
              )}

              <Button size="lg" variant="brand" className="w-full" onClick={generate} disabled={!ready || !!busy || (user && !canAfford)} loading={!!busy}>
                {busy || (user ? <><Camera className="h-5 w-5" /> Generate video</> : "Sign up free & generate")}
              </Button>
              {!user && <p className="text-center text-caption text-muted">You'll create a free account first. Your choices are saved.</p>}
              {style.status === "testing" && <Badge tone="warning">This style is in testing — only admins can see it</Badge>}
            </>
          )}
        </Card>
      </aside>
    </div>
  );
}
