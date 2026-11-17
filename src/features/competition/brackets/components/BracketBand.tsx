import { SignatureBand } from "@/components/ui";
import type { CategorySummary } from "@/features/competition/categories";
import type { MatchDTO } from "@/features/competition/matches";
import { BracketGlyph } from "./BracketTree";

/** Signature band of one category's bracket: glyph lit by progress, athletes / matches / played. */
export function BracketBand({ category: c, athletes, matches }: { category: CategorySummary; athletes: number; matches: MatchDTO[] }) {
  return (
    <SignatureBand
      kind="bracket"
      visual={<BracketGlyph n={Math.max(2, athletes)} done={c.progress === "finished" ? 4 : c.progress === "live" ? 1 : 0} />}
      stats={[
        ["VĐV", athletes],
        ["Trận", matches.length],
        ["Đã đấu", matches.filter((m) => m.status === "FINISHED").length],
      ]}
      caption={`${c.name} · ${c.bracketType === "ROUND_ROBIN" ? "vòng tròn" : "loại trực tiếp"}`}
    />
  );
}
