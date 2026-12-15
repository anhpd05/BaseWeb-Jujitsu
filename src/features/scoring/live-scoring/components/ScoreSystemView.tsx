"use client";

import Link from "next/link";
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Badge, Card, CardHeader, ConfirmDialog, EmptyState, ErrorState, Icon, IconButton, Input, LoadingState, Select, Table, Tabs } from "@/components/ui";
import { cn } from "@/lib/cn";
import { VENUE_MODE } from "@/lib/venue-mode";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { useToast } from "@/store/toast";
import { clockControls, medical, takedown } from "../clock-controls";
import { useCreatePin, useLiveCore, useVenueSocket } from "../hooks";
import { judgeControls } from "../judge-controls";
import { CORNERS, countsOnApprove, formatScore, JUDGE_POSITIONS, judgePoints, matLabel, medicalRemaining, type Corner, type JudgePos, type ScoreState } from "../model";
import { roundControls } from "../round-controls";
import { useTimerCues } from "../sounds";
import { useLive } from "../store";
import { Scoreboard1, Scoreboard2 } from "./Displays";
import { JudgePinQrModal } from "./JudgePinQrModal";
import { EndMatchModal, JudgeScoresModal, LeaveMatModal, ResetAllModal, roundName, ScoreEditModal, useOvertime, WalkoverModal } from "./ScoreSystemModals";
import { useSubClockDialogs } from "./SubClockDialogs";
import { OutboxBadge } from "./VenueDeskStatus";

// Hộp thoại của bàn, kèm trận lúc mở: laptop sang trận khác thì hộp tự ẩn, nút trong hộp gửi đúng trận đó (venue từ
// chối nếu đã đổi trận) chứ không ghi sang trận mới.
type Dialog = { matchId: string } & (
  | { kind: "reset" | "end" | "nextRound" | "leave" }
  | { kind: "scores"; round: string }
  | { kind: "edit"; round: string; pos: JudgePos }
  | { kind: "remove"; pos: JudgePos }
);
type DialogInput = Dialog extends infer D ? (D extends Dialog ? Omit<D, "matchId"> : never) : never;
/** Hiệp của một trận (popup tự mở, hàng đang chọn của bảng chốt điểm). */
type MatchRound = { matchId: string; round: string };
type SetTab = "judges" | "logs" | "round";
type PrevTab = "display1" | "display2" | "display3";

// Nhãn trạng thái phiếu của một giám định trong bảng chốt điểm hiệp
const SCORE_LABEL: Record<ScoreState, string> = { scoring: "Scoring", sent: "Pending", skipped: "Skipped", approved: "Done" };
// Thời lượng hiệp gõ tay tối đa (giây), giống giới hạn của venue
const ROUND_SECONDS_MAX = 3600;
// Màn chiếu mở từ bảng chốt điểm, thứ tự như RoundEndTab của MMA. Venue: tab mới (màn nào cũng nối laptop sân); backend
// giả: cùng tab để dùng chung trạng thái sàn.
const SCREENS = [
  ["display2", "Scoreboard 2"],
  ["display1", "Scoreboard 1"],
  ["display3", "Scoreboard 3"],
] as const;
const screenTarget = VENUE_MODE ? "_blank" : undefined;
// Hàng J± như MMA: góc đỏ bên trái đếm ngược J3→J1, góc xanh bên phải J1→J3
const JUDGE_DESC = [...JUDGE_POSITIONS].reverse();

/**
 * HJ-02 · Bàn điều khiển của trọng tài chính, bố cục như màn score-system của mma: toàn màn hình, 4 ô — điều khiển
 * đồng hồ · xem trước màn chiếu · nhãn hai góc (Label RED - BLUE) · ghép giám định / nhật ký / chốt điểm hiệp.
 */
export function ScoreSystemView() {
  useVenueSocket("desk");
  const c = useLiveCore();
  const { l, now } = c;
  const live = useLive();
  const [setTab, setSetTab] = useState<SetTab>("judges");
  const [prevTab, setPrevTab] = useState<PrevTab>("display1");
  const [dialog, setDialogState] = useState<Dialog | null>(null);
  const toast = useToast();
  const createPin = useCreatePin();
  // Popup QR + PIN để giám định quét bằng điện thoại.
  const [pinQr, setPinQr] = useState(false);
  const newPin = () => {
    createPin.mutate();
    setPinQr(true);
  };
  // Mở hộp thoại cho trận màn đang hiện.
  const setDialog = (d: DialogInput) => l.matchId && setDialogState({ ...d, matchId: l.matchId } as Dialog);
  const close = () => setDialogState(null);
  // Hàng đang chọn của bảng chốt điểm (null: hiệp mới nhất), popup Điểm giám định mở theo hàng này như MMA
  const [selRound, setSelRound] = useState<MatchRound | null>(null);
  // Hiệp vừa có giám định gửi phiếu, chờ bàn xem (GlobalJudgePopup của MMA): popup tự mở khi bàn không đang mở hộp khác
  const [notice, setNotice] = useState<MatchRound | null>(null);
  // Trận W.O đã đóng popup (popup tự hiện lại khi sang trận W.O khác)
  const [woClosed, setWoClosed] = useState<string | null>(null);
  const ot = useOvertime(l.matchId);
  const subClocks = useSubClockDialogs(l, now);
  useTimerCues(l, now);
  useEffect(
    () =>
      useLive.subscribe((s, prev) => {
        if (!s.matchId || s.matchId !== prev.matchId) return;
        for (const [key, R] of Object.entries(s.rounds))
          if (JUDGE_POSITIONS.some((j) => R[j]?.state === "sent" && prev.rounds[key]?.[j]?.state !== "sent")) {
            setSelRound({ matchId: s.matchId, round: key });
            setNotice({ matchId: s.matchId, round: key });
            return;
          }
      }),
    [],
  );
  if (c.gate.error || c.gate.loading || !c.match)
    return (
      <Shell c={c}>
        <main className="ss-state">
          {c.gate.error ? <ErrorState what="trận trên sàn" onRetry={c.gate.retry} /> : (
            <Card>
              {c.gate.loading ? <LoadingState label="Đang tải trận trên sàn…" /> : (
                <EmptyState title="Chưa mở trận">
                  <Link className="kbtn" href="/headjudge/tournaments">Select Mat &amp; Match</Link>
                </EmptyState>
              )}
            </Card>
          )}
        </main>
      </Shell>
    );

  const running = l.status === "RUNNING";
  // Trận đã xử W.O từ trước (kết quả đã ghi): popup W.O tự hiện, đóng rồi thì nút END MATCH mở lại
  const walkover = c.match.resultType === "WALKOVER";
  const woShown = walkover && woClosed !== c.match.id;
  const rounds = Object.keys(l.rounds);
  // Hàng của bảng chốt điểm: hiệp đã có giám định gửi phiếu (kể cả phiếu đang sửa lại sau khi nộp), như RoundEndTab
  const rows = rounds.filter((rn) => JUDGE_POSITIONS.some((j) => countsOnApprove(l.rounds[rn][j]) || l.rounds[rn][j]?.state === "approved"));
  const sel = selRound?.matchId === l.matchId && rows.includes(selRound.round) ? selRound.round : rows.at(-1);
  // Hộp thoại của trận đang hiện; hộp mở từ trận trước thì bỏ.
  const open = dialog?.matchId === l.matchId ? dialog : null;
  // Popup tự mở: hiệp vừa có phiếu, của trận này, còn phiếu chờ duyệt, và bàn không đang mở hộp nào khác.
  const waiting = notice?.matchId === l.matchId && JUDGE_POSITIONS.some((j) => countsOnApprove(l.rounds[notice.round]?.[j])) ? notice.round : null;
  const scoresRound = open?.kind === "scores" ? open.round : !open && !ot.modal && !woShown && !pinQr ? waiting : null;
  const closeScores = () => {
    setNotice(null);
    close();
  };
  const medRem = (k: Corner | "both") => Math.ceil(medicalRemaining(l.med[k], now));
  const pendingTotal = rounds.reduce((n, rn) => n + JUDGE_POSITIONS.filter((j) => l.rounds[rn][j]?.state === "sent").length, 0);
  const seated = l.judges.filter((j) => j.name);
  const ended = !!l.ended;
  // Hiệp trên bàn (Round: N, dòng Status) là hiệp đang chấm, cùng số với bảng giám định và Giám sát: sau khi duyệt
  // hiệp thì sang hiệp kế ngay dù đồng hồ chưa chạy. Ô xem trước Scoreboard 3 là đồng hồ nên theo hiệp của đồng hồ như
  // màn chiếu. roundLabel của hooks dùng chung với màn chiếu nên giữ tiếng Việt, ở đây dựng chữ tiếng Anh riêng.
  const roundNo = c.scoringKey;
  const roundEn = l.ot ? "OT" : `Round ${roundNo}`;
  const clockRoundEn = l.ot ? "OT" : `Round ${l.timerRound ?? l.round}`;
  // Đã ghi kết quả (venue) mà chưa sang trận kế (mất nối giữa hai lệnh, hoặc ack ghi kết quả bị mất): bấm lại để thử
  // riêng next_match, không gửi lại kết quả.
  const goNext = async () => {
    if (!l.matchId) return;
    if ((await roundControls.nextMatch(l.matchId)) === null) toast("Sàn đã hết trận.");
  };

  const medicalSide = (k: Corner) => {
    const on = l.med[k].on;
    const seconds = medRem(k);
    const name = k.toUpperCase();
    // Như MMA: góc đỏ "- + ▶ số" từ trái sang, góc xanh đối xứng "số ▶ + -"
    const parts = [
      <IconButton key="minus" icon="minus" label={`Medical time -1s, ${name}`} className={`kbtn is-${k}`} disabled={ended} onClick={() => medical.adjust(k, -1)} />,
      <IconButton key="plus" icon="plus" label={`Medical time +1s, ${name}`} className={`kbtn is-${k}`} disabled={ended} onClick={() => medical.adjust(k, 1)} />,
      <IconButton key="run" icon={on ? "pause" : "play"} label={`${on ? "Stop" : "Start"} medical clock, ${name}`} className={`kbtn is-grow is-${k}`} disabled={ended} aria-pressed={on} onClick={() => (on ? medical.stop(k) : medical.start(k))} />,
      <b key="sec" className={`ss-med-sec is-${k}`} aria-label={`Medical ${name}: ${seconds}s left`}>{seconds}</b>,
    ];
    return (
      <div key={k} className={`ss-med-side is-${k}`} role="group" aria-label={name}>
        {k === "blue" ? parts.reverse() : parts}
      </div>
    );
  };

  return (
    <Shell c={c}>
      <main className="ss-grid">
        {/* ô 1 · điều khiển đồng hồ */}
        <section className="ss-cell ss-ctl" aria-label="Clock controls">
          <div className="ss-r1">
            <div className="ss-r1-main">
              <button
                type="button"
                className={cn("kbtn is-big", running && "is-on")}
                disabled={!!l.ended}
                onClick={() => void (running ? clockControls.pause() : clockControls.start())}
              >
                <Icon name={running ? "pause" : "play"} /> {running ? "pause" : "start"}
              </button>
              <div className="ss-step">
                <span>seconds:</span>
                <div className="ss-stack">
                  <button type="button" className="kbtn" disabled={running || ended} onClick={() => clockControls.adjust(1)} aria-label={`Add ${l.step} seconds`}>+{l.step}s</button>
                  <button type="button" className="kbtn" disabled={running || ended} onClick={() => clockControls.adjust(-1)} aria-label={`Subtract ${l.step} seconds`}>-{l.step}s</button>
                </div>
                <Select className="ss-sel" aria-label="Adjust step" value={String(l.step)} onChange={(e) => live.patch({ step: +e.target.value })} options={[5, 10, 30].map((v) => ({ value: String(v), label: `±${v}s` }))} />
              </div>
            </div>
            {/* Thời lượng hiệp như MMA: chỉ sửa khi đồng hồ chưa chạy (IDLE); gõ xong bấm Enter hoặc rời ô mới áp dụng, Esc
                trả lại số cũ. key đổi khi thời lượng đổi để ô hiện lại giá trị mới */}
            <Input
              key={`${l.matchId}:${l.timerRound ?? l.round}:${l.base}`}
              className="ss-dur"
              type="number"
              inputMode="numeric"
              min={1}
              max={ROUND_SECONDS_MAX}
              aria-label="Round duration (seconds)"
              title="Round duration (seconds); editable only while the clock is idle, press Enter to apply"
              defaultValue={String(l.base)}
              disabled={l.status !== "IDLE"}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
                if (e.key === "Escape") {
                  e.currentTarget.value = String(l.base);
                  e.currentTarget.blur();
                }
              }}
              onBlur={(e) => {
                // Như MMA: ô trống hoặc số sai thì trả lại thời lượng cũ, không gửi lệnh
                const v = Math.floor(+e.currentTarget.value);
                if (!e.currentTarget.value.trim() || !Number.isFinite(v) || v < 1 || v > ROUND_SECONDS_MAX) {
                  e.currentTarget.value = String(l.base);
                  return;
                }
                if (v !== l.base) clockControls.setDuration(v);
              }}
            />
            <div className="ss-r1-acts">
              {/* Đặt lại đồng hồ hiệp ngay, không hỏi, như MMA: chỉ khi đồng hồ đang dừng hoặc chưa chạy */}
              <button type="button" className="kbtn is-danger" disabled={l.status !== "PAUSED" && l.status !== "IDLE"} onClick={clockControls.reset}>
                RESET
              </button>
              {/* Một trận chỉ một hiệp phụ: tạo rồi thì khóa nút */}
              <button type="button" className={cn("kbtn", l.otUsed && "is-mark")} disabled={l.otUsed || ot.busy} title={l.otUsed ? "Match already has an overtime round (OT)" : undefined} onClick={ot.start}>
                OT{l.otUsed && <Icon name="check" />}
              </button>
              {/* Break như MMA: khóa khi đồng hồ chính chạy; chưa chạy và chưa hiện thì bắt đầu đếm, rồi mở hộp Break */}
              <button type="button" className={cn("kbtn", l.brk.on && "is-on")} aria-pressed={l.brk.on} disabled={running || !!l.ended} onClick={subClocks.openBreak}>
                break
              </button>
              <Hold aria-label="Refresh"><Icon name="refresh" /></Hold>
            </div>
          </div>

          {/* J± như MMA, giữ chỗ: venue chưa có lệnh cộng/trừ điểm theo giám định */}
          {(["+", "-"] as const).map((sign) => (
            <div key={sign} className="ss-jrow">
              {JUDGE_DESC.map((j) => <Hold key={`red-${j}`} className="is-tx-red">{`${j}${sign}`}</Hold>)}
              <span className="ss-pts">Points</span>
              {JUDGE_POSITIONS.map((j) => <Hold key={`blue-${j}`} className="is-tx-blue">{`${j}${sign}`}</Hold>)}
            </div>
          ))}

          <div className="ss-r3">
            {/* Takedown 20 giây chạy song song với đồng hồ hiệp; bấm lại là đếm lại từ đầu, khóa khi hiệp đã dừng hẳn */}
            <button type="button" className="kbtn" aria-pressed={l.td.on} disabled={ended || l.status === "STOPPED"} onClick={subClocks.openTakedown}>
              <Icon name="clock" /> 20s Start/Reset
            </button>
            <button type="button" className="kbtn" disabled={ended} onClick={takedown.reset}>
              <Icon name="wind" /> Takedown Close
            </button>
          </div>
          {/* VR như MMA, giữ chỗ: chưa có xem lại video */}
          <div className="ss-r3">
            <Hold className="is-tx-red" aria-label="VR RED"><Icon name="video" /> VR</Hold>
            <Hold className="is-tx-blue" aria-label="VR BLUE"><Icon name="video" /> VR</Hold>
          </div>

          <div className="ss-med">
            {medicalSide(CORNERS[0])}
            <h2 className="ss-lbl">Medical Time</h2>
            {medicalSide(CORNERS[1])}
          </div>

          <div className="ss-r5">
            <span className="ss-lbl">
              Round: <b className="ss-round" aria-label={roundEn}>{roundNo}</b>
            </span>
            {/* Venue: đồng hồ tự sang hiệp khi hết giờ như MMA nên ⊕ là giữ chỗ; backend giả: ⊕ mở hộp sang hiệp kế */}
            {VENUE_MODE ? (
              <Hold className="is-tx-green" aria-label="Next round">⊕</Hold>
            ) : (
              <button type="button" className="kbtn is-tx-green" aria-label="Next round" onClick={() => setDialog({ kind: "nextRound" })}>⊕</button>
            )}
            <Hold className="is-tx-red" aria-label="Previous round">⊖</Hold>
            <span className="ss-lbl">Rounds</span>
            {/* Số hiệp của trận như MMA, giữ chỗ: ô không điều khiển, đổi số không gửi gì */}
            <Select className="ss-sel" aria-label="Rounds" defaultValue="2" options={["1", "2", "3", "4", "5"].map((v) => ({ value: v, label: v }))} />
          </div>
          <div className={cn("ss-r6", VENUE_MODE && !ended && "has-leave")}>
            <button type="button" className="kbtn is-danger" onClick={() => setDialog({ kind: "reset" })}>
              RESET ALL
            </button>
            {/* Như END MATCH của MMA: dừng đồng hồ rồi mở form kết quả; trận W.O thì mở lại popup W.O (kết quả đã ghi). Venue:
                đã có kết quả mà sàn chưa sang trận kế thì nút thành "NEXT MATCH" để thử lại. */}
            <button
              type="button"
              className="kbtn is-primary"
              disabled={ended && !walkover && !VENUE_MODE}
              onClick={() => {
                if (ended && !walkover) return void goNext();
                if (running) clockControls.pause();
                if (walkover) setWoClosed(null);
                else setDialog({ kind: "end" });
              }}
            >
              {!ended ? "END MATCH" : VENUE_MODE && !walkover ? "NEXT MATCH" : "RESULT SAVED"}
            </button>
            <IconButton icon="maximize" label="Fullscreen" className="kbtn" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())} />
            <Hold aria-label="Display"><Icon name="monitor" /></Hold>
            {/* Y tế cả hai góc: mỗi lần bấm đếm lại quỹ riêng, số là giây còn lại */}
            <button
              type="button"
              className={cn("kbtn", l.med.both.on && "is-on")}
              disabled={ended}
              aria-pressed={l.med.both.on}
              aria-label={`${l.med.both.on ? "Stop" : "Start"} medical time, both corners`}
              onClick={() => (l.med.both.on ? medical.stop("both") : medical.start("both"))}
            >
              <Icon name={l.med.both.on ? "pause" : "play"} /> <Icon name="medical" /> {medRem("both")}s
            </button>
            {/* Venue: trận chưa có kết quả thì rời sàn được (venue từ chối nếu đã duyệt hiệp) để chấm sàn, ngày khác */}
            {VENUE_MODE && !ended && (
              <button type="button" className="kbtn" onClick={() => setDialog({ kind: "leave" })}>
                LEAVE MAT
              </button>
            )}
          </div>
          {/* Rollback trận như MMA, giữ chỗ: venue chưa có lệnh hoàn tác trận */}
          <div className="ss-rb">
            <Hold className="is-danger is-sm">Rollback trận</Hold>
          </div>
        </section>

        {/* ô 2 · xem trước màn chiếu */}
        <section className="ss-cell" aria-label="Scoreboard preview">
          <div className="ss-tabs">
            <Tabs<PrevTab>
              value={prevTab}
              onChange={setPrevTab}
              items={[
                { value: "display1", label: "Scoreboard 1" },
                { value: "display2", label: "Scoreboard 2" },
                { value: "display3", label: "Scoreboard 3" },
              ]}
            />
          </div>
          <div className="ss-board">
            {prevTab === "display3" ? (
              <div className="ss-board-clock">
                <b className={cn(c.low && "is-low")}>{c.clock}</b>
                <span>{clockRoundEn}</span>
              </div>
            ) : (
              <div className="sb-stage ss-stage">{prevTab === "display1" ? <Scoreboard1 c={c} /> : <Scoreboard2 c={c} />}</div>
            )}
          </div>
        </section>

        {/* ô 3 · nhãn hai góc trên màn chiếu như MatchConfig của MMA: tên, nội dung, đơn vị lấy từ trận đang mở, chỉ đọc.
            Venue chưa có lệnh đổi nhãn màn chiếu nên kiểu nhãn, cỡ chữ, set, clear, Show country code là giữ chỗ */}
        <section className="ss-cell" aria-label="Match label">
          <fieldset className="ss-lab">
            <legend>Label RED - BLUE</legend>
            <div className="ss-lab-names">
              {CORNERS.map((k) => (
                <Input key={k} readOnly className={`ss-lab-name is-${k}`} aria-label={`Name ${k.toUpperCase()}`} value={c[k].name} />
              ))}
            </div>
            <label className="ss-lab-row">
              <span>category</span>
              <Input readOnly value={c.category} />
            </label>
            <div className="ss-lab-row">
              <Select className="ss-sel" aria-label="Label mode" defaultValue="fixed" options={[{ value: "fixed", label: "Text Fixed" }, { value: "dynamic", label: "Text Dynamic" }]} />
              <span>font size:</span>
              <Select className="ss-sel" aria-label="Font size" defaultValue="100" options={["90", "100", "120"].map((v) => ({ value: v, label: v }))} />
              <Hold className="is-sm">set</Hold>
              <Hold className="is-sm">clear</Hold>
            </div>
            <div className="ss-lab-country">
              {CORNERS.map((k) => (
                <label key={k} className="ss-lab-row">
                  <span>{`country ${k.toUpperCase()}:`}</span>
                  <Input readOnly value={c[k].unit || "-"} />
                </label>
              ))}
            </div>
            <p className="ss-lab-status">{`Status: ${c.statusLabel} | Round: ${roundNo}`}</p>
            <label className="ss-lab-chk">
              <input type="checkbox" defaultChecked /> Show country code
            </label>
          </fieldset>
        </section>

        {/* ô 4 · ghép giám định / nhật ký / chốt điểm hiệp (SystemSettings của MMA) */}
        <section className="ss-cell" aria-label="Judges, logs and round scores">
          <div className="ss-tabs">
            <Tabs<SetTab>
              value={setTab}
              onChange={setSetTab}
              items={[
                { value: "judges", label: "SETScoring APP Device Assignment", count: l.pending.length || undefined },
                { value: "logs", label: "Logs", count: l.logs.length },
                { value: "round", label: "Round End Scores", count: pendingTotal || undefined },
              ]}
            />
          </div>

          {setTab === "judges" && (
            <>
            <div className="ss-sh">
              <h2 className="ss-sh-t">Judge Management</h2>
              {/* Popup QR + PIN cho máy giám định (AuthenticationWebAppButton của MMA), chỉ venue mới ghép máy thật */}
              {VENUE_MODE && (
                <button type="button" className="kbtn is-sm" disabled={createPin.isPending} onClick={newPin}>
                  Authentication Web App
                </button>
              )}
            </div>
            <div className="ss-boxes">
              <Card className="ss-box">
                <CardHeader title="Pending Approval" actions={<Badge tone="pending">{l.pending.length}</Badge>} />
                {l.pending.length === 0 ? (
                  <EmptyState>Không có yêu cầu chờ duyệt</EmptyState>
                ) : (
                  l.pending.map((p) => (
                    <div key={p.token ?? p.pos} className="ss-judge">
                      <b className="ss-av">{p.pos}</b>
                      <div className="ss-judge-t">
                        <span>{p.name}</span>
                        <small>{`New seat ${p.pos} · ${p.at}`}</small>
                      </div>
                      <button type="button" className="kbtn is-sm is-ok" onClick={() => judgeControls.approvePair(p)}>
                        ACCEPT
                      </button>
                      <button type="button" className="kbtn is-sm is-danger" onClick={() => judgeControls.rejectPair(p)}>
                        REJECT
                      </button>
                    </div>
                  ))
                )}
              </Card>
              <Card className="ss-box">
                <CardHeader title="Active Judges" actions={<Badge tone="ok">{`${seated.length} / ${JUDGE_POSITIONS.length}`}</Badge>} />
                {seated.length === 0 ? (
                  <EmptyState>Chưa có giám định nào vào bàn</EmptyState>
                ) : (
                  seated.map((j) => (
                    <div key={j.pos} className="ss-judge">
                      <b className="ss-av">{j.pos}</b>
                      <div className="ss-judge-t">
                        <span>{j.name}</span>
                        <small className={j.online ? "is-on" : undefined}>{j.online ? "Trực tuyến" : "Ngoại tuyến"}</small>
                      </div>
                      <button type="button" className="kbtn is-sm is-danger" onClick={() => setDialog({ kind: "remove", pos: j.pos })}>
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </Card>
            </div>
            </>
          )}

          {setTab === "logs" && (
            <>
              <div className="ss-sh">
                <h2 className="ss-sh-t">System Audit Logs</h2>
                <span className="ss-total">{`Total: ${l.logs.length} events`}</span>
              </div>
              {/* Lọc theo nhóm như LogsTab của MMA, giữ chỗ: nhật ký venue chưa có nhóm nên luôn hiện tất cả */}
              <div className="ss-chips">
                <Hold className="is-sm" aria-pressed="true">{`All (${l.logs.length})`}</Hold>
                {["Scoring", "Authentication", "Setup", "Control", "Result"].map((x) => (
                  <Hold key={x} className="is-sm">{x}</Hold>
                ))}
              </div>
              {l.logs.length === 0 ? (
                <EmptyState>Thao tác của trọng tài chính và giám định trong trận sẽ hiện ở đây.</EmptyState>
              ) : (
                <Table className="ss-compact">
                  <thead>
                    <tr>
                      <th scope="col">Time</th>
                      <th scope="col">Actor</th>
                      <th scope="col">Position</th>
                      <th scope="col">Action</th>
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
              )}
            </>
          )}

          {setTab === "round" && (
            <>
              <div className="ss-rnav">
                <nav className="ss-links" aria-label="Open scoreboard">
                  {SCREENS.map(([key, label]) => (
                    <Link key={key} className="kbtn is-sm" href={`/headjudge/${key}`} target={screenTarget}>
                      {label}
                    </Link>
                  ))}
                </nav>
                <div className="ss-links">
                  <button type="button" className="kbtn is-sm" disabled={!sel} onClick={() => sel && setDialog({ kind: "scores", round: sel })}>
                    Judge Scores
                  </button>
                  <Link className="kbtn is-sm" href="/headjudge/observer" target={screenTarget}>
                    Judge Observer Service
                  </Link>
                  <Link className="kbtn is-sm" href="/headjudge/tablet" target={screenTarget}>
                    Time control via tablet
                  </Link>
                </div>
              </div>
              <Table className="ss-compact ss-rounds">
                  <thead>
                    <tr>
                      <th scope="col"><span className="sr-only">Round</span></th>
                      {JUDGE_POSITIONS.map((j) => (
                        <th key={j} scope="col">
                          {j}
                        </th>
                      ))}
                      <th scope="col">Status</th>
                      <th scope="col">Confirmed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 && (
                      <tr>
                        <td colSpan={JUDGE_POSITIONS.length + 3}>
                          <EmptyState>Chưa có giám định nào nộp điểm</EmptyState>
                        </td>
                      </tr>
                    )}
                    {rows.map((rn) => {
                      const R = l.rounds[rn];
                      const name = roundName(rn);
                      const sent = JUDGE_POSITIONS.filter((j) => countsOnApprove(R[j])).length;
                      const done = JUDGE_POSITIONS.some((j) => R[j]?.state === "approved" || R[j]?.state === "skipped");
                      const pick = () => l.matchId && setSelRound({ matchId: l.matchId, round: rn });
                      return (
                        <tr key={rn} className={rn === sel ? "hl" : undefined}>
                          <th scope="row">
                            <button type="button" className="ss-rlabel" aria-pressed={rn === sel} onClick={pick}>
                              {name}
                            </button>
                          </th>
                          {JUDGE_POSITIONS.map((j) => {
                            const x = R[j];
                            // Phiếu còn đang chấm lần đầu hoặc bị bỏ qua không có điểm công bố.
                            const shown = x && (countsOnApprove(x) || x.state === "approved") ? judgePoints(x) : null;
                            const editable = x?.state === "approved";
                            return (
                              <td key={j}>
                                <button
                                  type="button"
                                  className={cn("ss-score", `is-${x?.state ?? "scoring"}`)}
                                  title={x ? SCORE_LABEL[x.state] : undefined}
                                  aria-label={`${j} ${name}: ${x ? SCORE_LABEL[x.state] : "Not sent"}${shown ? `, red ${shown.red} – blue ${shown.blue}` : ""}${editable ? ", press to edit" : ""}`}
                                  onClick={editable ? () => setDialog({ kind: "edit", round: rn, pos: j }) : pick}
                                >
                                  {shown ? formatScore(shown.red, shown.blue) : "–"}
                                  {editable && <Icon name="edit" size={12} />}
                                </button>
                              </td>
                            );
                          })}
                          <td>{done ? <Badge tone="ok">✓ Done</Badge> : sent > 0 && <Badge tone="pending">{`${sent} pending`}</Badge>}</td>
                          <td>
                            <label className="ss-chk">
                              <input
                                type="checkbox"
                                aria-label={`Show ${name} on scoreboard`}
                                checked={!!R.display}
                                disabled={VENUE_MODE && !done}
                                onChange={() => {
                                  pick();
                                  if (l.matchId) roundControls.confirmRound(l.matchId, rn, !R.display);
                                }}
                              />
                            </label>
                          </td>
                        </tr>
                      );
                    })}
                    {rows.length >= 2 && (
                      <tr className="is-total">
                        <th scope="row">TOTAL</th>
                        {JUDGE_POSITIONS.map((j) => {
                          const points = c.perJudge[j];
                          return <td key={j}>{points ? formatScore(points.red, points.blue) : "–"}</td>;
                        })}
                        <td colSpan={2} />
                      </tr>
                    )}
                  </tbody>
              </Table>
              {/* Thêm / bớt hiệp như RoundEndTab của MMA, giữ chỗ: số hiệp do venue quản lý */}
              <div className="ss-rfoot">
                <Hold className="is-sm"><Icon name="plus" /> Add round</Hold>
                <Hold className="is-sm"><Icon name="minus" /> Remove last round</Hold>
              </div>
            </>
          )}
        </section>
      </main>

      {open?.kind === "reset" && <ResetAllModal matchId={open.matchId} onClose={close} />}
      {open?.kind === "leave" && <LeaveMatModal matchId={open.matchId} onClose={close} />}
      {open?.kind === "end" && <EndMatchModal matchId={open.matchId} onClose={close} />}
      {scoresRound && l.matchId && <JudgeScoresModal key={`${l.matchId}:${scoresRound}`} matchId={l.matchId} round={scoresRound} onClose={closeScores} />}
      {open?.kind === "edit" && <ScoreEditModal matchId={open.matchId} round={open.round} pos={open.pos} onClose={close} />}
      {woShown && <WalkoverModal onClose={() => setWoClosed(c.match!.id)} />}
      {ot.modal}
      {subClocks.dialogs}
      {pinQr && <JudgePinQrModal pin={createPin.data?.pin} creating={createPin.isPending} onNewPin={() => createPin.mutate()} onClose={() => setPinQr(false)} />}
      {open?.kind === "remove" && (
        <ConfirmDialog
          danger
          eyebrow={`Judge ${open.pos}`}
          title="Remove judge from this match?"
          confirmLabel="Remove Judge"
          cancelLabel="Cancel"
          closeLabel="Close"
          body={["Máy của giám định bị ngắt khỏi ghế ngay. Phiếu đã duyệt được giữ nguyên; người vào thay phải ghép PIN lại."]}
          onClose={close}
          onConfirm={() => {
            judgeControls.removeJudge(open.pos);
            close();
          }}
        />
      )}
      {open?.kind === "nextRound" && (
        <ConfirmDialog
          eyebrow="Round change"
          title={`Go to round ${l.round + 1}?`}
          confirmLabel="Next round"
          cancelLabel="Cancel"
          closeLabel="Close"
          body={["Đồng hồ về thời lượng hiệp và dừng lại; hiệp mới bắt đầu chưa có điểm. Điểm các hiệp trước được giữ nguyên."]}
          onClose={close}
          onConfirm={() => {
            live.nextRound();
            close();
          }}
        />
      )}
    </Shell>
  );
}

// Khung toàn màn hình của bàn điều khiển: thanh trên cùng (biểu trưng, tiêu đề Score System, trận, lối sang Head Judge
// Board / Select Mat)
function Shell({ c, children }: { c: ReturnType<typeof useLiveCore>; children: ReactNode }) {
  const where = [matLabel(c.slot), c.bout && `Match ${c.bout}`, c.match && c.category].filter(Boolean).join(" · ");
  return (
    <div className="fs">
      <div className="ss">
        <header className="ss-top">
          <span className="brand-chip">
            {/* eslint-disable-next-line @next/next/no-img-element -- biểu trưng tĩnh của bộ nhận diện */}
            <img {...DAI_HOI_IMG.emblem} alt="" />
          </span>
          <h1>
            Score System
            <small>Head Judge</small>
          </h1>
          {where && <p className="ss-where">{where}</p>}
          <nav className="ss-nav" aria-label="Head judge screens">
            {/* Bàn chấm toàn màn hình không có Topbar: hiện số lệnh chờ lên cloud và nút Gửi lại ngay trên thanh này */}
            {VENUE_MODE && <OutboxBadge />}
            <Link className="kbtn is-sm" href="/headjudge/headJudge" target="_blank" rel="noreferrer">
              Head Judge Board
            </Link>
            <Link className="kbtn is-sm" href="/headjudge/tournaments">
              Select Mat
            </Link>
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}

/**
 * Nút giữ chỗ như bàn MMA: hiện và trông như nút thật nhưng venue chưa có lệnh tương ứng, nên bấm không làm gì
 * (không onClick, không toast, không gửi lệnh).
 */
function Hold({ className, ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick">) {
  return <button type="button" className={cn("kbtn", className)} {...rest} />;
}
