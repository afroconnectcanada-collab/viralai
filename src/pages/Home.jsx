import { Camera, ChevronDown, Share2, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { Badge, Button, Card, Skeleton } from "@/components/ui";
import StyleCard, { COLLECTIONS } from "@/components/StyleCard";
import { useApp } from "@/lib/AppState";
import { BRAND } from "@/lib/brand";

const FAQ = [
  ["How does VIRALAI work?", "Upload a selfie, pick a style, and our AI turns your photo into a short video, usually in one to a few minutes. You can watch, download and share it."],
  ["Is it free?", "Yes, to start. New accounts get free welcome credits, and free accounts can make a few videos every day. Paid plans with more videos are coming soon."],
  ["What photos work best?", "A clear, well-lit photo of one person facing the camera. For duo styles, one clear photo of each person."],
  ["Can I use a photo of someone else?", "Only with their permission. You'll confirm this every time you upload. Photos that may show anyone under 18, and photos of famous people or politicians, can't be used."],
  ["Who can see my videos?", "Only you, until you choose to share a link. You can delete your videos at any time."],
  ["Are the videos labelled as AI?", "Yes. Every VIRALAI video shows a \"Made with AI\" label in the app."],
];

function Hero() {
  const { user, config } = useApp();
  const grant = config?.economics?.signup_grant_credits;
  return (
    <section className="relative grid items-center gap-10 overflow-hidden py-6 md:grid-cols-[1.1fr_0.9fr] md:py-14">
      <div>
        <Badge tone="primary" className="mb-4"><Sparkles className="h-3.5 w-3.5" /> AI photo-to-video</Badge>
        <h1 className="font-display text-h1 tracking-tight">
          Turn an ordinary photo into <span className="brand-text">extraordinary entertainment.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          Upload a selfie, pick a style, and get a short AI video starring you. Carnival dancer, red-carpet star, baby you. Then share it everywhere.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button to="/create" size="lg" variant="brand"><Camera className="h-5 w-5" /> Make my video</Button>
          <Button href="#styles" size="lg" variant="secondary">See the styles</Button>
        </div>
        {!user && grant > 0 && <p className="mt-4 text-sm text-muted">Free to start: {grant} welcome credits when you sign up.</p>}
        <p className="mt-2 font-display text-sm font-bold tracking-wide text-muted">{BRAND.tagline}</p>
      </div>
      <div className="relative mx-auto w-full max-w-sm" aria-hidden>
        <div className="brand-gradient absolute -inset-6 rounded-[3rem] opacity-30 blur-3xl" />
        <div className="floaty relative mx-auto aspect-[9/16] w-48 overflow-hidden sm:w-64 rounded-[2.2rem] border-4 border-surface2 bg-surface shadow-2xl">
          <div className="brand-gradient shimmer absolute inset-0 opacity-90" />
          <div className="absolute inset-0 grid place-items-center text-[110px]">🪅</div>
          <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white">Made with AI</span>
          <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-black/55 p-3 text-white backdrop-blur">
            <p className="text-xs opacity-80">Style</p>
            <p className="font-display font-bold">Carnival Dancer</p>
          </div>
        </div>
        <p className="mt-3 text-center text-caption text-muted">Illustration — not a real user video</p>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    [Camera, "Upload a selfie", "Any clear photo of you. We remove location data automatically."],
    [Wand2, "Pick a style", "Carnival, red carpet, baby you, and more."],
    [Share2, "Watch & share", "Your video is ready in minutes. Download it or share a link."],
  ];
  return (
    <section className="py-10" aria-labelledby="how">
      <h2 id="how" className="font-display text-h2">How it works</h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {steps.map(([Icon, t, b], i) => (
          <li key={t}><Card className="h-full">
            <div className="flex items-center gap-3">
              <span className="brand-gradient grid h-10 w-10 place-items-center rounded-xl font-display font-extrabold text-[#1A0710]">{i + 1}</span>
              <Icon className="h-5 w-5 text-muted" aria-hidden />
            </div>
            <h3 className="mt-4 text-h3">{t}</h3>
            <p className="mt-1 text-muted">{b}</p>
          </Card></li>
        ))}
      </ol>
    </section>
  );
}

function Styles() {
  const { styles, loading } = useApp();
  const groups = Object.keys(COLLECTIONS)
    .map((key) => ({ key, ...COLLECTIONS[key], items: styles.filter((s) => s.collection === key) }))
    .filter((g) => g.items.length);
  return (
    <section id="styles" className="scroll-mt-20 py-10" aria-labelledby="styles-h">
      <h2 id="styles-h" className="font-display text-h2">Pick your style</h2>
      {loading && <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>}
      {!loading && !groups.length && (
        <Card className="mt-6"><p className="text-muted">New styles are being tested and will appear here soon.</p></Card>
      )}
      {groups.map((g) => (
        <div key={g.key} className="mt-8">
          <h3 className="text-h3">{g.title}</h3>
          {g.blurb && <p className="text-muted">{g.blurb}</p>}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {g.items.map((s) => <StyleCard key={s.slug} style={s} to={`/create?style=${s.slug}`} />)}
          </div>
        </div>
      ))}
    </section>
  );
}

function Trust() {
  return (
    <section className="py-10">
      <Card className="flex flex-col gap-4 md:flex-row md:items-center">
        <ShieldCheck className="h-10 w-10 shrink-0 text-success" aria-hidden />
        <div>
          <h2 className="text-h3">Fun, made safely</h2>
          <p className="mt-1 text-muted">
            Every video is labelled as made with AI. You only upload photos of yourself or people who said yes. We block photos of minors and famous people,
            remove location data from your photos, and keep your videos private until you share them. Anyone can ask us to remove a video that shows them.
          </p>
        </div>
      </Card>
    </section>
  );
}

function Pricing() {
  const { config } = useApp();
  const grant = config?.economics?.signup_grant_credits;
  const daily = config?.limits?.free_daily_generations;
  return (
    <section className="py-10" aria-labelledby="pricing">
      <h2 id="pricing" className="font-display text-h2">Pricing</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card className="border-primary/50">
          <Badge tone="primary">Available now</Badge>
          <h3 className="mt-3 font-display text-h2">Free</h3>
          <ul className="mt-3 space-y-1 text-muted">
            {grant > 0 && <li>✓ {grant} welcome credits</li>}
            {daily > 0 && <li>✓ Up to {daily} videos a day</li>}
            <li>✓ All launch styles</li>
            <li>✓ Download and share links</li>
          </ul>
          <Button to="/create" className="mt-5">Start creating</Button>
        </Card>
        <Card>
          <Badge>Coming soon</Badge>
          <h3 className="mt-3 font-display text-h2">Plus &amp; Pro</h3>
          <p className="mt-3 text-muted">More videos, longer clips, extra styles and no watermark. We'll announce pricing in CAD before launch.</p>
        </Card>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section className="py-10" aria-labelledby="faq">
      <h2 id="faq" className="font-display text-h2">Questions</h2>
      <div className="mt-6 divide-y divide-line rounded-xl2 border border-line bg-surface">
        {FAQ.map(([q, a]) => (
          <details key={q} className="group p-5">
            <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {q}<ChevronDown className="h-5 w-5 shrink-0 transition group-open:rotate-180" aria-hidden />
            </summary>
            <p className="mt-2 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Styles />
      <Trust />
      <Pricing />
      <Faq />
    </>
  );
}
