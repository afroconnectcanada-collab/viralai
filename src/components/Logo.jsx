// VIRALAI wordmark and square icon (also used as favicon.svg and the app icon).
export function LogoIcon({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="vg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF3D7F" /><stop offset=".6" stopColor="#FF9A2E" /><stop offset="1" stopColor="#FFD23F" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#vg)" />
      <path d="M25 19 L47 32 L25 45 Z" fill="#1A0710" />
      <circle cx="47" cy="17" r="5" fill="#1A0710" />
    </svg>
  );
}

export function Logo({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label="VIRALAI">
      <LogoIcon />
      <span className="font-display text-xl font-extrabold tracking-tight">
        VIRAL<span className="brand-text">AI</span>
      </span>
    </span>
  );
}
