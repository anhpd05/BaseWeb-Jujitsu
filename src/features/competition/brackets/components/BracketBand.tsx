import { SignatureBand } from "@/components/ui";
import type { MatchDTO } from "@/features/competition/matches";

/** Signature band of one category's bracket: athletes / matches / played. */
export function BracketBand({ athletes, matches }: { athletes: number; matches: MatchDTO[] }) {
  return (
    <SignatureBand
      kind="belt"
      stats={[
        ["VĐV", athletes],
        ["Trận", matches.length],
        ["Đã đấu", matches.filter((m) => m.status === "FINISHED").length],
      ]}
    />
  );
}
