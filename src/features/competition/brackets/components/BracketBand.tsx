import { SignatureBand } from "@/components/ui";
import type { MatchDTO } from "@/features/competition/matches";

/** Dải tóm tắt một nội dung: số VĐV, số trận, trận đã đấu; có thêm ô Vô địch khi truyền `champion` ("—" nếu chưa có). */
export function BracketBand({ athletes, matches, champion }: { athletes: number; matches: MatchDTO[]; champion?: string }) {
  const done = matches.filter((m) => m.status === "FINISHED").length;
  return (
    <SignatureBand
      kind="belt"
      stats={[
        ["VĐV", athletes],
        ["Trận", matches.length],
        ["Đã đấu", champion === undefined ? done : `${done} / ${matches.length}`],
        ...(champion === undefined ? [] : [["Vô địch", champion] as [string, string]]),
      ]}
    />
  );
}
