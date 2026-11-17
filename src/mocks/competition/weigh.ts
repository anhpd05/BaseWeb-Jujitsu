import type { WeighEntry } from "@/api/competition/weigh-in";
// Weigh-in records of the mock backend, seeded like the design prototype.
import { pad2 } from "@/lib/format";
import type { MockData } from "@/types/domain";

export type WeighStore = {
  entries: Record<string, WeighEntry>;
  days: Record<number, { committed: boolean; savedAt: string }>;
};

let store: WeighStore | null = null;

/** Key of a weigh record: one per registration per competition day. */
export const weighKey = (day: number, entryId: number) => `${day}:${entryId}`;

export function getWeighStore(db: MockData): WeighStore {
  if (store) return store;
  const entries: Record<string, WeighEntry> = {};
  const days: WeighStore["days"] = {};
  db.days.forEach(
    (d) =>
      (days[d.day] = {
        committed: d.day === 1,
        savedAt: d.day === 1 ? "07:58" : "",
      }),
  );
  let k = 0;
  db.matches
    .filter((m) => m.day)
    .forEach((m) =>
      (["red", "blue"] as const).forEach((c) => {
        const r = m[c];
        if (!r) return;
        const key = weighKey(m.day!, r.id);
        if (entries[key]) return;
        const kg = m.cat.kg ?? 0;
        k++;
        if (m.day === 1)
          entries[key] = {
            time: `07:${pad2(5 + (k % 50))}`,
            kg: (kg - 0.2 - (k % 4) * 0.3).toFixed(1),
            status: "PASS",
            committed: true,
          };
        else if (k % 3 === 0)
          entries[key] = {
            time: `07:${pad2(10 + (k % 40))}`,
            kg: (kg - 0.4).toFixed(1),
            status: "PASS",
            committed: false,
          };
        else if (k % 7 === 1)
          entries[key] = {
            time: `07:2${k % 10}`,
            kg: (kg + 0.6).toFixed(1),
            status: null,
            committed: false,
          };
        else if (k % 11 === 2)
          entries[key] = {
            time: "07:31",
            kg: (kg + 1.3).toFixed(1),
            status: "FAIL",
            committed: false,
          };
        else entries[key] = { time: "", kg: "", status: null, committed: false };
      }),
    );
  store = { entries, days };
  return store;
}
