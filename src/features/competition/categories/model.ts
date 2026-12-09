import type { BadgeTone } from "@/components/ui";
import { genderLabel } from "@/lib/format";
import type { CategorySummary } from "@/api/competition/categories";

/** Where a category is in its lifecycle: registration lock → bracket draft → published → live → finished. */
export type CategoryStage = "fin" | "live" | "pub" | "draft" | "locked" | "nolock";

export function stageOf(c: Pick<CategorySummary, "isLocked" | "bracket" | "progress">): CategoryStage {
  if (!c.isLocked && c.bracket === "none") return "nolock";
  if (c.bracket === "none") return "locked";
  if (c.bracket === "draft") return "draft";
  if (c.progress === "live") return "live";
  if (c.progress === "finished") return "fin";
  return "pub";
}

/**
 * Display order, labels and belt colour of each stage. `short` is the one-word label for dense lists; `step` is the
 * index of the stage in the six-step bracket workflow (lock → set up → draft → published → live → finished; 6 = all done).
 */
export const STAGES: { stage: CategoryStage; label: string; short: string; step: number; color: string }[] = [
  { stage: "fin", label: "Kết thúc", short: "Xong", step: 6, color: "var(--ink)" },
  { stage: "live", label: "Đang đấu", short: "Đang đấu", step: 4, color: "var(--red)" },
  { stage: "pub", label: "Công khai", short: "Công khai", step: 3, color: "var(--teal)" },
  { stage: "draft", label: "Bản nháp", short: "Nháp", step: 2, color: "var(--amber)" },
  { stage: "locked", label: "Khóa, chưa sơ đồ", short: "Đã khóa", step: 1, color: "var(--green)" },
  { stage: "nolock", label: "Chưa khóa DS", short: "Chưa khóa", step: 0, color: "var(--track)" },
];

export const lockBadge = (c: Pick<CategorySummary, "isLocked">): { label: string; tone: BadgeTone } =>
  c.isLocked ? { label: "Đã khóa DS", tone: "ok" } : { label: "Đang mở ĐK", tone: "pending" };

export const bracketBadge = (c: Pick<CategorySummary, "bracket">): { label: string; tone: BadgeTone } =>
  ({ none: { label: "Chưa có sơ đồ", tone: "outline" as BadgeTone }, draft: { label: "Bản nháp", tone: "pending" as BadgeTone }, published: { label: "Đã công khai", tone: "teal" as BadgeTone } })[c.bracket];

/** Câu lý do khi nội dung đã khóa mà có sơ đồ (nháp hay công khai): BE không cho mở khóa (409 CATEGORY_HAS_BRACKET). */
export const unlockBlocked = (c: Pick<CategorySummary, "isLocked" | "bracket">): string | null =>
  c.isLocked && c.bracket !== "none" ? "Đã có sơ đồ nên không mở khóa được: sơ đồ dựng từ danh sách đã khóa." : null;

export const progressBadge = (c: Pick<CategorySummary, "progress">): { label: string; tone: BadgeTone } | null =>
  c.progress === "live" ? { label: "Đang thi đấu", tone: "live" } : c.progress === "finished" ? { label: "Kết thúc", tone: "neutral" } : null;

export function ageRange(min: number | null, max: number | null) {
  if (min == null && max == null) return "Không giới hạn tuổi";
  if (min == null) return `≤ ${max} tuổi`;
  if (max == null) return `≥ ${min} tuổi`;
  return `${min}–${max} tuổi`;
}

/** Labels shared by every category table. */
export const categoryLabels = (c: CategorySummary) => ({
  kgLabel: c.kg ? `${c.kg}kg` : "DUO",
  typeLabel: c.type === "TEAM" ? "Đội" : "Cá nhân",
  formatLabel: c.bracketType === "ROUND_ROBIN" ? "Vòng tròn" : "Loại trực tiếp",
  genderLabel: genderLabel(c.gender),
  meta: `${c.disciplineName} · ${genderLabel(c.gender)} · ${c.ageGroup} · ${c.type === "TEAM" ? "Đội" : "Cá nhân"}`,
});
