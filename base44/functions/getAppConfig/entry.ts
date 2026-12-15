// Public: feature flags, public limits and the list of creation styles.
// Hidden prompts and stats are never included. Admins also see styles in "testing".

import { currentUser, handler, ok } from "../../shared/http.ts";
import { getSettings, publicSettings } from "../../shared/settings.ts";

export function publicStyle(t: any) {
  return {
    id: t.id, slug: t.slug, name: t.name, description: t.description, collection: t.collection,
    emoji: t.emoji, preview_url: t.preview_url, preview_is_sample: t.preview_is_sample !== false,
    thumbnail_url: t.thumbnail_url, ratio: t.ratio, duration: t.duration, credit_cost: t.credit_cost,
    required_plan: t.required_plan, input_count: t.input_count || 1, allow_user_prompt: t.allow_user_prompt !== false,
    status: t.status, featured: !!t.featured, sort_order: t.sort_order ?? 100,
  };
}

Deno.serve(handler(async ({ base44, svc }) => {
  const [settings, user] = await Promise.all([getSettings(svc), currentUser(base44)]);
  const isAdmin = user?.role === "admin";
  const rows: any[] = await svc.entities.StyleTemplate.list("sort_order", 200);
  const styles = rows
    .filter((t) => t.status === "live" || (isAdmin && t.status === "testing"))
    .filter((t) => (t.input_count || 1) === 1 || settings.feature_flags.duo_styles || isAdmin)
    .map(publicStyle)
    .sort((a, b) => a.sort_order - b.sort_order);
  return ok({ config: publicSettings(settings), styles, isAdmin });
}));
