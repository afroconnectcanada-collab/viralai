// Small helpers for side records: audit log, analytics events, notifications, profiles.
// These never throw — a failed side record must not break the main action.

export async function audit(svc: any, actor: any, action: string, target_type?: string, target_id?: string, before?: unknown, after?: unknown) {
  try {
    await svc.entities.AuditLog.create({
      actor_id: actor?.id || "system",
      actor_email: actor?.email || "system",
      actor_role: actor?.role || "system",
      action, target_type, target_id,
      before: before ?? undefined,
      after: after ?? undefined,
    });
  } catch (err) {
    console.error("[viralai] audit failed", action, err);
  }
}

export async function track(svc: any, userId: string | undefined, event: string, properties: Record<string, unknown> = {}) {
  try {
    await svc.entities.AnalyticsEvent.create({ user_id: userId, event, properties });
  } catch (err) {
    console.error("[viralai] track failed", event, err);
  }
}

export async function notify(svc: any, userId: string, type: string, title: string, body: string, link?: string) {
  try {
    await svc.entities.Notification.create({ user_id: userId, type, title, body, link, read: false });
  } catch (err) {
    console.error("[viralai] notify failed", type, err);
  }
}

export async function getProfile(svc: any, userId: string): Promise<any | null> {
  const rows = await svc.entities.Profile.filter({ user_id: userId }, "created_date", 5);
  return rows?.[0] || null;
}
