import { SignatureBand } from "@/components/ui";
import type { MatchDTO } from "@/api/competition/matches";

/** Signature band: matches fighting right now on each mat. */
export function LiveTicker({ matches }: { matches: MatchDTO[] }) {
  const live = matches.filter((m) => m.status === "FIGHTING");
  return (
    <SignatureBand
      kind="ticker"
      visual={
        <div className="tick">
          {live.length ? (
            live.map((m) => (
              <div key={m.id} className="tk">
                <i />
                <b>{`${m.slotName} · #${m.bout}`}</b>
                <span>{`${m.red.name}  ${m.scoreRed} : ${m.scoreBlue}  ${m.blue.name}`}</span>
              </div>
            ))
          ) : (
            <div className="tk">
              <span>Không có trận đang đấu</span>
            </div>
          )}
        </div>
      }
      stats={[["Đang đấu", live.length]]}
      caption="Ticker trực tiếp các sàn"
    />
  );
}
