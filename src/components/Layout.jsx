import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Bell, Coins, Film, Home as HomeIcon, Plus, Shield, User } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Logo } from "@/components/Logo";
import OnboardingModal from "@/components/OnboardingModal";
import { Button, cx, useToast } from "@/components/ui";
import { callFn, login } from "@/lib/api";
import { useApp } from "@/lib/AppState";
import { BRAND } from "@/lib/brand";

const ACTIVE = ["queued", "submitted", "processing", "finalizing"];

/** Keeps unfinished videos moving while the user browses anywhere in the app, and announces when they finish. */
function ActiveJobsWatcher() {
  const { user, refresh } = useApp();
  const toast = useToast();
  const seen = useRef(new Set());
  const location = useLocation();

  useEffect(() => {
    if (!user) return;
    let stop = false;
    const tick = async () => {
      try {
        const jobs = await base44.entities.GenerationJob.filter({ user_id: user.id }, "-created_date", 10);
        const active = (jobs || []).filter((j) => ACTIVE.includes(j.status) && !j.is_duplicate);
        for (const j of active) {
          if (location.pathname === `/jobs/${j.id}`) continue; // the job page polls on its own
          const r = await callFn("checkJob", { job_id: j.id }).catch(() => null);
          if (!r || stop || seen.current.has(j.id)) continue;
          if (r.job.status === "completed") {
            seen.current.add(j.id);
            toast({ tone: "success", title: "Your video is ready! 🎬", message: "Tap to watch and share it.", action: { to: `/jobs/${j.id}`, label: "Watch now" } });
            refresh();
          } else if (r.job.status === "failed" || r.job.status === "cancelled") {
            seen.current.add(j.id);
            toast({ tone: "error", title: "Your video couldn't be made", message: r.job.error_message });
            refresh();
          }
        }
      } catch { /* offline — try again next tick */ }
    };
    const id = setInterval(tick, 8000);
    tick();
    return () => { stop = true; clearInterval(id); };
  }, [user, location.pathname, toast, refresh]);
  return null;
}

function CreditPill() {
  const { balance } = useApp();
  return (
    <Link to="/profile#credits" className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-surface2 px-3 py-1.5 text-sm font-semibold" aria-label={`${balance} credits`}>
      <Coins className="h-4 w-4 text-accent" aria-hidden /> {balance}
    </Link>
  );
}

function BottomNav() {
  const { flags, unread } = useApp();
  const item = (to, Icon, label, extra) => (
    <NavLink to={to} end={to === "/"} className={({ isActive }) => cx("focus-ring relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", isActive ? "text-ink" : "text-muted")}>
      <Icon className="h-6 w-6" aria-hidden />{label}{extra}
    </NavLink>
  );
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 backdrop-blur md:hidden" aria-label="Main">
      <div className="mx-auto flex max-w-lg items-end">
        {item("/", HomeIcon, "Home")}
        {item("/library", Film, "My videos")}
        <NavLink to="/create" className="focus-ring -mt-5 flex flex-1 flex-col items-center gap-0.5 text-[11px] font-semibold" aria-label="Create">
          <span className="brand-gradient grid h-14 w-14 place-items-center rounded-2xl text-[#1A0710] shadow-lg"><Plus className="h-7 w-7" strokeWidth={3} aria-hidden /></span>
          <span className="pb-2">Create</span>
        </NavLink>
        {flags.notifications_page !== false
          ? item("/notifications", Bell, "Alerts", unread > 0 && <span className="absolute right-[30%] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" aria-label={`${unread} unread`} />)
          : <span className="flex-1" />}
        {item("/profile", User, "Profile")}
      </div>
    </nav>
  );
}

function TopBar() {
  const { user, isAdmin, flags, unread, loading } = useApp();
  const link = ({ isActive }) => cx("focus-ring rounded-full px-3 py-2 text-sm font-semibold", isActive ? "bg-surface2 text-ink" : "text-muted hover:text-ink");
  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link to="/" className="focus-ring rounded-lg"><Logo /></Link>
        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
          <NavLink to="/" end className={link}>Home</NavLink>
          <NavLink to="/create" className={link}>Create</NavLink>
          {user && <NavLink to="/library" className={link}>My videos</NavLink>}
          {isAdmin && <NavLink to="/admin" className={link}><span className="inline-flex items-center gap-1"><Shield className="h-4 w-4" />Admin</span></NavLink>}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {!loading && user && <CreditPill />}
          {!loading && user && flags.notifications_page !== false && (
            <Link to="/notifications" className="focus-ring relative hidden rounded-full p-2 hover:bg-surface2 md:block" aria-label="Notifications">
              <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-primary" />}
            </Link>
          )}
          {!loading && user && <Link to="/profile" className="focus-ring hidden rounded-full p-2 hover:bg-surface2 md:block" aria-label="Profile"><User className="h-5 w-5" /></Link>}
          {!loading && !user && <Button size="sm" variant="secondary" onClick={() => login()}>Log in</Button>}
          <span className="hidden md:block"><Button size="sm" to="/create"><Plus className="h-4 w-4" />Create</Button></span>
          {isAdmin && <Link to="/admin" className="focus-ring rounded-full p-2 hover:bg-surface2 md:hidden" aria-label="Admin"><Shield className="h-5 w-5" /></Link>}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-16 border-t border-line pb-28 pt-10 md:pb-10">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 text-sm text-muted md:grid-cols-[1fr_auto]">
        <div>
          <Logo />
          <p className="mt-3 max-w-md">Create. Play. Share. Go Viral. Every VIRALAI video is AI-generated and labelled as made with AI.</p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
          <Link className="hover:text-ink" to="/terms">Terms</Link>
          <Link className="hover:text-ink" to="/privacy">Privacy</Link>
          <Link className="hover:text-ink" to="/guidelines">Community Guidelines</Link>
          <Link className="hover:text-ink" to="/takedown">Report a video / Takedown</Link>
          {BRAND.SUPPORT_EMAIL && <a className="hover:text-ink" href={`mailto:${BRAND.SUPPORT_EMAIL}`}>Contact &amp; support</a>}
        </nav>
        <p className="md:col-span-2">© {new Date().getFullYear()} VIRALAI. Made in Canada 🇨🇦</p>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="min-h-full">
      <TopBar />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:pb-10">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
      <OnboardingModal />
      <ActiveJobsWatcher />
    </div>
  );
}
