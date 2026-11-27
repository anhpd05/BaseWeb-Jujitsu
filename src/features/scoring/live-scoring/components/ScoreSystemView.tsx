"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, ConfirmDialog, EmptyState, IconButton, Input, KeyValue, PageHeader, Select, Table, Tabs } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useLiveCore } from "../hooks";
import { JUDGE_POSITIONS, mmss, medicalUsed, STATUS_BADGE, subRemaining, winningPoints, type JudgePos, type ScoreState } from "../model";
import { useLive } from "../store";
import { EndMatchModal, JudgeScoresModal, OvertimeModal, ResetAllModal, ScoreEditModal } from "./ScoreSystemModals";

type Dialog = { kind: "ot" | "reset" | "end" | "resetRound" | "nextRound" } | { kind: "judge" | "edit"; round: string; pos: JudgePos };
type Tab = "judges" | "logs" | "round";

const SCORE_LABEL: Record<ScoreState, string> = { scoring: "Đang chấm", sent: "Đã gửi · chờ duyệt", skipped: "Bỏ qua", approved: "Đã duyệt" };

const DISPLAYS = [
  ["display1", "Trình chiếu 1"],
  ["display2", "Trình chiếu 2"],
  ["display3", "Đồng hồ"],
  ["tablet", "Tablet đồng hồ"],
  ["headJudge", "Giám sát"],
] as const;

/** HJ-02 · Bàn điều khiển: the head judge's console (clock, sub-timers, judges, round approval). */
export function ScoreSystemView() {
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
  const running = l.status === "RUNNING";

  return (
    <>
      <PageHeader eyebrow={["Vận hành", c.slot, c.bout && `Trận ${c.bout}`].filter(Boolean).join(" · ")} title="Bàn điều khiển" subtitle={c.category} />
      {c.match.resultType === "WALKOVER" && (
        <Alert tone="warn">Trận đã có kết quả thắng do đối thủ vắng (WO) — có thể đóng màn trình diễn và chuyển trận mà không ghi đè kết quả chính thức.</Alert>
      )}

      <div className="hj-console">
        <div className="hj-main">
          <section className="hj-arena" aria-label="Tỉ số và đồng hồ trận">
            <div className="hj-side is-red">
              <span>Góc đỏ</span>
              <b>{c.red.name}</b>
              <small>{c.red.unit}</small>
              <i>{c.totals.red}</i>
            </div>
            <div className={cn("hj-clock", c.low && "is-low")}>
              <span>{c.roundLabel}</span>
              <b>{c.clock}</b>
              <Badge tone={STATUS_BADGE[l.status]}>{c.statusLabel}</Badge>
            </div>
            <div className="hj-side is-blue">
              <span>Góc xanh</span>
              <b>{c.blue.name}</b>
              <small>{c.blue.unit}</small>
              <i>{c.totals.blue}</i>
            </div>
          </section>

          <Card className="hj-pad">
            <div className="hj-run">
              <Button variant="primary" size="lg" disabled={running} onClick={live.start}>
                <span aria-hidden>▶</span> Bắt đầu / Tiếp tục
              </Button>
              <Button variant="dark" size="lg" disabled={!running} onClick={live.pause}>
                <span aria-hidden>❚❚</span> Tạm dừng
              </Button>
            </div>

            <div className="hj-adj">
              <Button variant="ghost" onClick={() => live.adjust(-1)}>
                − Giảm giờ
              </Button>
              <Select
                aria-label="Bước chỉnh giờ"
                className="hj-step"
                value={String(l.step)}
                onChange={(e) => live.patch({ step: +e.target.value })}
                options={[
                  { value: "5", label: "±5 giây" },
                  { value: "10", label: "±10 giây" },
                  { value: "30", label: "±30 giây" },
                ]}
              />
              <Button variant="ghost" onClick={() => live.adjust(1)}>
                + Tăng giờ
              </Button>
              <label className="hj-dur">
                <span>Thời lượng hiệp (giây)</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={String(Math.round(l.rem))}
                  disabled={running}
                  onChange={(e) => {
                    const v = Math.max(0, +e.target.value || 0);
                    live.patch({ rem: v, base: v });
                  }}
                />
              </label>
            </div>

            <div className="hj-subs">
              <button type="button" aria-pressed={l.brk.on} className={cn("hj-sub", l.brk.on && "is-on")} onClick={live.toggleBreak}>
                <span>Nghỉ giữa hiệp</span>
                <b>{l.brk.on ? mmss(subRemaining(l.brk, now)) : "01:00"}</b>
              </button>
              <button type="button" aria-pressed={l.td.on} className={cn("hj-sub", l.td.on && "is-on")} onClick={live.toggleTakedown}>
                <span>Takedown 20 giây</span>
                <b>{l.td.on ? mmss(subRemaining(l.td, now)) : "00:20"}</b>
              </button>
              <button type="button" aria-pressed={l.med.red.on} className={cn("hj-sub is-red", l.med.red.on && "is-on")} onClick={() => live.toggleMedical("red")}>
                <span>Y tế góc đỏ</span>
                <b>{mmss(medR)}</b>
                <small>Cộng dồn, tối đa 03:00</small>
              </button>
              <button type="button" aria-pressed={l.med.blue.on} className={cn("hj-sub is-blue", l.med.blue.on && "is-on")} onClick={() => live.toggleMedical("blue")}>
                <span>Y tế góc xanh</span>
                <b>{mmss(medB)}</b>
                <small>Cộng dồn, tối đa 03:00</small>
              </button>
            </div>

            <div className="hj-flow">
              <Button variant="ghost" onClick={() => setDialog({ kind: "nextRound" })}>
                Sang hiệp kế
              </Button>
              <Button variant="ghost" onClick={() => setDialog({ kind: "ot" })}>
                {`Hiệp phụ (OT)${l.otUsed ? " · đã dùng" : ""}`}
              </Button>
            </div>

            <div className="hj-danger">
              <span className="lbl">Thao tác không hoàn tác</span>
              <div className="hj-danger-acts">
                <Button variant="ghost" icon="refresh" onClick={() => setDialog({ kind: "resetRound" })}>
                  Đặt lại đồng hồ hiệp
                </Button>
                <Button variant="danger" onClick={() => setDialog({ kind: "reset" })}>
                  Đặt lại toàn trận
                </Button>
                <Button variant="danger" fill icon="flagSm" onClick={() => setDialog({ kind: "end" })}>
                  Kết thúc trận
                </Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="hj-aside">
          <Card>
            <CardHeader level="h3" title="Màn hình phụ" />
            <div className="hj-links">
              {DISPLAYS.map(([key, label]) => (
                <Button key={key} variant="ghost" icon="monitor" href={`/headjudge/${key}`}>
                  {label}
                </Button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader level="h3" title="Thông tin trận" />
            <div className="card-b">
              <KeyValue
                items={[
                  ["Nội dung", c.category],
                  ["Góc đỏ", `${c.red.name} · ${c.red.unit}`],
                  ["Góc xanh", `${c.blue.name} · ${c.blue.unit}`],
                  ["Trạng thái", `${c.statusLabel} · ${c.roundLabel}`],
                ]}
              />
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <div className="card-h">
          <Tabs<Tab>
            value={tab}
            onChange={setTab}
            items={[
              { value: "judges", label: "Giám định" },
              { value: "logs", label: "Nhật ký", count: l.logs.length },
              { value: "round", label: "Chốt điểm hiệp" },
            ]}
          />
        </div>
        {tab === "judges" && (
          <div className="split even card-b">
            <div className="stack hj-seats">
              <span className="lbl">Vị trí giám định</span>
              {l.judges.map((j) => (
                <div key={j.pos} className="hj-seat">
                  <b>{j.pos}</b>
                  <span className="grow">{j.name || "Chưa có giám định"}</span>
                  <Badge tone={j.online ? "ok" : "neutral"}>{j.online ? "Trực tuyến" : "Ngoại tuyến"}</Badge>
                  {j.name && <IconButton icon="x" tone="red" size={44} label={`Gỡ giám định ${j.pos}`} onClick={() => live.removeJudge(j.pos)} />}
                </div>
              ))}
            </div>
            <div className="stack hj-seats">
              <span className="lbl">Yêu cầu ghép đang chờ</span>
              {l.pending.length === 0 && <div className="fhelp">Không có yêu cầu ghép nào đang chờ.</div>}
              {l.pending.map((p) => (
                <div key={p.pos} className="hj-seat is-pending">
                  <b>{p.pos}</b>
                  <span className="grow">{`${p.name} · ${p.at}`}</span>
                  <Button variant="ok" onClick={() => live.approvePair(p.pos)}>
                    Duyệt
                  </Button>
                  <Button variant="danger" onClick={() => live.rejectPair(p.pos)}>
                    Từ chối
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
        {tab === "logs" &&
          (l.logs.length === 0 ? (
            <EmptyState title="Chưa có nhật ký">Thao tác của trọng tài chính và giám định trong trận sẽ hiện ở đây.</EmptyState>
          ) : (
            <Table minWidth={640}>
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Vị trí</th>
                  <th>Nội dung</th>
                </tr>
              </thead>
              <tbody>
                {l.logs.map((x, i) => (
                  <tr key={i}>
                    <td className="mono">{x[0]}</td>
                    <td>{x[1]}</td>
                    <td>{x[2]}</td>
                    <td>{x[3]}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ))}
        {tab === "round" && (
          <>
            <Table minWidth={900}>
              <thead>
                <tr>
                  <th>Hiệp</th>
                  {JUDGE_POSITIONS.map((j) => (
                    <th key={j}>{j}</th>
                  ))}
                  <th>Màn chiếu</th>
                  <th className="r">Tổng đã duyệt</th>
                </tr>
              </thead>
              <tbody>
                {rounds.map((rn) => {
                  const R = l.rounds[rn];
                  const roundName = rn === "OT" ? "Hiệp phụ" : `Hiệp ${rn}`;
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
                      <td className="nw">
                        <b>{roundName}</b>
                      </td>
                      {JUDGE_POSITIONS.map((j) => {
                        const x = R[j];
                        if (!x)
                          return (
                            <td key={j}>
                              <span className="hj-cell is-none">
                                <b>—</b>
                                <small>Chưa có điểm</small>
                              </span>
                            </td>
                          );
                        const w = winningPoints(x.red, x.blue);
                        return (
                          <td key={j}>
                            <button type="button" className={cn("hj-cell", `is-${x.state}`)} onClick={() => setDialog({ kind: x.state === "approved" ? "edit" : "judge", round: rn, pos: j })}>
                              <b>{x.state === "scoring" ? "—" : `${w.red} – ${w.blue}`}</b>
                              <small>{SCORE_LABEL[x.state]}</small>
                            </button>
                          </td>
                        );
                      })}
                      <td>
                        <label className="check hj-show">
                          <input type="checkbox" aria-label={`Hiện lên màn chiếu · ${roundName}`} checked={!!R.display} onChange={() => live.setRoundDisplay(rn, !R.display)} />
                          Hiện lên màn chiếu
                        </label>
                      </td>
                      <td className={cn("r", n ? "num" : "c-muted")}>{n ? `${a} – ${b}` : "Chưa có điểm duyệt"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <div className="card-f">Duyệt điểm từng giám định và bật hiển thị lên màn chiếu là hai thao tác độc lập. Hiệp chưa duyệt chưa tính vào tổng chính thức.</div>
          </>
        )}
      </Card>

      {dialog?.kind === "ot" && <OvertimeModal onClose={close} />}
      {dialog?.kind === "reset" && <ResetAllModal onClose={close} />}
      {dialog?.kind === "end" && <EndMatchModal onClose={close} />}
      {dialog?.kind === "judge" && <JudgeScoresModal round={dialog.round} pos={dialog.pos} onClose={close} />}
      {dialog?.kind === "edit" && <ScoreEditModal round={dialog.round} pos={dialog.pos} onClose={close} />}
      {dialog?.kind === "resetRound" && (
        <ConfirmDialog
          danger
          eyebrow="Thao tác không hoàn tác"
          title="Đặt lại đồng hồ hiệp?"
          confirmLabel="Đặt lại đồng hồ"
          body={["Đồng hồ hiệp về thời lượng ban đầu và dừng lại. Điểm giám định và nhật ký được giữ nguyên."]}
          onClose={close}
          onConfirm={() => {
            live.reset();
            close();
          }}
        />
      )}
      {dialog?.kind === "nextRound" && (
        <ConfirmDialog
          eyebrow="Chuyển hiệp"
          title={`Sang hiệp ${l.round + 1}?`}
          confirmLabel="Sang hiệp kế"
          body={["Đồng hồ về thời lượng hiệp và dừng lại; hiệp mới bắt đầu chưa có điểm. Điểm các hiệp trước được giữ nguyên."]}
          onClose={close}
          onConfirm={() => {
            live.nextRound();
            close();
          }}
        />
      )}
    </>
  );
}
