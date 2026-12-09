import type { MedalTallyRow } from "@/api/competition/results";
import { Card, EmptyState, Progress } from "@/components/ui";
import { initials } from "@/lib/format";
import { withShare } from "../results-groups";
import { MedalIcon } from "./MedalIcon";

/** Tab "Bảng HCV": bảng huy chương tổng, mỗi đơn vị một dòng kèm tỉ lệ trên tổng huy chương, dòng cuối là tổng cộng. */
export function ResultsTallyTab({ tally }: { tally: MedalTallyRow[] }) {
  if (tally.length === 0) {
    return (
      <Card>
        <EmptyState title="Chưa có đơn vị nào có huy chương">Bảng tổng sắp hiện khi có nội dung đấu xong.</EmptyState>
      </Card>
    );
  }
  const rows = withShare(tally);
  const sum = (k: "gold" | "silver" | "bronze" | "total") => tally.reduce((n, t) => n + t[k], 0);
  return (
    <Card>
      <h2 className="rs-tally-t">
        Bảng huy chương tổng — {rows.length} đơn vị
      </h2>
      <div className="tw">
        <table className="tbl">
          <thead>
            <tr>
              <th className="rs-rk">#</th>
              <th>CLB / đơn vị</th>
              <th className="r"><span className="rs-th"><MedalIcon rank={1} width={28} />Vàng</span></th>
              <th className="r"><span className="rs-th"><MedalIcon rank={2} width={28} />Bạc</span></th>
              <th className="r"><span className="rs-th"><MedalIcon rank={3} width={28} />Đồng</span></th>
              <th className="r">Tổng</th>
              <th>Tỉ lệ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.unitId} className={t.rank <= 3 ? `rs-top is-${t.rank}` : undefined}>
                <td>
                  <span className="rs-rank">
                    <b className="num">{t.rank}</b>
                    {t.rank <= 3 && <MedalIcon rank={t.rank as 1 | 2 | 3} width={32} />}
                  </span>
                </td>
                <td>
                  <div className="rs-unit">
                    <span className="av rs-av" style={{ background: t.color }}>
                      {initials(t.shortName || t.name)}
                    </span>
                    <b>{t.name}</b>
                  </div>
                </td>
                <td className="r num">{t.gold}</td>
                <td className="r num">{t.silver}</td>
                <td className="r num">{t.bronze}</td>
                <td className="r num">
                  <b>{t.total}</b>
                </td>
                <td>
                  <div className="rs-share">
                    <Progress value={t.share} width={140} />
                    <span className="num">{t.share}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="rs-sum">
              <td />
              <td>
                <b>Tổng cộng</b>
              </td>
              <td className="r num">{sum("gold")}</td>
              <td className="r num">{sum("silver")}</td>
              <td className="r num">{sum("bronze")}</td>
              <td className="r num">
                <b>{sum("total")}</b>
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
