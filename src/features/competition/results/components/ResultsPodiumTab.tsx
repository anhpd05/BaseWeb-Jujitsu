import type { Medalist, Podium } from "@/api/competition/results";
import { Badge, Button, Card, PersonCell, Tag } from "@/components/ui";
import { initials } from "@/lib/format";
import { MedalIcon } from "./MedalIcon";
import { type IPodiumGroup, weightOf } from "../results-groups";

/** Một ô huy chương: tên viết tắt, họ tên, đơn vị; rỗng thì gạch ngang. */
function MedalCell({ rank, label, who }: { rank: 1 | 2 | 3; label: string; who?: Medalist }) {
  return (
    <div className={`rs-mc is-${rank}`}>
      <div className="rs-mc-l">
        <span className="rs-th">
          <MedalIcon rank={rank} width={rank === 1 ? 56 : 44} />
          {label}
        </span>
      </div>
      {who ? <PersonCell initials={initials(who.name)} name={who.name} meta={who.unit} size={32} /> : <span className="c-muted">—</span>}
    </div>
  );
}

/** Tab "Bục trao giải": mỗi nhóm một thẻ, mỗi hạng cân một dòng 4 ô (vô địch, hạng nhì, hai đồng); dòng có WO bấm để rà huy chương. */
export function ResultsPodiumTab({ groups, walkovers, onAdjust }: { groups: IPodiumGroup[]; walkovers: ReadonlyMap<string, number>; onAdjust: (categoryId: string) => void }) {
  return (
    <>
      {groups.map((g) => (
        <Card key={g.key} className="rs-group">
          <div className="rs-group-h">
            <h2>{g.label}</h2>
            <span>{g.podiums.length} hạng cân</span>
          </div>
          {g.podiums.map((p: Podium) => {
            const wo = walkovers.get(p.categoryId);
            return (
              <div key={p.categoryId} className="rs-row">
                <div className="rs-row-c">
                  <Tag>{weightOf(p)}</Tag>
                  <div>
                    <div className="rs-card-t">{p.name}</div>
                    <div className="rs-card-m">
                      {p.ageGroup}
                      {p.roundRobin && " · vòng tròn"}
                    </div>
                    <div className="row rs-badges">
                      <Badge tone="ok">Đã kết thúc</Badge>
                      {wo != null && (
                        <Button variant="ghost" size="sm" icon="medal" onClick={() => onAdjust(p.categoryId)}>
                          {wo} trận W.O · rà HC
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
                <MedalCell rank={1} label="Vô địch" who={p.gold} />
                <MedalCell rank={2} label="Hạng nhì" who={p.silver} />
                <MedalCell rank={3} label="Đồng hạng 3" who={p.bronze[0]} />
                <MedalCell rank={3} label="Đồng hạng 3" who={p.bronze[1]} />
              </div>
            );
          })}
        </Card>
      ))}
    </>
  );
}
