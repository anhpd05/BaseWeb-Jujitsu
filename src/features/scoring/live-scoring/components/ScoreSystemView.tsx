"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, IconButton, Select, Tabs } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useLiveCore } from "../hooks";
import { JUDGE_POSITIONS, mmss, medicalUsed, STATUS_BADGE, subRemaining, winningPoints, type JudgePos, type ScoreState } from "../model";
import { useLive } from "../store";
import { EndMatchModal, JudgeScoresModal, OvertimeModal, ResetAllModal, ScoreEditModal } from "./ScoreSystemModals";

type Dialog = { kind: "ot" | "reset" | "end" } | { kind: "judge" | "edit"; round: string; pos: JudgePos };
type Tab = "judges" | "logs" | "round";

const SCORE_LABEL: Record<ScoreState, string> = { scoring: "Đang chấm", sent: "Đã gửi · chờ duyệt", skipped: "Bỏ qua", approved: "Đã duyệt" };

const DISPLAYS = [
  ["display1", "Trình chiếu 1"],
  ["display2", "Trình chiếu 2"],
  ["display3", "Đồng hồ (TC3)"],
  ["tablet", "Tablet đồng hồ"],
  ["headJudge", "Giám sát"],
] as const;

/** HJ-02 · Bàn điều khiển: the head judge's console (clock, sub-timers, judges, round approval). */
export function ScoreSystemView() {
  const router = useRouter();
  const c = useLiveCore();
  const { l, now } = c;
  const live = useLive();
  const [tab, setTab] = useState<Tab>("judges");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  if (!c.match) return null;

  const medR = medicalUsed(l.med.red, now);
  const medB = medicalUsed(l.med.blue, now);
  const rounds = Object.keys(l.rounds);

  return (
    <>
      <div className="ops-head">
        <div>
          <h1 className="eyebrow" style={{ margin: 0 }}>
            {`Bàn điều khiển · ${c.slot} · Trận ${c.bout}`}
          </h1>
          <div className="h2" style={{ fontSize: 26 }}>
            {c.category}
          </div>
        </div>
        <div className="row">
          <Badge tone={STATUS_BADGE[l.status]}>{c.statusLabel}</Badge>
          <Badge tone="red-outline">Engine MMA — chưa chốt luật Jujitsu</Badge>
          {DISPLAYS.map(([key, label]) => (
            <Button key={key} variant="ghost" size="sm" icon="monitor" onClick={() => router.push(`/headjudge/${key}`)}>
              {label}
            </Button>
          ))}
        </div>
      </div>
      {c.match.resultType === "WALKOVER" && <Alert tone="warn">Trận đã có kết quả WO — có thể đóng màn trình diễn/chuyển trận mà không ghi đè kết quả chính thức.</Alert>}

      <div className="console">
        <Card className="con-clock">
          <div className="arena">
            <div className="ar-side r">
              <span>Góc đỏ</span>
              <b>{c.red.name}</b>
              <small>{c.red.unit}</small>
              <i>{c.totals.red}</i>
            </div>
            <div className={cn("ar-clock", c.lowCls)}>
              <span>{c.roundLabel}</span>
              <b>{c.clock}</b>
            </div>
            <div className="ar-side b">
              <span>Góc xanh</span>
              <b>{c.blue.name}</b>
              <small>{c.blue.unit}</small>
              <i>{c.totals.blue}</i>
            </div>
          </div>
          <div className="card-b stack" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn pri lg" style={{ flex: 1 }} onClick={live.start}>
                ▶ Start / Resume
              </button>
              <button type="button" className="btn dark lg" style={{ flex: 1 }} onClick={live.pause}>
                ❚❚ Pause
              </button>
              <Button variant="ghost" size="lg" icon="refresh" onClick={live.reset}>
                Reset hiệp
              </Button>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <Button variant="ghost" onClick={() => live.adjust(-1)}>
                − thời gian
              </Button>
              <div style={{ width: 130 }}>
                <Select
                  value={String(l.step)}
                  onChange={(e) => live.patch({ step: +e.target.value })}
                  options={[
                    { value: "5", label: "±5 giây" },
                    { value: "10", label: "±10 giây" },
                    { value: "30", label: "±30 giây" },
                  ]}
                />
              </div>
              <Button variant="ghost" onClick={() => live.adjust(1)}>
                + thời gian
              </Button>
              <label className="row" style={{ gap: 6, flexWrap: "nowrap", fontSize: 12 }}>
                Thời lượng (giây)
                <input
                  className="inp"
                  style={{ width: 90, height: 36 }}
                  type="number"
                  value={String(Math.round(l.rem))}
                  disabled={l.status === "RUNNING"}
                  onChange={(e) => {
                    const v = Math.max(0, +e.target.value || 0);
                    live.patch({ rem: v, base: v });
                  }}
                />
              </label>
            </div>
            <div className="subtimers">
              <button type="button" className={cn("st", l.brk.on && "on")} onClick={live.toggleBreak}>
                <span>Nghỉ giữa hiệp</span>
                <b>{l.brk.on ? mmss(subRemaining(l.brk, now)) : "01:00"}</b>
              </button>{" "}
              <button type="button" className={cn("st", l.td.on && "on")} onClick={live.toggleTakedown}>
                <span>Takedown 20s</span>
                <b>{l.td.on ? mmss(subRemaining(l.td, now)) : "00:20"}</b>
              </button>{" "}
              <button type="button" className={cn("st r", l.med.red.on && "on")} onClick={() => live.toggleMedical("red")}>
                <span>Y tế đỏ (cộng dồn / 03:00)</span>
                <b>{mmss(medR)}</b>
              </button>{" "}
              <button type="button" className={cn("st b", l.med.blue.on && "on")} onClick={() => live.toggleMedical("blue")}>
                <span>Y tế xanh (cộng dồn / 03:00)</span>
                <b>{mmss(medB)}</b>
              </button>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <Button variant="ghost" onClick={live.nextRound}>
                Sang hiệp kế
              </Button>
              <Button variant="ghost" onClick={() => setDialog({ kind: "ot" })}>
                Hiệp phụ (OT){l.otUsed ? " · đã dùng" : ""}
              </Button>
              <span className="grow" />
              <Button variant="danger" onClick={() => setDialog({ kind: "reset" })}>
                Reset all
              </Button>
              <Button variant="dark" size="lg" icon="flagSm" onClick={() => setDialog({ kind: "end" })}>
                End Match
              </Button>
            </div>
            <div className="unwired">
              <span className="lbl">Có trong source nhưng chưa nối</span>
              <div className="row" style={{ gap: 6 }}>
                {["J1–J5 ±điểm", "VR", "± hiệp", "Font 90/100/120", "Text Fixed/Dynamic", "Show country code", "Tab Gamepad / Serial"].map((t) => (
                  <Button key={t} variant="ghost" size="sm" disabled>
                    {t}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </Card>
        <div className="stack">
          <Card>
            <CardHeader level="h3" title="Match config" actions={<span className="fhelp">Chỉ đọc — đồng bộ từ trận</span>} />
            <dl className="kv card-b">
              <dt>Đỏ</dt>
              <dd>{`${c.red.name} · ${c.red.unit}`}</dd>
              <dt>Xanh</dt>
              <dd>{`${c.blue.name} · ${c.blue.unit}`}</dd>
              <dt>Nội dung</dt>
              <dd>{c.category}</dd>
              <dt>Quốc tịch</dt>
              <dd>VN / VN</dd>
              <dt>Trạng thái</dt>
              <dd>{`${c.statusLabel} · ${c.roundLabel}`}</dd>
            </dl>
          </Card>
          <Card>
            <CardHeader level="h3" title="Scoreboard preview" />
            <div className="mini-sb">
              <div className="msr">
                <b>{c.red.name}</b>
                <span>{c.totals.red}</span>
              </div>
              <div className="msc">
                {c.clock}
                <small>{c.roundShort}</small>
              </div>
              <div className="msb">
                <span>{c.totals.blue}</span>
                <b>{c.blue.name}</b>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <div className="card-h">
          <Tabs<Tab>
            style={{ border: 0 }}
            value={tab}
            onChange={setTab}
            items={[
              { value: "judges", label: "Judge Assignment" },
              { value: "logs", label: "Logs", count: l.logs.length },
              { value: "round", label: "Round End" },
            ]}
          />
          <span className="fhelp">System settings · tab Settings/Gamepad/Serial chưa hoạt động</span>
        </div>
        {tab === "judges" && (
          <div className="split even card-b">
            <div className="stack" style={{ gap: 6 }}>
              <span className="lbl">Giám định J1–J5</span>
              {l.judges.map((j) => (
                <div key={j.pos} className="lrow" style={{ border: "1px solid var(--line)" }}>
                  <b style={{ width: 30, fontFamily: "var(--f-display)", fontSize: 18, fontWeight: 700 }}>{j.pos}</b>
                  <span className="grow">{j.name || "Chưa có giám định"}</span>
                  <Badge tone={j.online ? "ok" : "neutral"}>{j.online ? "Online" : "Offline"}</Badge>
                  {j.name && <IconButton icon="x" tone="red" label="Gỡ giám định" onClick={() => live.removeJudge(j.pos)} />}
                </div>
              ))}
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <span className="lbl">Yêu cầu ghép đang chờ</span>
              {l.pending.length === 0 && <div className="fhelp">Không có yêu cầu.</div>}
              {l.pending.map((p) => (
                <div key={p.pos} className="lrow" style={{ boxShadow: "inset 0 0 0 1px var(--amber)", background: "var(--amberBg)" }}>
                  <b>{p.pos}</b>
                  <span className="grow">
                    {p.name} · {p.at}
                  </span>
                  <Button variant="ok" size="sm" onClick={() => live.approvePair(p.pos)}>
                    Duyệt
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => live.rejectPair(p.pos)}>
                    Từ chối
                  </Button>
                </div>
              ))}
              <div className="pinbox">
                <span className="lbl" style={{ color: "var(--faint)" }}>
                  PIN / QR ghép giám định
                </span>
                <b>●●● ●●●</b>
                <span>PIN minh họa — không dùng PIN thật trong bản thiết kế</span>
              </div>
            </div>
          </div>
        )}
        {tab === "logs" && (
          <div className="tw">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Vị trí</th>
                  <th>Hiệp</th>
                  <th>Nội dung</th>
                  <th>Thông điệp</th>
                </tr>
              </thead>
              <tbody>
                {l.logs.map((x, i) => (
                  <tr key={i}>
                    <td className="mono">{x[0]}</td>
                    <td>{x[1]}</td>
                    <td>{x[2]}</td>
                    <td>{c.roundShort}</td>
                    <td style={{ fontSize: 12 }}>{c.category}</td>
                    <td>{x[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {tab === "round" && (
          <>
            <div className="tw">
              <table className="tbl" style={{ minWidth: 900 }}>
                <thead>
                  <tr>
                    <th>Hiệp</th>
                    {JUDGE_POSITIONS.map((j) => (
                      <th key={j}>{j}</th>
                    ))}
                    <th>Lên trình chiếu</th>
                    <th>TOTAL (đã duyệt)</th>
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((rn) => {
                    const R = l.rounds[rn];
                    let a = 0;
                    let b = 0;
                    let n = 0;
                    JUDGE_POSITIONS.forEach((j) => {
                      const x = R[j];
                      if (x?.state === "approved") {
                        const w = winningPoints(x.red, x.blue);
                        a += w.red;
                        b += w.blue;
                        n++;
                      }
                    });
                    return (
                      <tr key={rn}>
                        <td className="num">{rn === "OT" ? "OT" : `Hiệp ${rn}`}</td>
                        {JUDGE_POSITIONS.map((j) => {
                          const x = R[j];
                          if (!x)
                            return (
                              <td key={j}>
                                <button type="button" className="rcell none">
                                  <b />
                                  <span>—</span>
                                </button>
                              </td>
                            );
                          const w = winningPoints(x.red, x.blue);
                          return (
                            <td key={j}>
                              <button type="button" className={cn("rcell", x.state)} onClick={() => setDialog({ kind: x.state === "approved" ? "edit" : "judge", round: rn, pos: j })}>
                                <b>{x.state === "scoring" ? "" : `${w.red} – ${w.blue}`}</b>
                                <span>{SCORE_LABEL[x.state]}</span>
                              </button>
                            </td>
                          );
                        })}
                        <td>
                          <label className="check">
                            <input type="checkbox" checked={!!R.display} onChange={() => live.setRoundDisplay(rn, !R.display)} />
                            Xác nhận hiển thị
                          </label>
                        </td>
                        <td className="num">{n ? `${a} – ${b}` : "Chưa có điểm duyệt"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="card-f">Duyệt điểm judge và tick “xác nhận hiển thị” là hai thao tác độc lập. Hiệp chưa duyệt không là tổng chính thức.</div>
          </>
        )}
      </Card>

      {dialog?.kind === "ot" && <OvertimeModal onClose={close} />}
      {dialog?.kind === "reset" && <ResetAllModal onClose={close} />}
      {dialog?.kind === "end" && <EndMatchModal onClose={close} />}
      {dialog?.kind === "judge" && <JudgeScoresModal round={dialog.round} pos={dialog.pos} onClose={close} />}
      {dialog?.kind === "edit" && <ScoreEditModal round={dialog.round} pos={dialog.pos} onClose={close} />}
    </>
  );
}
