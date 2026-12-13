import { useState } from "react";
import type { Medalist, Podium, Results } from "@/api/competition/results";
import { Badge, Card, Chips, EmptyState, Table } from "@/components/ui";
import { type IPodiumGroup, tallyOf, weightOf } from "../results-groups";
import { MedalIcon } from "./MedalIcon";

const MEDAL = { 1: "HCV", 2: "HCB", 3: "HCĐ" } as const;

/** Chấm huy chương + nhãn (HCV/HCB/HCĐ); chữ vẫn có để không chỉ dựa vào màu. */
function Dot({ rank }: { rank: 1 | 2 | 3 }) {
  return (
    <span className="rs-th">
      <MedalIcon rank={rank} width={40} />
      {MEDAL[rank]}
    </span>
  );
}

// Các dòng bảng của một hạng cân: vàng, bạc, các đồng (bỏ ô BTC không trao); hạng cân chỉ in ở dòng đầu.
function rowsOf(p: Podium): { rank: 1 | 2 | 3; who: Medalist }[] {
  const rows = [{ rank: 1 as const, who: p.gold }, { rank: 2 as const, who: p.silver }, ...p.bronze.map((who) => ({ rank: 3 as const, who }))];
  return rows.filter((r): r is { rank: 1 | 2 | 3; who: Medalist } => r.who !== null);
}

/** Tab "Chi tiết": bảng từng người nhận huy chương, chip chọn nhóm, bên phải "Tổng sắp đơn vị" của nhóm đang chọn. */
export function ResultsDetailTab({ groups, unsupported }: { groups: IPodiumGroup[]; unsupported: Results["unsupported"] }) {
  const [sel, setSel] = useState("all");
  // Nhóm bị bộ lọc loại mất thì quay về "Tất cả" thay vì hiện bảng rỗng.
  const key = sel === "all" || groups.some((g) => g.key === sel) ? sel : "all";
  const shown = key === "all" ? groups : groups.filter((g) => g.key === key);
  const podiums = shown.flatMap((g) => g.podiums);
  const tally = tallyOf(podiums);
  const medalRows = podiums.flatMap((p) => rowsOf(p).map((r, i) => ({ p, ...r, first: i === 0, i })));
  return (
    <>
      <Chips value={key} onChange={setSel} options={[{ value: "all", label: "Tất cả" }, ...groups.map((g) => ({ value: g.key, label: g.label }))]} />
      <div className="rs-split">
        <Card>
          <Table minWidth={696}>
              <thead>
                <tr>
                  <th className="stt" scope="col">STT</th>
                  <th>Hạng cân</th>
                  <th>Thành tích</th>
                  <th>Họ và tên</th>
                  <th>Năm sinh</th>
                  <th>Đơn vị</th>
                </tr>
              </thead>
              <tbody>
                {unsupported.map((u) => (
                  <tr key={u.name}>
                    <td className="stt" />
                    <td>
                      <b>{u.name}</b>
                    </td>
                    <td colSpan={4}>
                      <Badge tone="outline">Chưa hỗ trợ</Badge>
                      <span className="rs-why">{u.why}</span>
                    </td>
                  </tr>
                ))}
                {medalRows.map(({ p, rank, who, first, i }, n) => (
                  <tr key={`${p.categoryId}-${rank}-${i}`} className={`rs-tr is-${rank}${first ? " rs-first" : ""}`}>
                    <td className="stt">{n + 1}</td>
                    <td>{first && <b className="rs-kg">{weightOf(p)}</b>}</td>
                    <td>
                      <Dot rank={rank} />
                    </td>
                    <td>
                      <b>{who.name}</b>
                    </td>
                    <td>{who.year || "—"}</td>
                    <td>{who.unit}</td>
                  </tr>
                ))}
              </tbody>
          </Table>
        </Card>
        <Card className="rs-side">
          <h2 className="rs-side-t">Tổng sắp đơn vị</h2>
          {tally.length === 0 ? (
            <EmptyState title="Chưa có huy chương" />
          ) : (
            <ol className="rs-side-l">
              {tally.map((t, i) => (
                <li key={t.unitId}>
                  <span className="num">{i + 1}</span>
                  <b>{t.name}</b>
                  <span className="rs-th">
                    <MedalIcon rank={1} width={32} />
                    {t.gold}
                  </span>
                  <span className="rs-th">
                    <MedalIcon rank={2} width={32} />
                    {t.silver}
                  </span>
                  <span className="rs-th">
                    <MedalIcon rank={3} width={32} />
                    {t.bronze}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
