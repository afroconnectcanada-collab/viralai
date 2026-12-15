import { Link } from "react-router-dom";
import { Badge, cx } from "@/components/ui";

const COLLECTION_GRADIENTS = {
  caribbean_vibes: "from-[#00B4A0] via-[#FFD23F] to-[#FF3D7F]",
  funny_transformations: "from-[#7C5CFF] via-[#FF6AD5] to-[#FFD23F]",
  main_character: "from-[#1A1A2E] via-[#B3122E] to-[#FFB800]",
  duo: "from-[#FF3D7F] via-[#FF9A2E] to-[#7C5CFF]",
  seasonal: "from-[#00A86B] via-[#FFD23F] to-[#FF3D7F]",
  other: "from-[#2C2840] via-[#FF3D7F] to-[#FF9A2E]",
};

export const COLLECTIONS = {
  caribbean_vibes: { title: "Caribbean Vibes", blurb: "Our signature collection. Carnival, dancehall and island sunsets." },
  funny_transformations: { title: "Funny Transformations", blurb: "Baby you, future you, cartoon you." },
  main_character: { title: "Main Character Moments", blurb: "Red carpets, trailers and magazine covers." },
  duo: { title: "Duo Styles", blurb: "Two photos, one video. Made for sharing." },
  seasonal: { title: "Seasonal", blurb: "Limited-time styles." },
  other: { title: "More styles", blurb: "" },
};

export default function StyleCard({ style, selected, onSelect, to }) {
  const inner = (
    <>
      <div className={cx("relative aspect-[3/4] overflow-hidden rounded-xl bg-gradient-to-br", COLLECTION_GRADIENTS[style.collection] || COLLECTION_GRADIENTS.other)}>
        {style.preview_url ? (
          <video src={style.preview_url} poster={style.thumbnail_url} className="h-full w-full object-cover" muted playsInline loop autoPlay preload="none" />
        ) : style.thumbnail_url ? (
          <img src={style.thumbnail_url} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="grid h-full w-full place-items-center text-6xl" aria-hidden>{style.emoji || "✨"}</div>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {style.status === "testing" && <Badge tone="warning">Testing (admins only)</Badge>}
          {style.input_count > 1 && <Badge tone="ai">2 photos</Badge>}
          {(style.preview_url || style.thumbnail_url) && style.preview_is_sample && <Badge tone="ai">Sample</Badge>}
        </div>
      </div>
      <div className="mt-2 px-0.5">
        <p className="font-semibold leading-tight">{style.name}</p>
        <p className="text-caption text-muted">{style.credit_cost} credits · {style.duration}s</p>
      </div>
    </>
  );
  const cls = cx("focus-ring block rounded-2xl p-1.5 text-left transition hover:-translate-y-0.5", selected ? "bg-primary/15 ring-2 ring-primary" : "hover:bg-surface2");
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  return <button type="button" className={cls} onClick={() => onSelect?.(style)} aria-pressed={!!selected}>{inner}</button>;
}
