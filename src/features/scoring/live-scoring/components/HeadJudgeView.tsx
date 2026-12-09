"use client";

import { cn } from "@/lib/cn";
import { useLiveCore } from "../hooks";
import { CRITERIA, JUDGE_POSITIONS, technical, winningPoints, type JudgeScore } from "../model";
import { FINISH_LABEL } from "./ScoreSystemModals";

// Nhãn ngắn in hoa như bảng HEAD JUDGE của mma
const SHORT: Record<(typeof CRITERIA)[number][1], string> = { oob: "Ra ngoài biên", minus: "−1 điểm", warn: "Cảnh cáo", plus2: "+2 điểm", td: "Ném ngã +1", str: "Đòn đánh +1" };

// Bảng điểm một giám định: XANH trái, ĐỎ phải; hàng tiêu chí → điểm kỹ thuật → điểm thắng (hình tròn) → kết thúc sớm
function ScoreTable({ x }: { x?: JudgeScore }) {
  const w = x ? winningPoints(x.red, x.blue) : null;
  const fin = x ? FINISH_LABEL[x.blue.fin] || FINISH_LABEL[x.red.fin] : "";
  return (
    <div className="hb-tbl">
      {CRITERIA.map(([, k]) => (
        <div key={k} className="hb-row">
          <b>{x ? x.blue[k] : "-"}</b>
          <span>{SHORT[k]}</span>
          <b>{x ? x.red[k] : "-"}</b>
        </div>
      ))}
      <div className="hb-row">
        <b>{x ? technical(x.blue) : "-"}</b>
        <span>Điểm kỹ thuật</span>
        <b>{x ? technical(x.red) : "-"}</b>
      </div>
      <div className="hb-row is-win">
        <b>
          <i className="hb-dot is-blue">{w ? w.blue : "-"}</i>
        </b>
        <span>Điểm thắng</span>
        <b>
          <i className="hb-dot is-red">{w ? w.red : "-"}</i>
        </b>
      </div>
      <div className="hb-fin">
        <span>Kết thúc sớm</span>
        <span>{fin ? `${x!.blue.fin ? "Xanh" : "Đỏ"} · ${fin}` : "(KO/TKO/SUB)"}</span>
      </div>
    </div>
  );
}

/**
 * HJ-03 · Giám sát, bố cục như màn HEAD JUDGE của mma: thanh tiêu đề + trận, khối LIVE của hiệp đang chấm (một thẻ mỗi
 * giám định, cập nhật theo từng cú bấm), rồi các hiệp đã duyệt (mới nhất trên cùng). Chỉ xem; duyệt ở Bàn điều khiển.
 */
export function HeadJudgeView() {
  const c = useLiveCore();
  const { l } = c;
  const liveKey = l.ot ? "OT" : String(l.round);
  const R = l.rounds[liveKey] ?? {};
  const seated = l.judges.filter((j) => j.name || R[j.pos]);
  const approvedRounds = Object.keys(l.rounds)
    .filter((rn) => JUDGE_POSITIONS.some((j) => l.rounds[rn][j]?.state === "approved"))
    .reverse();
  const cols = (n: number) => ({ gridTemplateColumns: `repeat(${Math.min(Math.max(n, 3), 5)}, minmax(0, 1fr))` });

  return (
    <div className="hb">
      <header className="hb-head">
        <div className="hb-title">
          <h1>
            ViMMA Scoring — <span>Trọng tài chính</span>
          </h1>
          <span className="hb-live is-on">
            <i aria-hidden="true" />
            Live
          </span>
        </div>
        <div className="hb-match">
          <b>{c.category}</b>
          <span className="hb-chip">{`Trận ${c.bout || "—"}`}</span>
          <span className="hb-vs">
            <em className="is-blue">{c.blue.name}</em>
            vs
            <em className="is-red">{c.red.name}</em>
          </span>
        </div>
      </header>

      {!c.match ? (
        <p className="hb-empty">Chưa có dữ liệu điểm.</p>
      ) : (
        <>
          {R && (
            <section className="hb-sec" aria-label={`Hiệp đang chấm: ${c.roundLabel}`}>
              <div className="hb-sec-h">
                <span className="hb-tag is-live">
                  <i aria-hidden="true" />
                  {`Live — ${l.ot ? "Hiệp phụ" : `Hiệp ${l.round}`}`}
                </span>
                <hr />
              </div>
              {seated.length === 0 ? (
                <p className="hb-empty">Chưa có giám định nào kết nối.</p>
              ) : (
                <div className="hb-grid" style={cols(seated.length)}>
                  {seated.map((j) => {
                    const x = R[j.pos];
                    const approved = x?.state === "approved";
                    return (
                      <article key={j.pos} className="hb-card">
                        <div className="hb-card-h">
                          <h3 title={j.name}>{`Giám định ${j.pos}${j.name ? ` · ${j.name}` : ""}`}</h3>
                          {approved ? (
                            <span className="hb-badge is-done">✓ Đã duyệt</span>
                          ) : x?.state === "sent" ? (
                            <span className="hb-badge is-sent">✓ Đã gửi</span>
                          ) : x?.state === "scoring" ? (
                            <span className="hb-live is-on">
                              <i aria-hidden="true" />
                              Live
                            </span>
                          ) : (
                            <span className="hb-badge">{j.online ? "—" : "Ngoại tuyến"}</span>
                          )}
                        </div>
                        <ScoreTable x={x} />
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {approvedRounds.length > 0 && (
            <section className="hb-sec" aria-label="Các hiệp đã duyệt">
              <div className="hb-sec-h">
                <span className="hb-tag is-done">✓ Các hiệp đã duyệt</span>
                <hr />
              </div>
              {approvedRounds.map((rn) => {
                const RR = l.rounds[rn];
                const slots = JUDGE_POSITIONS.filter((j) => RR[j]?.state === "approved");
                return (
                  <div key={rn} className="hb-round">
                    <div className="hb-sec-h">
                      <h2>{rn === "OT" ? "Hiệp phụ" : `Hiệp ${rn}`}</h2>
                      <hr />
                    </div>
                    <div className="hb-grid" style={cols(slots.length)}>
                      {slots.map((j) => (
                        <article key={j} className={cn("hb-card", "is-past")}>
                          <div className="hb-card-h">
                            <h3>{`Giám định ${j}`}</h3>
                          </div>
                          <ScoreTable x={RR[j]} />
                        </article>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}
    </div>
  );
}
