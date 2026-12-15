import { createClient } from "@base44/sdk";

// VITE_BASE44_APP_ID is injected by `base44 build` / `base44 deploy` and by the Base44 editor.
// For local `npm run dev` without the CLI, put it in a .env.local file (see .env.example).
export const base44 = createClient({
  appId: import.meta.env.VITE_BASE44_APP_ID,
});
