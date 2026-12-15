import { Sparkles } from "lucide-react";

// Plays muted by default (never autoplays with sound). Always shows the "Made with AI" label.
// Free-plan videos also show a VIRALAI watermark overlay in the app.
// Note: this overlay is not burned into downloaded files — that needs server video processing (see docs).
export default function VideoPlayer({ src, poster, watermark = true, ratio = "9 / 16", className = "", autoPlay = true }) {
  return (
    <div className={`relative overflow-hidden rounded-xl2 bg-black ${className}`} style={{ aspectRatio: ratio }}>
      {src ? (
        <video src={src} poster={poster} className="h-full w-full object-contain" playsInline muted autoPlay={autoPlay} loop controls preload="metadata" />
      ) : null}
      <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur">
        <Sparkles className="h-3.5 w-3.5" aria-hidden /> Made with AI
      </span>
      {watermark && (
        <span className="pointer-events-none absolute bottom-14 right-3 font-display text-sm font-extrabold tracking-tight text-white/70 drop-shadow">
          VIRALAI
        </span>
      )}
    </div>
  );
}

export function ratioToCss(ratio) {
  const [w, h] = String(ratio || "720:1280").split(":").map(Number);
  return w && h ? `${w} / ${h}` : "9 / 16";
}
