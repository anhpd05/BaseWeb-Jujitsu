"use client";

import { Badge, Button, Card, PageHeader, SignatureBand } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { useLiveCore } from "../hooks";
import { CRITERIA, STATUS_BADGE, technical, winningPoints, type ScoreState } from "../model";
import { FINISH_LABEL } from "./ScoreSystemModals";

const STATE: Record<ScoreState, { label: string; tone: BadgeTone }> = {
  scoring: { label: "Đang chấm", tone: "blue" },
  sent: { label: "Đã gửi · chờ duyệt", tone: "pending" },
  approved: { label: "Đã duyệt", tone: "ok" },
  skipped: { label: "Bỏ qua", tone: "neutral" },
};

/** HJ-03 · Giám sát: read-only realtime view of every judge's counters for the current round. */
export function HeadJudgeView() {
  const c = useLiveCore();
  const { l } = c;
  if (!c.match) return null;
  const R = l.rounds[l.ot ? "OT" : l.round] ?? {};
  const states = l.judges.map((j) => R[j.pos]?.state);

  return (
    <>
      <PageHeader
        eyebrow={["Vận hành", c.slot, c.bout && `Trận ${c.bout}`, c.roundLabel].filter(Boolean).join(" · ")}
        title="Giám sát"
        subtitle={`${c.category} · Chỉ xem. Duyệt và chỉnh điểm ở tab Chốt điểm hiệp của Bàn điều khiển.`}
        actions={
          <>
            <Badge tone={STATUS_BADGE[l.status]}>{`${c.clock} · ${c.statusLabel}`}</Badge>
            <Button variant="ghost" icon="monitor" href="/headjudge/scoreSystem">
              Mở bàn điều khiển
            </Button>
          </>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Giám định trực tuyến", l.judges.filter((j) => j.online).length, "blue"],
          ["Đang chấm", states.filter((s) => s === "scoring").length, "ink"],
          ["Chờ duyệt", states.filter((s) => s === "sent").length, "amber"],
          ["Đã duyệt", states.filter((s) => s === "approved").length, "green"],
        ]}
      />
      <div className="hj-vs">
        <div className="hj-vs-r">
          <span>Góc đỏ</span>
          <b>{c.red.name}</b>
          <small>{c.red.unit}</small>
        </div>
        <div className="hj-vs-b">
          <span>Góc xanh</span>
          <b>{c.blue.name}</b>
          <small>{c.blue.unit}</small>
        </div>
      </div>
      <div className="hj-judges">
        {l.judges.map((j) => {
          const x = R[j.pos];
          const w = x ? winningPoints(x.red, x.blue) : null;
          return (
            <Card key={j.pos} className="hj-jcard">
              <div className="hj-jh">
                <b>{j.pos}</b>
                <span>{j.name || "Chưa có giám định"}</span>
                <Badge tone={j.online ? "ok" : "neutral"}>{j.online ? "Trực tuyến" : "Ngoại tuyến"}</Badge>
              </div>
              {(!x || !w) && <div className="hj-jempty">{j.online ? "Chưa gửi điểm" : "Không có giám định"}</div>}
              {x && w && (
                <div className="hj-jb">
                  <Badge tone={STATE[x.state].tone}>{STATE[x.state].label}</Badge>
                  <table className="hj-jt">
                    <thead>
                      <tr>
                        <th scope="col">Tiêu chí</th>
                        <th scope="col" className="c-red">
                          Góc đỏ
                        </th>
                        <th scope="col" className="c-blue">
                          Góc xanh
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {CRITERIA.map(([label, k]) => (
                        <tr key={k}>
                          <th scope="row">{label}</th>
                          <td>{x.red[k]}</td>
                          <td>{x.blue[k]}</td>
                        </tr>
                      ))}
                      <tr className="is-sum">
                        <th scope="row">Điểm kỹ thuật</th>
                        <td>{technical(x.red)}</td>
                        <td>{technical(x.blue)}</td>
                      </tr>
                      <tr className="is-win">
                        <th scope="row">Điểm hiệp</th>
                        <td>{w.red}</td>
                        <td>{w.blue}</td>
                      </tr>
                      <tr>
                        <th scope="row">Kết thúc sớm</th>
                        <td>{x.red.fin ? FINISH_LABEL[x.red.fin] : "—"}</td>
                        <td>{x.blue.fin ? FINISH_LABEL[x.blue.fin] : "—"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}
