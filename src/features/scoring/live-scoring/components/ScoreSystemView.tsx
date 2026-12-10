"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ConfirmDialog, Tabs } from "@/components/ui";
import { cn } from "@/lib/cn";
import { VENUE_MODE } from "@/lib/venue-mode";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { useToast } from "@/store/toast";
import { clockControls, medical, takedown } from "../clock-controls";
import { useCreatePin, useLiveCore, useVenueSocket } from "../hooks";
import { judgeControls } from "../judge-controls";
import { countsOnApprove, JUDGE_POSITIONS, judgePoints, medicalRemaining, type Corner, type JudgePos, type ScoreState } from "../model";
import { roundControls } from "../round-controls";
import { useTimerCues } from "../sounds";
import { useLive } from "../store";
import { Scoreboard1, Scoreboard2 } from "./Displays";
import { JudgePinQrModal } from "./JudgePinQrModal";
import { EndMatchModal, JudgeScoresModal, ResetAllModal, roundName, ScoreEditModal, useOvertime, WalkoverModal } from "./ScoreSystemModals";
import { useSubClockDialogs } from "./SubClockDialogs";
import { OutboxBadge } from "./VenueDeskStatus";

// Hộp thoại của bàn, kèm trận lúc mở: laptop sang trận khác thì hộp tự ẩn, nút trong hộp gửi đúng trận đó (venue từ
// chối nếu đã đổi trận) chứ không ghi sang trận mới.
type Dialog = { matchId: string } & (
  | { kind: "reset" | "end" | "nextRound" }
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
const SCORE_LABEL: Record<ScoreState, string> = { scoring: "Đang chấm", sent: "Chờ duyệt", skipped: "Bỏ qua", approved: "Đã duyệt" };
// Thời lượng hiệp gõ tay tối đa (giây), giống giới hạn của venue
const ROUND_SECONDS_MAX = 3600;
// Màn chiếu mở từ bảng chốt điểm, thứ tự như RoundEndTab của MMA. Venue: tab mới (màn nào cũng nối laptop sân); backend
// giả: cùng tab để dùng chung trạng thái sàn.
const SCREENS = [
  ["display2", "Trình chiếu 2"],
  ["display1", "Trình chiếu 1"],
  ["display3", "Đồng hồ"],
] as const;
const screenTarget = VENUE_MODE ? "_blank" : undefined;

/**
 * HJ-02 · Bàn điều khiển của trọng tài chính, bố cục như màn score-system của mma: toàn màn hình, 4 ô — điều khiển
 * đồng hồ · xem trước màn chiếu · thông tin trận · giám định / nhật ký / chốt điểm hiệp.
 */
export function ScoreSystemView() {
  useVenueSocket("desk");
  const c = useLiveCore();
  const { l, now } = c;
  const live = useLive();
  const [setTab, setSetTab] = useState<SetTab>("judges");
  const [prevTab, setPrevTab] = useState<PrevTab>("display1");
  const [dialog, setDialogState] = useState<Dialog | null>(null);
  const [maxRounds, setMaxRounds] = useState("2");
  const [labelMode, setLabelMode] = useState("fixed");
  const [fontSize, setFontSize] = useState("100");
  const [showCountry, setShowCountry] = useState(true);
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
  // Nút chép nguyên từ bàn điều khiển mma nhưng chưa có nghiệp vụ bên ViMMA: báo rõ thay vì im lặng
  const todo = (what: string) => toast(`${what}: chưa nối chức năng (giữ chỗ theo bàn điều khiển mma).`, "err");

  if (!c.match)
    return (
      <Shell c={c}>
        <div className="ss-none">
          <p>Chưa có trận nào trên sàn.</p>
          <Link className="ss-btn" href="/headjudge/tournaments">
            Chọn sàn và trận
          </Link>
        </div>
      </Shell>
    );

  const running = l.status === "RUNNING";
  // Trận đã xử W.O từ trước (kết quả đã ghi): popup W.O tự hiện, đóng rồi thì nút Kết thúc trận mở lại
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
  // Đã ghi kết quả (venue) mà chưa sang trận kế (mất nối giữa hai lệnh, hoặc ack ghi kết quả bị mất): bấm lại để thử
  // riêng next_match, không gửi lại kết quả.
  const goNext = async () => {
    if (!l.matchId) return;
    if ((await roundControls.nextMatch(l.matchId)) === null) toast("Sàn đã hết trận.");
  };

  // Y tế một góc: `-` `+` (±1 giây quỹ), ▶/❚❚ chạy hoặc dừng, số giây còn lại (đỏ trái→phải, xanh đối xứng) như MMA
  const medicalSide = (k: Corner) => {
    const on = l.med[k].on;
    const name = k === "red" ? "góc đỏ" : "góc xanh";
    const btns = [
      <button key="sub" type="button" className={cn("ss-btn", `is-${k}`)} disabled={ended} aria-label={`Bớt 1 giây y tế ${name}`} onClick={() => medical.adjust(k, -1)}>
        -
      </button>,
      <button key="add" type="button" className={cn("ss-btn", `is-${k}`)} disabled={ended} aria-label={`Thêm 1 giây y tế ${name}`} onClick={() => medical.adjust(k, 1)}>
        +
      </button>,
      <button key="run" type="button" className={cn("ss-btn is-grow", `is-${k}`, on && "is-on")} disabled={ended} aria-pressed={on} aria-label={`${on ? "Dừng" : "Chạy"} đồng hồ y tế ${name}`} onClick={() => (on ? medical.stop(k) : medical.start(k))}>
        {on ? "⏸" : "▶"}
      </button>,
      <b key="sec" className={cn("ss-med-sec", `is-${k}`)} aria-label={`Y tế ${name} còn ${medRem(k)} giây`}>
        {medRem(k)}
      </b>,
    ];
    return <div className={cn("ss-med-side", `is-${k}`)}>{k === "red" ? btns : [...btns].reverse()}</div>;
  };

  return (
    <Shell c={c}>
      <main className="ss-grid">
        {/* ô 1 · điều khiển đồng hồ */}
        <section className="ss-cell ss-ctrl" aria-label="Điều khiển đồng hồ">
          <div className="ss-r1">
            <button
              type="button"
              className={cn("ss-btn is-big", running && "is-on")}
              disabled={!!l.ended}
              onClick={() => void (running ? clockControls.pause() : clockControls.start())}
            >
              {running ? "❚❚ Tạm dừng" : "▶ Bắt đầu"}
            </button>
            <div className="ss-step">
              <span>Giây:</span>
              <div className="ss-stack">
                <button type="button" className="ss-btn" disabled={running || !!l.ended} onClick={() => clockControls.adjust(1)}>{`+${l.step}s`}</button>
                <button type="button" className="ss-btn" disabled={running || !!l.ended} onClick={() => clockControls.adjust(-1)}>{`−${l.step}s`}</button>
              </div>
              <select className="ss-sel" aria-label="Bước chỉnh giờ" value={String(l.step)} onChange={(e) => live.patch({ step: +e.target.value })}>
                {[5, 10, 30].map((v) => (
                  <option key={v} value={v}>{`±${v}s`}</option>
                ))}
              </select>
            </div>
            {/* Thời lượng hiệp như MMA: chỉ sửa khi đồng hồ chưa chạy (IDLE); gõ xong bấm Enter hoặc rời ô mới áp dụng, Esc
                trả lại số cũ. key đổi khi thời lượng đổi để ô hiện lại giá trị mới */}
            <input
              key={`${l.matchId}:${l.timerRound ?? l.round}:${l.base}`}
              className="ss-dur"
              type="number"
              inputMode="numeric"
              min={1}
              max={ROUND_SECONDS_MAX}
              aria-label="Thời lượng hiệp (giây)"
              title="Thời lượng hiệp (giây); chỉ sửa được khi đồng hồ chưa chạy, gõ xong bấm Enter"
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
              <button type="button" className="ss-btn is-danger" disabled={l.status !== "PAUSED" && l.status !== "IDLE"} onClick={clockControls.reset}>
                Đặt lại
              </button>
              {/* Một trận chỉ một hiệp phụ: tạo rồi thì khóa nút */}
              <button type="button" className={cn("ss-btn", l.otUsed && "is-mark")} disabled={l.otUsed || ot.busy} title={l.otUsed ? "Trận đã có hiệp phụ (OT)" : undefined} onClick={ot.start}>
                {l.otUsed ? "OT ✓" : "OT"}
              </button>
              {/* Break như MMA: khóa khi đồng hồ chính chạy; chưa chạy và chưa hiện thì bắt đầu đếm, rồi mở hộp Break */}
              <button type="button" className={cn("ss-btn", l.brk.on && "is-on")} aria-pressed={l.brk.on} disabled={running || !!l.ended} onClick={subClocks.openBreak}>
                break
              </button>
              <button type="button" className="ss-btn" aria-label="Làm mới kết nối" onClick={() => todo("Làm mới kết nối")}>
                🔄
              </button>
            </div>
          </div>

          {/* J1+…J3+ / J1−…J3−: đỏ bên trái (J3→J1), xanh bên phải (J1→J3) như mma */}
          {([1, -1] as const).map((d) => (
            <div key={d} className="ss-points">
              {[...JUDGE_POSITIONS].reverse().map((j) => (
                <button key={`r${j}`} type="button" className="ss-btn is-red" onClick={() => todo(`Điểm ${j}${d > 0 ? "+" : "−"} góc đỏ`)}>
                  {`${j}${d > 0 ? "+" : "−"}`}
                </button>
              ))}
              <span className="ss-lbl">Points</span>
              {JUDGE_POSITIONS.map((j) => (
                <button key={`b${j}`} type="button" className="ss-btn is-blue" onClick={() => todo(`Điểm ${j}${d > 0 ? "+" : "−"} góc xanh`)}>
                  {`${j}${d > 0 ? "+" : "−"}`}
                </button>
              ))}
            </div>
          ))}

          <div className="ss-r3">
            {/* Takedown 20 giây chạy song song với đồng hồ hiệp; bấm lại là đếm lại từ đầu, khóa khi hiệp đã dừng hẳn */}
            <button type="button" className={cn("ss-btn", l.td.on && "is-on")} disabled={ended || l.status === "STOPPED"} onClick={subClocks.openTakedown}>
              ⏰ 20s Start/Reset
            </button>
            <button type="button" className="ss-btn" disabled={ended} onClick={takedown.reset}>
              💨 Takedown Close
            </button>
          </div>

          <div className="ss-r4">
            <button type="button" className="ss-btn is-red" onClick={() => todo("Xem lại video (VR) góc đỏ")}>
              🎬 VR
            </button>
            <button type="button" className="ss-btn is-blue" onClick={() => todo("Xem lại video (VR) góc xanh")}>
              🎬 VR
            </button>
          </div>

          <div className="ss-med">
            {medicalSide("red")}
            <span className="ss-lbl">Medical Time</span>
            {medicalSide("blue")}
          </div>

          <div className="ss-r5">
            <span className="ss-lbl">Hiệp:</span>
            <b className="ss-round" aria-label={c.roundLabel}>
              {l.ot ? "OT" : (l.timerRound ?? l.round)}
            </b>
            {/* Venue: đồng hồ tự sang hiệp khi hết giờ như MMA, không có nút sang hiệp tay */}
            {!VENUE_MODE && (
              <button type="button" className="ss-btn is-plus" aria-label="Sang hiệp kế" onClick={() => setDialog({ kind: "nextRound" })}>
                ⊕
              </button>
            )}
            <button type="button" className="ss-btn is-red" aria-label="Lùi một hiệp" onClick={() => todo("Lùi một hiệp")}>
              ⊖
            </button>
            <span className="ss-lbl">Số hiệp</span>
            <select className="ss-sel" aria-label="Số hiệp của trận" value={maxRounds} onChange={(e) => setMaxRounds(e.target.value)}>
              {["1", "2", "3", "4", "5"].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="ss-r6">
            <button type="button" className="ss-btn is-danger is-fill" onClick={() => setDialog({ kind: "reset" })}>
              Đặt lại toàn trận
            </button>
            {/* Như END MATCH của MMA: dừng đồng hồ rồi mở form kết quả; trận W.O thì mở lại popup W.O (kết quả đã ghi). Venue:
                đã có kết quả mà sàn chưa sang trận kế thì nút thành "Sang trận kế" để thử lại. */}
            <button
              type="button"
              className="ss-btn is-danger is-fill"
              disabled={ended && !walkover && !VENUE_MODE}
              onClick={() => {
                if (ended && !walkover) return void goNext();
                if (running) clockControls.pause();
                if (walkover) setWoClosed(null);
                else setDialog({ kind: "end" });
              }}
            >
              {!ended ? "Kết thúc trận" : VENUE_MODE && !walkover ? "Sang trận kế" : "Đã có kết quả"}
            </button>
            <button type="button" className="ss-btn" aria-label="Toàn màn hình" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}>
              ⛶
            </button>
            <button type="button" className="ss-btn" aria-label="Màn hình phụ" onClick={() => todo("Chọn màn hình phụ")}>
              🖥️
            </button>
            {/* Y tế cả hai góc: mỗi lần bấm đếm lại quỹ riêng, số là giây còn lại */}
            <button
              type="button"
              className={cn("ss-btn", l.med.both.on && "is-on")}
              disabled={ended}
              aria-label="Chạy hoặc dừng y tế cả hai góc"
              onClick={() => (l.med.both.on ? medical.stop("both") : medical.start("both"))}
            >
              {`${l.med.both.on ? "⏸" : "▶"} 🏥 ${medRem("both")}s`}
            </button>
          </div>
          <div className="ss-r7">
            <button type="button" className="ss-btn is-danger" onClick={() => todo("Khôi phục trận đã kết thúc")}>
              Khôi phục trận
            </button>
          </div>
          <div className="ss-ref">
            <span>
              TT đài: <b className="is-none">Chưa có</b>
            </span>
            <button type="button" className="ss-btn" onClick={() => todo("Đổi trọng tài đài")}>
              Đổi TT đài
            </button>
          </div>
        </section>

        {/* ô 2 · xem trước màn chiếu */}
        <section className="ss-cell ss-prev" aria-label="Xem trước màn chiếu">
          <div className="ss-tabs">
            <Tabs<PrevTab>
              value={prevTab}
              onChange={setPrevTab}
              items={[
                { value: "display1", label: "Trình chiếu 1" },
                { value: "display2", label: "Trình chiếu 2" },
                { value: "display3", label: "Đồng hồ" },
              ]}
            />
            <Link className="ss-btn is-sm" href={`/headjudge/${prevTab}`}>
              Mở toàn màn hình
            </Link>
          </div>
          <div className="ss-board">
            {prevTab === "display3" ? (
              <div className="ss-board-clock">
                <b className={cn(c.low && "is-low")}>{c.clock}</b>
                <span>{c.roundLabel}</span>
              </div>
            ) : (
              <div className="sb-stage ss-stage">{prevTab === "display1" ? <Scoreboard1 c={c} /> : <Scoreboard2 c={c} />}</div>
            )}
          </div>
        </section>

        {/* ô 3 · thông tin trận */}
        <section className="ss-cell" aria-label="Thông tin trận">
          <fieldset className="ss-cfg">
            <legend>Nhãn Đỏ – Xanh</legend>
            <div className="ss-names">
              {(["red", "blue"] as const).map((k) => (
                <div key={k} className={`is-${k}`}>
                  <span>{k === "red" ? "Góc đỏ" : "Góc xanh"}</span>
                  <b>{c[k].name}</b>
                  <small>{c[k].unit || "—"}</small>
                </div>
              ))}
            </div>
            <label className="ss-line">
              <span>Nội dung</span>
              <input className="ss-inp is-wide" readOnly value={c.category} />
            </label>
            <div className="ss-line">
              <select className="ss-sel" aria-label="Kiểu nhãn" value={labelMode} onChange={(e) => setLabelMode(e.target.value)}>
                <option value="fixed">Chữ cố định</option>
                <option value="dynamic">Chữ động</option>
              </select>
              <span>Cỡ chữ:</span>
              <select className="ss-sel" aria-label="Cỡ chữ nhãn" value={fontSize} onChange={(e) => setFontSize(e.target.value)}>
                {["90", "100", "120"].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
              <button type="button" className="ss-btn is-sm" onClick={() => todo("Áp nhãn lên màn chiếu")}>
                Áp dụng
              </button>
              <button type="button" className="ss-btn is-sm" onClick={() => todo("Xóa nhãn trên màn chiếu")}>
                Xóa
              </button>
            </div>
            <label className="ss-line">
              <span>Đơn vị ĐỎ:</span>
              <input className="ss-inp" readOnly value={c.red.unit || "-"} />
            </label>
            <label className="ss-line">
              <span>Đơn vị XANH:</span>
              <input className="ss-inp" readOnly value={c.blue.unit || "-"} />
            </label>
            <p className="ss-note">{`Trạng thái: ${c.statusLabel} | ${c.roundLabel} | ${c.clock} · Phiếu đã duyệt: Đỏ ${c.votes.red} · Xanh ${c.votes.blue} · Hòa ${c.votes.draw}`}</p>
            <label className="ss-country">
              <input type="checkbox" checked={showCountry} onChange={(e) => setShowCountry(e.target.checked)} />
              Hiện mã đơn vị
            </label>
          </fieldset>
        </section>

        {/* ô 4 · giám định / nhật ký / chốt điểm hiệp */}
        <section className="ss-cell ss-set" aria-label="Giám định, nhật ký và chốt điểm hiệp">
          <div className="ss-tabs">
            <Tabs<SetTab>
              value={setTab}
              onChange={setSetTab}
              items={[
                { value: "judges", label: "Giám định", count: l.pending.length || undefined },
                { value: "logs", label: "Nhật ký", count: l.logs.length },
                { value: "round", label: "Chốt điểm hiệp", count: pendingTotal || undefined },
              ]}
            />
            {/* Giám sát mở tab mới để bàn vẫn ở lại; đặt cạnh hàng tab nên tab nào cũng thấy */}
            <Link className="ss-btn is-sm" href="/headjudge/headJudge" target="_blank" rel="noreferrer">
              Giám sát ↗
            </Link>
          </div>

          {setTab === "judges" && (
            <div className="ss-boxes">
              <div className="ss-box">
                <div className="ss-box-h">
                  <span>Chờ duyệt</span>
                  <i className="is-amber">{l.pending.length}</i>
                </div>
                {VENUE_MODE && (
                  <div className="ss-judge">
                    <button type="button" className="ss-btn is-sm is-ok" disabled={createPin.isPending} onClick={newPin}>
                      Tạo PIN
                    </button>
                    <div className="ss-judge-t">
                      <span className="mono">{createPin.data ? `PIN ${createPin.data.pin}` : "Chưa có PIN"}</span>
                      <small>Mở popup QR cho giám định quét; dùng một lần, hết hạn sau 5 phút</small>
                    </div>
                  </div>
                )}
                {l.pending.length === 0 ? (
                  <p className="ss-empty">Không có yêu cầu chờ duyệt</p>
                ) : (
                  l.pending.map((p) => (
                    <div key={p.token ?? p.pos} className="ss-judge">
                      <b className="ss-av">{p.pos}</b>
                      <div className="ss-judge-t">
                        <span>{p.name}</span>
                        <small>{`Ghế mới ${p.pos} · ${p.at}`}</small>
                      </div>
                      <button type="button" className="ss-btn is-sm is-ok" onClick={() => judgeControls.approvePair(p)}>
                        Duyệt
                      </button>
                      <button type="button" className="ss-btn is-sm is-danger" onClick={() => judgeControls.rejectPair(p)}>
                        Từ chối
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="ss-box">
                <div className="ss-box-h">
                  <span>Giám định đang chấm</span>
                  <i className="is-green">{`${seated.length} / ${JUDGE_POSITIONS.length}`}</i>
                </div>
                {seated.length === 0 ? (
                  <p className="ss-empty">Chưa có giám định nào vào bàn</p>
                ) : (
                  seated.map((j) => (
                    <div key={j.pos} className="ss-judge">
                      <b className="ss-av">{j.pos}</b>
                      <div className="ss-judge-t">
                        <span>{j.name}</span>
                        <small className={j.online ? "is-on" : undefined}>{j.online ? "Trực tuyến" : "Ngoại tuyến"}</small>
                      </div>
                      <button type="button" className="ss-btn is-sm is-danger" onClick={() => setDialog({ kind: "remove", pos: j.pos })}>
                        Gỡ
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {setTab === "logs" &&
            (l.logs.length === 0 ? (
              <p className="ss-empty">Thao tác của trọng tài chính và giám định trong trận sẽ hiện ở đây.</p>
            ) : (
              <div className="ss-scroll">
                <table className="ss-tbl">
                  <thead>
                    <tr>
                      <th scope="col">Thời gian</th>
                      <th scope="col">Người thực hiện</th>
                      <th scope="col">Vị trí</th>
                      <th scope="col">Nội dung</th>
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
                </table>
              </div>
            ))}

          {setTab === "round" && (
            <>
              <div className="ss-rnav">
                <nav className="ss-links" aria-label="Mở màn chiếu">
                  {SCREENS.map(([key, label]) => (
                    <Link key={key} className="ss-btn is-sm" href={`/headjudge/${key}`} target={screenTarget}>
                      {label}
                    </Link>
                  ))}
                </nav>
                <div className="ss-links">
                  <button type="button" className="ss-btn is-sm" disabled={!sel} onClick={() => sel && setDialog({ kind: "scores", round: sel })}>
                    Điểm giám định
                  </button>
                  <Link className="ss-btn is-sm" href="/headjudge/observer" target={screenTarget}>
                    Quan sát điểm
                  </Link>
                  <Link className="ss-btn is-sm" href="/headjudge/tablet" target={screenTarget}>
                    Tablet đồng hồ
                  </Link>
                </div>
              </div>
              <div className="ss-scroll">
                <table className="ss-tbl ss-rounds">
                  <thead>
                    <tr>
                      <th scope="col">Hiệp</th>
                      {JUDGE_POSITIONS.map((j) => (
                        <th key={j} scope="col">
                          {j}
                        </th>
                      ))}
                      <th scope="col">Trạng thái</th>
                      <th scope="col">Màn chiếu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.length === 0 && (
                      <tr>
                        <td colSpan={JUDGE_POSITIONS.length + 3} className="ss-empty">
                          Chưa có giám định nào nộp điểm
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
                        <tr key={rn} className={cn(rn === sel && "is-sel")}>
                          <th scope="row">
                            <button type="button" className="ss-rlabel" aria-pressed={rn === sel} onClick={pick}>
                              {name}
                            </button>
                          </th>
                          {JUDGE_POSITIONS.map((j) => {
                            const x = R[j];
                            // Ô ghi xanh:đỏ như MMA; phiếu được tính khi duyệt (đã gửi, đang sửa lại sau khi nộp) hoặc đã duyệt mới
                            // có điểm, ghế đang chấm lần đầu hoặc bị bỏ qua là "-"
                            const shown = x && (countsOnApprove(x) || x.state === "approved") ? judgePoints(x) : null;
                            const editable = x?.state === "approved";
                            return (
                              <td key={j}>
                                <button
                                  type="button"
                                  className={cn("ss-score", `is-${x?.state ?? "scoring"}`)}
                                  title={x ? SCORE_LABEL[x.state] : undefined}
                                  aria-label={`${j} ${name}: ${x ? SCORE_LABEL[x.state] : "Chưa gửi"}${shown ? `, xanh ${shown.blue} – đỏ ${shown.red}` : ""}${editable ? ", bấm để sửa" : ""}`}
                                  onClick={editable ? () => setDialog({ kind: "edit", round: rn, pos: j }) : pick}
                                >
                                  {shown ? `${shown.blue}:${shown.red}` : "-"}
                                  {editable && <i aria-hidden="true">✎</i>}
                                </button>
                              </td>
                            );
                          })}
                          <td>{done ? <span className="ss-done">✓ Xong</span> : sent > 0 && <span className="ss-wait">{`${sent} chờ duyệt`}</span>}</td>
                          <td>
                            <input
                              type="checkbox"
                              className="ss-chk"
                              aria-label={`Hiện ${name} lên màn chiếu`}
                              checked={!!R.display}
                              disabled={VENUE_MODE && !done}
                              onChange={() => {
                                pick();
                                if (l.matchId) roundControls.confirmRound(l.matchId, rn, !R.display);
                              }}
                            />
                          </td>
                        </tr>
                      );
                    })}
                    {rows.length >= 2 && (
                      <tr className="is-total">
                        <th scope="row">Tổng</th>
                        {JUDGE_POSITIONS.map((j) => (
                          <td key={j}>{c.perJudge[j] ? `${c.perJudge[j]!.blue}:${c.perJudge[j]!.red}` : "-"}</td>
                        ))}
                        <td colSpan={2} />
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="ss-note">
                {`Giám định gửi phiếu thì bảng Điểm giám định tự mở; bấm “Duyệt hiệp” trong đó để duyệt cả hiệp như MMA (ghế chưa gửi bị bỏ qua). Ô điểm ghi xanh:đỏ, bấm ô có ✎ để sửa điểm đã duyệt.${VENUE_MODE ? " Hiệp duyệt xong mới bật hiện lên màn chiếu được." : ""}`}
              </p>
            </>
          )}
        </section>
      </main>

      {open?.kind === "reset" && <ResetAllModal matchId={open.matchId} onClose={close} />}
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
          eyebrow={`Giám định ${open.pos}`}
          title="Gỡ giám định khỏi trận?"
          confirmLabel="Gỡ giám định"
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
    </Shell>
  );
}

// Khung toàn màn hình của bàn điều khiển: thanh trên cùng (biểu trưng, tiêu đề, trận, lối sang Giám sát / chọn sàn)
function Shell({ c, children }: { c: ReturnType<typeof useLiveCore>; children: ReactNode }) {
  const where = [c.slot, c.bout && `Trận ${c.bout}`, c.match && c.category].filter(Boolean).join(" · ");
  return (
    <div className="fs">
      <div className="ss">
        <header className="ss-top">
          <span className="brand-chip">
            {/* eslint-disable-next-line @next/next/no-img-element -- biểu trưng tĩnh của bộ nhận diện */}
            <img {...DAI_HOI_IMG.emblem} alt="" />
          </span>
          <h1>
            Bàn điều khiển
            <small>Trọng tài chính</small>
          </h1>
          {where && <p className="ss-where">{where}</p>}
          <nav className="ss-nav" aria-label="Màn trọng tài chính">
            {/* Bàn chấm toàn màn hình không có Topbar: hiện số lệnh chờ lên cloud và nút Gửi lại ngay trên thanh này */}
            {VENUE_MODE && <OutboxBadge buttonClass="ss-btn is-sm" />}
            <Link className="ss-btn is-sm" href="/headjudge/headJudge" target="_blank" rel="noreferrer">
              Giám sát
            </Link>
            <Link className="ss-btn is-sm" href="/headjudge/tournaments">
              Chọn sàn
            </Link>
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}
