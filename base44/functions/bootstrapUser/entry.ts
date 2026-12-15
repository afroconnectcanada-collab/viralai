// Called once per app load for a logged-in user. Creates the profile on first login,
// gives the one-time welcome credits, and returns everything the app shell needs.

import { byCreated, handler, ok, requireUser } from "../../shared/http.ts";
import { grantCredits, refreshCachedBalance } from "../../shared/ledger.ts";
import { track } from "../../shared/records.ts";
import { getSettings, publicSettings } from "../../shared/settings.ts";

Deno.serve(handler(async ({ base44, svc }) => {
  const user = await requireUser(base44);
  const settings = await getSettings(svc);

  let profiles: any[] = (await svc.entities.Profile.filter({ user_id: user.id }, "created_date", 5)) || [];
  let isNew = false;
  if (!profiles.length) {
    await svc.entities.Profile.create({
      user_id: user.id,
      display_name: user.full_name || "",
      plan: "free",
      status: "active",
      credit_balance: 0,
      onboarding_complete: false,
      profile_visibility: "public",
    });
    isNew = true;
    profiles = (await svc.entities.Profile.filter({ user_id: user.id }, "created_date", 5)) || [];
    // Two tabs racing on first login: keep the earliest profile, remove the rest.
    profiles.sort(byCreated);
    for (const extra of profiles.slice(1)) await svc.entities.Profile.delete(extra.id).catch(() => {});
  }
  let profile = profiles.sort(byCreated)[0];

  const grant = settings.economics.signup_grant_credits;
  if (grant > 0) {
    await grantCredits(svc, user.id, grant, `signup:${user.id}`, "Welcome to VIRALAI! Free credits to make your first videos.");
  }
  const balance = await refreshCachedBalance(svc, user.id);
  profile = { ...profile, credit_balance: balance };
  if (isNew) await track(svc, user.id, "signup", {});

  const unread = (await svc.entities.Notification.filter({ user_id: user.id, read: false }, "-created_date", 50)) || [];

  return ok({
    user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
    profile,
    balance,
    unreadNotifications: unread.length,
    config: publicSettings(settings),
    isAdmin: user.role === "admin",
  });
}));
