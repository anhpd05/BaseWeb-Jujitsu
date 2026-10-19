import { buildMockData } from "@/mocks/seed";
import type { MockData } from "@/types/domain";

// In-memory stand-in for the backend. Feature `api.ts` files are the only callers;
// swap their bodies for real HTTP calls (see lib/http.ts) when the API is ready.

let db: MockData | null = null;

/** Single dataset per browser tab, shared with the legacy prototype screens. */
export function getMockDb(): MockData {
  db ??= buildMockData();
  return db;
}

/** Simulated network latency, so loading/pending states are exercised. */
export const latency = (ms = 420) => new Promise<void>((resolve) => setTimeout(resolve, ms));
