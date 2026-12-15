import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Flag, Wand2 } from "lucide-react";
import VideoPlayer from "@/components/VideoPlayer";
import { Button, Card, EmptyState, Skeleton } from "@/components/ui";
import { callFn } from "@/lib/api";

export default function Share() {
  const { shareId } = useParams();
  const [video, setVideo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    callFn("getSharedVideo", { share_id: shareId }).then((r) => setVideo(r.video)).catch((e) => setError(e.message));
  }, [shareId]);

  if (error) return <EmptyState title="Video not available" body={error} action={<Button to="/create">Make your own</Button>} />;
  if (!video) return <div className="mx-auto max-w-sm"><Skeleton className="aspect-[9/16]" /></div>;

  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-[minmax(0,420px)_1fr]">
      <VideoPlayer src={video.url} />
      <div className="space-y-5">
        <div>
          {video.title && <h1 className="font-display text-h2">{video.title}</h1>}
          {video.creator && <p className="text-muted">by {video.creator.display_name || `@${video.creator.username}`}</p>}
          {video.caption && <p className="mt-2">{video.caption}</p>}
        </div>
        <Card className="space-y-3">
          <p className="font-display text-h3">Want one starring you?</p>
          <p className="text-muted">Upload a selfie, pick a style, and VIRALAI makes the video. Free to start.</p>
          <Button to={video.style ? `/create?style=${video.style.slug}` : "/create"} variant="brand">
            <Wand2 className="h-4 w-4" /> {video.style ? `Try ${video.style.name}` : "Make my video"}
          </Button>
        </Card>
        <a href={`/takedown?video=${encodeURIComponent(window.location.href)}`} className="inline-flex items-center gap-1.5 text-sm text-muted underline">
          <Flag className="h-4 w-4" /> Report this video or request removal
        </a>
      </div>
    </div>
  );
}
