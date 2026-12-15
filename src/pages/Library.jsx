import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Film, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Badge, Button, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { callFn, login } from "@/lib/api";
import { useApp } from "@/lib/AppState";

const ACTIVE = ["queued", "submitted", "processing", "finalizing"];

export default function Library() {
  const { user, loading, styles } = useApp();
  const [jobs, setJobs] = useState(null);
  const [urls, setUrls] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const rows = (await base44.entities.GenerationJob.filter({ user_id: user.id }, "-created_date", 60)) || [];
        const real = rows.filter((j) => !j.is_duplicate);
        const assets = (await base44.entities.MediaAsset.filter({ user_id: user.id, type: "output" }, "-created_date", 60)) || [];
        const live = new Set(assets.filter((a) => !a.deleted).map((a) => a.id));
        const visible = real.filter((j) => j.status !== "completed" || live.has(j.output_asset_id));
        setJobs(visible);
        const ids = visible.filter((j) => j.output_asset_id).map((j) => j.output_asset_id).slice(0, 50);
        if (ids.length) setUrls((await callFn("getMediaUrl", { asset_ids: ids })).urls || {});
      } catch (e) { setError(e.message); }
    })();
  }, [user]);

  if (loading) return <Skeleton className="h-40" />;
  if (!user) return <EmptyState icon={Film} title="Your videos live here" body="Log in to see the videos you've made." action={<Button onClick={() => login()}>Log in</Button>} />;
  if (error) return <ErrorState message={error} />;

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-h2">My videos</h1>
          <p className="text-muted">Private until you share them.</p>
        </div>
        <Button to="/create">New video</Button>
      </div>
      {!jobs ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[9/16]" />)}</div>
      ) : !jobs.length ? (
        <div className="mt-6"><EmptyState icon={Film} title="No videos yet" body="Your first one takes about a minute to set up." action={<Button to="/create">Make my first video</Button>} /></div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {jobs.map((j) => {
            const s = styles.find((x) => x.slug === j.template_slug);
            const url = urls[j.output_asset_id];
            return (
              <li key={j.id}>
                <Link to={`/jobs/${j.id}`} className="focus-ring block overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="relative grid aspect-[9/16] place-items-center bg-surface2">
                    {j.status === "completed" && url ? (
                      <video src={url} className="h-full w-full object-cover" muted playsInline preload="metadata" />
                    ) : ACTIVE.includes(j.status) ? (
                      <Loader2 className="h-8 w-8 animate-spin text-muted" aria-label="In progress" />
                    ) : (
                      <span className="text-4xl" aria-hidden>{s?.emoji || "🎬"}</span>
                    )}
                    <span className="absolute left-2 top-2">
                      {j.status === "completed" ? <Badge tone="ai">Made with AI</Badge> : ACTIVE.includes(j.status) ? <Badge tone="primary">Making…</Badge> : <Badge tone="danger">Not made</Badge>}
                    </span>
                  </div>
                  <div className="p-3">
                    <p className="truncate font-semibold">{s?.name || j.template_slug}</p>
                    <p className="text-caption text-muted">{new Date(j.created_date).toLocaleDateString()}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
