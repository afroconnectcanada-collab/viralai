// Provider registry. To add a provider: write an adapter implementing ProviderAdapter
// (see types.ts), import it here, and add it to ADAPTERS. Nothing else in the app changes.

import { runway } from "./runway.ts";
import type { ProviderAdapter } from "./types.ts";

const ADAPTERS: Record<string, ProviderAdapter> = {
  [runway.key]: runway,
};

export function getProvider(key: string | undefined): ProviderAdapter | null {
  return ADAPTERS[key || "runway"] || null;
}

export function listProviders(): ProviderAdapter[] {
  return Object.values(ADAPTERS);
}

export * from "./types.ts";
