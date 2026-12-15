import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { callFn, storage } from "@/lib/api";

const Ctx = createContext(null);

export function AppStateProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [balance, setBalance] = useState(0);
  const [unread, setUnread] = useState(0);
  const [config, setConfig] = useState({ flags: {}, limits: {}, economics: {} });
  const [styles, setStyles] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [theme, setThemeState] = useState(() => storage.get("viralai:theme", "dark"));

  const setTheme = useCallback((t) => {
    setThemeState(t);
    storage.set("viralai:theme", t);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    root.classList.add(theme);
  }, [theme]);

  const loadConfig = useCallback(async () => {
    try {
      const r = await callFn("getAppConfig");
      setConfig(r.config);
      setStyles(r.styles || []);
      setIsAdmin(!!r.isAdmin);
    } catch (e) {
      console.error("config load failed", e);
    }
  }, []);

  const refresh = useCallback(async () => {
    let authed = false;
    try { authed = await base44.auth.isAuthenticated(); } catch { authed = false; }
    if (!authed) { setUser(null); setProfile(null); setBalance(0); return; }
    try {
      const r = await callFn("bootstrapUser");
      setUser(r.user); setProfile(r.profile); setBalance(r.balance); setUnread(r.unreadNotifications || 0);
      setConfig(r.config); setIsAdmin(!!r.isAdmin);
    } catch (e) {
      console.error("bootstrap failed", e);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([loadConfig(), refresh()]);
      setLoading(false);
    })();
  }, [loadConfig, refresh]);

  const value = useMemo(() => ({
    loading, user, profile, setProfile, balance, setBalance, unread, setUnread,
    config, styles, isAdmin, theme, setTheme, refresh, loadConfig,
    flags: config.flags || {},
  }), [loading, user, profile, balance, unread, config, styles, isAdmin, theme, setTheme, refresh, loadConfig]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppStateProvider");
  return v;
}
