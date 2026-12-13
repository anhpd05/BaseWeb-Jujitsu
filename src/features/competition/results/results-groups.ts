// Gom kết quả theo nhóm "loại hình · giới tính" và tính tỉ lệ huy chương; hàm thuần để dễ kiểm.
import type { MedalTallyRow, Podium } from "@/api/competition/results";

/** Một nhóm bục trao giải: cùng loại hình và giới tính. */
export interface IPodiumGroup {
  key: string;
  label: string;
  podiums: Podium[];
}

// Hiện đại đứng trước Truyền thống, loại khác ra sau.
const disciplineRank = (name: string) => (/hiện đại/i.test(name) ? 0 : /truyền thống/i.test(name) ? 1 : 2);
const genderRank = (g: Podium["gender"]) => (g === "M" ? 0 : g === "F" ? 1 : 2);
const genderText = (g: Podium["gender"]) => (g === "M" ? "Nam" : g === "F" ? "Nữ" : "Hỗn hợp");

/** Số hạng cân trong cột "Hạng cân" của bảng chi tiết: lấy phần cân trong tên nội dung (vd. "60kg"), không có thì cả tên. */
export const weightOf = (p: Podium) => p.name.match(/\+?\d+(?:[.,]\d+)?\s*kg/i)?.[0].replace(/\s+/g, "") ?? p.name;

/** Nhóm bục theo (loại hình, giới tính): Hiện đại trước Truyền thống, Nam trước Nữ; trong nhóm giữ thứ tự nhận vào. */
export function groupPodiums(podiums: readonly Podium[]): IPodiumGroup[] {
  const groups = new Map<string, IPodiumGroup & { d: number; g: number }>();
  for (const p of podiums) {
    const key = `${p.disciplineId}:${p.gender ?? "x"}`;
    const g = groups.get(key) ?? { key, label: `${p.disciplineName} · ${genderText(p.gender)}`, podiums: [], d: disciplineRank(p.disciplineName), g: genderRank(p.gender) };
    g.podiums.push(p);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => a.d - b.d || a.g - b.g || a.label.localeCompare(b.label, "vi")).map(({ key, label, podiums }) => ({ key, label, podiums }));
}

/** Bảng tổng sắp tính riêng cho các bục đưa vào (mỗi nhóm một bảng); xếp vàng, bạc, đồng giảm dần. */
export function tallyOf(podiums: readonly Podium[]): MedalTallyRow[] {
  const rows = new Map<number, MedalTallyRow>();
  const add = (m: Podium["gold"], k: "gold" | "silver" | "bronze") => {
    // Ô BTC không trao (null) không tính vào tổng sắp.
    if (!m) return;
    const r = rows.get(m.unitId) ?? { unitId: m.unitId, name: m.unit, shortName: m.unit, color: "", gold: 0, silver: 0, bronze: 0, total: 0 };
    r[k]++;
    r.total++;
    rows.set(m.unitId, r);
  };
  for (const p of podiums) {
    add(p.gold, "gold");
    add(p.silver, "silver");
    p.bronze.forEach((b) => add(b, "bronze"));
  }
  return [...rows.values()].sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || a.name.localeCompare(b.name, "vi"));
}

/**
 * Gắn hạng và tỉ lệ % = tổng huy chương của đơn vị / tổng mọi đơn vị. Bảng đã xếp sẵn (tallyOf); đơn vị bằng đúng số
 * vàng, bạc, đồng với dòng trên thì đồng hạng, dòng kế tiếp nhảy hạng kiểu 1-1-3.
 */
export function withShare(tally: readonly MedalTallyRow[]): (MedalTallyRow & { rank: number; share: number })[] {
  const all = tally.reduce((n, t) => n + t.total, 0);
  const sameMedals = (a: MedalTallyRow, b: MedalTallyRow) => a.gold === b.gold && a.silver === b.silver && a.bronze === b.bronze;
  let rank = 0;
  return tally.map((t, i) => {
    if (i === 0 || !sameMedals(t, tally[i - 1])) rank = i + 1;
    return { ...t, rank, share: all ? Math.round((t.total / all) * 100) : 0 };
  });
}
