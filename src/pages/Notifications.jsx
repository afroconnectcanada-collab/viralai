import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button, EmptyState, ErrorState, Skeleton, cx } from "@/components/ui";
import { login } from "@/lib/api";
import { useApp } from "@/lib/AppState";

export default function Notifications() {
  const { user, loading, setUnread } = useApp();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const r = (await base44.entities.Notification.filter({ user_id: user.id }, "-created_date", 50)) || [];
        setRows(r);
        const unread = r.filter((n) => !n.read);
        await Promise.all(unread.map((n) => base44.entities.Notification.update(n.id, { read: true }).catch(() => {})));
        setUnread(0);
      } catch (e) { setError(e.message); }
    })();
  }, [user, setUnread]);

  if (loading) return <Skeleton className="h-40" />;
  if (!user) return <EmptyState icon={Bell} title="Notifications" body="Log in to see updates about your videos." action={<Button onClick={() => login()}>Log in</Button>} />;
  if (error) return <ErrorState message={error} />;
  if (!rows) return <Skeleton className="h-40" />;
  if (!rows.length) return <EmptyState icon={Bell} title="All quiet" body="We'll tell you here when your videos are ready." />;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-h2">Notifications</h1>
      <ul className="mt-4 divide-y divide-line rounded-xl2 border border-line bg-surface">
        {rows.map((n) => (
          <li key={n.id}>
            <Link to={n.link || "#"} className={cx("focus-ring block p-4 hover:bg-surface2", !n.read && "bg-primary/5")}>
              <p className="font-semibold">{n.title}</p>
              {n.body && <p className="text-sm text-muted">{n.body}</p>}
              <p className="mt-1 text-caption text-muted">{new Date(n.created_date).toLocaleString()}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
