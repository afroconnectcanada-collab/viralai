// VIRALAI reusable components: buttons, cards, badges, modal, toasts, empty/loading/error states, form fields.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";

const cx = (...c) => c.filter(Boolean).join(" ");

const VARIANTS = {
  primary: "bg-primary text-primary-ink hover:brightness-110 shadow-[0_8px_30px_-8px_rgb(var(--c-primary)/0.6)]",
  secondary: "bg-surface2 text-ink hover:bg-line",
  ghost: "bg-transparent text-ink hover:bg-surface2",
  danger: "bg-danger/15 text-danger hover:bg-danger/25",
  brand: "brand-gradient text-[#1A0710] hover:brightness-110 shimmer",
};
const SIZES = { sm: "h-9 px-3 text-sm", md: "h-11 px-5 text-[15px]", lg: "h-14 px-7 text-base" };

export function Button({ as, to, href, variant = "primary", size = "md", loading, disabled, className, children, ...rest }) {
  const cls = cx(
    "focus-ring inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
    VARIANTS[variant], SIZES[size], className,
  );
  const content = <>{loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{children}</>;
  if (to) return <Link to={to} className={cls} {...rest}>{content}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{content}</a>;
  const Comp = as || "button";
  return <Comp className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>{content}</Comp>;
}

export function Card({ className, children, ...rest }) {
  return <div className={cx("rounded-xl2 border border-line bg-surface p-5", className)} {...rest}>{children}</div>;
}

export function Badge({ tone = "default", className, children }) {
  const tones = {
    default: "bg-surface2 text-muted",
    primary: "bg-primary/15 text-primary",
    success: "bg-success/15 text-success",
    warning: "bg-warning/15 text-warning",
    danger: "bg-danger/15 text-danger",
    ai: "bg-black/60 text-white backdrop-blur",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-caption font-semibold", tones[tone], className)}>{children}</span>;
}

export function Spinner({ className }) {
  return <Loader2 className={cx("h-5 w-5 animate-spin text-muted", className)} aria-label="Loading" />;
}

export function Skeleton({ className }) {
  return <div className={cx("skeleton", className)} aria-hidden />;
}

export function EmptyState({ icon: Icon = Info, title, body, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl2 border border-dashed border-line px-6 py-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-surface2"><Icon className="h-6 w-6 text-muted" aria-hidden /></div>
      <h3 className="text-h3">{title}</h3>
      {body && <p className="max-w-sm text-muted">{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl2 border border-danger/30 bg-danger/10 p-4 text-danger">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div className="flex-1">
        <p className="font-medium">{message}</p>
        {onRetry && <button className="focus-ring mt-2 text-sm font-semibold underline" onClick={onRetry}>Try again</button>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, dismissable = true }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    ref.current?.focus();
    const onKey = (e) => { if (e.key === "Escape" && dismissable) onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [open, dismissable, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={() => dismissable && onClose?.()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface p-6 outline-none sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-h3">{title}</h2>
          {dismissable && <button className="focus-ring rounded-full p-2 hover:bg-surface2" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, error, children, id }) {
  return (
    <label className="block" htmlFor={id}>
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-caption text-danger">{error}</span> : hint ? <span className="mt-1 block text-caption text-muted">{hint}</span> : null}
    </label>
  );
}

export const inputCls = "focus-ring w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-ink placeholder:text-muted/70";

export function Toggle({ checked, onChange, label, description, disabled }) {
  return (
    <label className={cx("flex cursor-pointer items-start justify-between gap-4 py-2", disabled && "opacity-50")}>
      <span>
        <span className="block font-medium">{label}</span>
        {description && <span className="block text-caption text-muted">{description}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={cx("focus-ring relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition", checked ? "bg-primary" : "bg-line")}>
        <span className={cx("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </label>
  );
}

// ── Toasts ──────────────────────────────────────────────────────────────
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((t) => {
    const id = Math.random().toString(36).slice(2);
    const toast = typeof t === "string" ? { message: t } : t;
    setToasts((x) => [...x, { id, tone: "info", ...toast }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), toast.duration || 5000);
  }, []);
  const icons = { info: Info, success: CheckCircle2, error: AlertTriangle };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3" aria-live="polite">
        {toasts.map((t) => {
          const Icon = icons[t.tone] || Info;
          return (
            <div key={t.id} className={cx("pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border bg-surface p-4 shadow-2xl",
              t.tone === "error" ? "border-danger/40" : t.tone === "success" ? "border-success/40" : "border-line")}>
              <Icon className={cx("mt-0.5 h-5 w-5 shrink-0", t.tone === "error" ? "text-danger" : t.tone === "success" ? "text-success" : "text-primary")} aria-hidden />
              <div className="flex-1 text-sm">
                {t.title && <p className="font-semibold">{t.title}</p>}
                <p className="text-muted">{t.message}</p>
                {t.action && <Link to={t.action.to} className="mt-1 inline-block font-semibold text-primary underline">{t.action.label}</Link>}
              </div>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export { cx };
