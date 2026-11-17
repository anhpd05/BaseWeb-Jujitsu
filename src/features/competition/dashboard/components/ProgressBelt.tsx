import { Belt, SignatureBand } from "@/components/ui";
import { stageOf, STAGES, type CategorySummary } from "@/features/competition/categories";

/** "Đai tiến độ giải": one belt segment per category stage, sized by how many categories are in it. */
export function ProgressBelt({ categories }: { categories: CategorySummary[] }) {
  const counts = new Map<string, number>();
  categories.forEach((c) => counts.set(stageOf(c), (counts.get(stageOf(c)) ?? 0) + 1));
  const segments = STAGES.filter((s) => counts.get(s.stage)).map((s) => {
    const n = counts.get(s.stage)!;
    return { weight: n, color: s.color, title: `${s.label} · ${n}`, label: n > 1 ? s.label : "" };
  });

  return (
    <SignatureBand
      kind="belt"
      visual={<Belt segments={segments} />}
      stats={[
        ["Nội dung", categories.length],
        ["Đang đấu", counts.get("live") ?? 0],
        ["Đã có vô địch", counts.get("fin") ?? 0],
      ]}
      caption="Đai tiến độ giải — mỗi khúc là một nhóm nội dung theo trạng thái sơ đồ"
    />
  );
}
