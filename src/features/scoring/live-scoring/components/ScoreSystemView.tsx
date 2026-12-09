"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Alert, ConfirmDialog, Tabs } from "@/components/ui";
import { cn } from "@/lib/cn";
import { VENUE_MODE } from "@/lib/venue-mode";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { useToast } from "@/store/toast";
import { clockControls } from "../clock-controls";
import { useCreatePin, useLiveCore, useVenueSocket } from "../hooks";
import { judgeControls, JUDGE_SEATS } from "../judge-controls";
import { JUDGE_POSITIONS, judgePoints, medicalUsed, mmss, scoringKey, subRemaining, type Corner, type JudgePos, type ScoreState } from "../model";
import { roundControls } from "../round-controls";
import { useLive } from "../store";
import { EndMatchModal, JudgeScoresModal, OvertimeModal, ResetAllModal, ScoreEditModal } from "./ScoreSystemModals";

type Dialog =
  | { kind: "ot" | "reset" | "end" | "resetRound" | "nextRound" }
  | { kind: "judge" | "edit"; round: string; pos: JudgePos }
  | { kind: "remove"; pos: JudgePos };
type SetTab = "judges" | "logs" | "round";
type PrevTab = "display1" | "display2" | "display3";

// Nhãn trạng thái phiếu của một giám định trong bảng chốt điểm hiệp
const SCORE_LABEL: Record<ScoreState, string> = { scoring: "Đang chấm", sent: "Chờ duyệt", skipped: "Bỏ qua", approved: "Đã duyệt" };
// Thời gian y tế tối đa của mỗi góc trong một trận (giây); ô y tế đếm ngược từ đây như mma
const MEDICAL_MAX = 180;
// Thời lượng hiệp gõ tay tối đa (giây), giống giới hạn của venue
const ROUND_SECONDS_MAX = 3600;
// Màn phụ mở từ bàn điều khiển (cùng tab, để màn phụ dùng chung trạng thái sàn)
const DISPLAYS = [
  ["display1", "Trình chiếu 1"],
  ["display2", "Trình chiếu 2"],
  ["display3", "Đồng hồ"],
  ["tablet", "Tablet đồng hồ"],
  ["observer", "Quan sát điểm"],
] as const;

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
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [maxRounds, setMaxRounds] = useState("2");
  const [labelMode, setLabelMode] = useState("fixed");
  const [fontSize, setFontSize] = useState("100");
  const [showCountry, setShowCountry] = useState(true);
  const toast = useToast();
  const createPin = useCreatePin();
  const close = () => setDialog(null);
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
  const rounds = Object.keys(l.rounds);
  const medRem = (k: Corner) => Math.max(0, Math.ceil(MEDICAL_MAX - medicalUsed(l.med[k], now)));
  const tdLeft = mmss(subRemaining(l.td, now));
  const brkLeft = mmss(subRemaining(l.brk, now));
  const pendingTotal = rounds.reduce((n, rn) => n + JUDGE_POSITIONS.filter((j) => l.rounds[rn][j]?.state === "sent").length, 0);
  const seated = l.judges.filter((j) => j.name);

  // Takedown 20 giây: bấm khi đang chạy thì đếm lại từ đầu (như nút "20s Start/Reset" của mma)
  const takedownStart = () => {
    if (l.td.on) live.toggleTakedown();
    live.toggleTakedown();
  };

  const medical = (k: Corner) => {
    const on = l.med[k].on;
    const name = k === "red" ? "góc đỏ" : "góc xanh";
    const btns = [
      <button key="sub" type="button" className={cn("ss-btn", `is-${k}`)} aria-label={`Bớt 1 giây y tế ${name}`} onClick={() => live.adjustMedical(k, -1)}>
        −
      </button>,
      <button key="add" type="button" className={cn("ss-btn", `is-${k}`)} aria-label={`Thêm 1 giây y tế ${name}`} onClick={() => live.adjustMedical(k, 1)}>
        +
      </button>,
      <button key="run" type="button" className={cn("ss-btn is-grow", `is-${k}`, on && "is-on")} aria-pressed={on} aria-label={`${on ? "Dừng" : "Chạy"} đồng hồ y tế ${name}`} onClick={() => live.toggleMedical(k)}>
        {on ? "❚❚" : "▶"}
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
          {c.match.resultType === "WALKOVER" && <Alert tone="warn">Trận đã có kết quả thắng do đối thủ vắng (WO): có thể đóng màn trình diễn và chuyển trận mà không ghi đè kết quả chính thức.</Alert>}

          <div className="ss-r1">
            <button type="button" className={cn("ss-btn is-big", running && "is-on")} onClick={running ? clockControls.pause : clockControls.start}>
              {running ? "❚❚ Tạm dừng" : "▶ Bắt đầu"}
            </button>
            <div className="ss-step">
              <span>Giây:</span>
              <div className="ss-stack">
                <button type="button" className="ss-btn" onClick={() => clockControls.adjust(1)}>{`+${l.step}s`}</button>
                <button type="button" className="ss-btn" onClick={() => clockControls.adjust(-1)}>{`−${l.step}s`}</button>
              </div>
              <select className="ss-sel" aria-label="Bước chỉnh giờ" value={String(l.step)} onChange={(e) => live.patch({ step: +e.target.value })}>
                {[5, 10, 30].map((v) => (
                  <option key={v} value={v}>{`±${v}s`}</option>
                ))}
              </select>
            </div>
            {/* Gõ xong bấm Enter hoặc rời ô mới áp dụng (venue: một lệnh, không gửi theo từng phím); key đổi khi đồng hồ
                đổi để ô hiện lại giá trị mới */}
            <input
              key={`${l.matchId}:${l.timerRound ?? l.round}:${l.status}:${Math.round(l.rem)}`}
              className="ss-dur"
              type="number"
              inputMode="numeric"
              min={1}
              max={ROUND_SECONDS_MAX}
              aria-label="Thời lượng hiệp (giây)"
              title="Thời lượng hiệp (giây); chỉ sửa được khi đồng hồ đứng, gõ xong bấm Enter"
              defaultValue={String(Math.round(l.rem))}
              disabled={running}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              onBlur={(e) => {
                const v = Math.min(ROUND_SECONDS_MAX, Math.max(1, Math.floor(+e.currentTarget.value) || 1));
                if (v !== Math.round(l.rem)) clockControls.setDuration(v);
              }}
            />
            <div className="ss-r1-acts">
              <button type="button" className="ss-btn is-danger" disabled={running} onClick={() => setDialog({ kind: "resetRound" })}>
                Đặt lại
              </button>
              <button type="button" className={cn("ss-btn", l.otUsed && "is-mark")} onClick={() => setDialog({ kind: "ot" })}>
                {l.otUsed ? "OT ✓" : "OT"}
              </button>
              <button type="button" className={cn("ss-btn", l.brk.on && "is-on")} aria-pressed={l.brk.on} disabled={running && !l.brk.on} onClick={live.toggleBreak}>
                {l.brk.on ? `Nghỉ ${brkLeft}` : "Nghỉ"}
              </button>
              <button type="button" className="ss-btn" aria-label="Làm mới kết nối" onClick={() => todo("Làm mới kết nối")}>
                🔄
              </button>
            </div>
          </div>

          {/* J1+…J5+ / J1−…J5−: đỏ bên trái (J5→J1), xanh bên phải (J1→J5) như mma */}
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
            <button type="button" className={cn("ss-btn", l.td.on && "is-on")} onClick={takedownStart}>
              {l.td.on ? `Takedown ${tdLeft} · Đặt lại` : "⏱ 20 giây · Bắt đầu"}
            </button>
            <button type="button" className="ss-btn" disabled={!l.td.on} onClick={live.pauseTakedown}>
              {l.td.t0 ? "Dừng takedown" : "Tiếp takedown"}
            </button>
            <button type="button" className="ss-btn" disabled={!l.td.on} onClick={live.toggleTakedown}>
              Đóng takedown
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
            {medical("red")}
            <span className="ss-lbl">Thời gian y tế</span>
            {medical("blue")}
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
            <button type="button" className="ss-btn is-danger is-fill" disabled={!!l.ended} onClick={() => setDialog({ kind: "end" })}>
              {l.ended ? "Đã có kết quả" : "Kết thúc trận"}
            </button>
            <button type="button" className="ss-btn" aria-label="Toàn màn hình" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}>
              ⛶
            </button>
            <button type="button" className="ss-btn" aria-label="Màn hình phụ" onClick={() => todo("Chọn màn hình phụ")}>
              🖥️
            </button>
            <button
              type="button"
              className={cn("ss-btn", l.med.red.on && l.med.blue.on && "is-on")}
              aria-label="Chạy hoặc dừng y tế cả hai góc"
              onClick={() => {
                const both = l.med.red.on && l.med.blue.on;
                (["red", "blue"] as const).forEach((k) => {
                  if (l.med[k].on === both) live.toggleMedical(k);
                });
              }}
            >
              {`${l.med.red.on && l.med.blue.on ? "❚❚" : "▶"} 🏥 ${Math.min(medRem("red"), medRem("blue"))}s`}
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
              <div className="ss-board-vs">
                <div className="is-red">
                  <span>Đỏ</span>
                  <b>{c.red.name}</b>
                  <i>{prevTab === "display1" ? c.votes.red : c.totals.red}</i>
                  <small>{prevTab === "display1" ? "phiếu" : "tổng điểm"}</small>
                </div>
                <div className="ss-board-mid">
                  <b className={cn(c.low && "is-low")}>{c.clock}</b>
                  <span>{`${c.roundLabel} · ${c.statusLabel}`}</span>
                  <table>
                    <caption className="sr-only">Điểm từng giám định đã duyệt</caption>
                    <tbody>
                      {JUDGE_POSITIONS.map((j) => (
                        <tr key={j}>
                          <td className="is-red">{c.perJudge[j]?.red ?? "–"}</td>
                          <th scope="row">{j}</th>
                          <td className="is-blue">{c.perJudge[j]?.blue ?? "–"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="is-blue">
                  <span>Xanh</span>
                  <b>{c.blue.name}</b>
                  <i>{prevTab === "display1" ? c.votes.blue : c.totals.blue}</i>
                  <small>{prevTab === "display1" ? "phiếu" : "tổng điểm"}</small>
                </div>
              </div>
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
                    <button type="button" className="ss-btn is-sm is-ok" disabled={createPin.isPending} onClick={() => createPin.mutate()}>
                      Tạo PIN
                    </button>
                    <div className="ss-judge-t">
                      <span className="mono">{createPin.data ? `PIN ${createPin.data.pin}` : "Chưa có PIN"}</span>
                      <small>Đọc cho giám định nhập ở /judge/login; dùng một lần, hết hạn sau 5 phút</small>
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
                  <i className="is-green">{`${seated.length} / ${JUDGE_SEATS.length}`}</i>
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
              <nav className="ss-links" aria-label="Mở màn phụ">
                {DISPLAYS.map(([key, label]) => (
                  <Link key={key} className="ss-btn is-sm" href={`/headjudge/${key}`}>
                    {label}
                  </Link>
                ))}
              </nav>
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
                    {rounds.map((rn) => {
                      const R = l.rounds[rn];
                      const name = rn === "OT" ? "OT" : `R${rn}`;
                      const sent = JUDGE_POSITIONS.filter((j) => R[j]?.state === "sent").length;
                      const done = JUDGE_POSITIONS.some((j) => R[j]) && JUDGE_POSITIONS.every((j) => !R[j] || R[j]!.state === "approved" || R[j]!.state === "skipped");
                      return (
                        <tr key={rn}>
                          <th scope="row">{name}</th>
                          {JUDGE_POSITIONS.map((j) => {
                            const x = R[j];
                            if (!x)
                              return (
                                <td key={j} className="c-muted">
                                  –
                                </td>
                              );
                            const w = judgePoints(x);
                            return (
                              <td key={j}>
                                <button
                                  type="button"
                                  className={cn("ss-score", `is-${x.state}`)}
                                  title={SCORE_LABEL[x.state]}
                                  aria-label={`${j} ${name}: ${SCORE_LABEL[x.state]}${x.state === "scoring" ? "" : `, đỏ ${w.red} – xanh ${w.blue}`}`}
                                  onClick={() => setDialog({ kind: x.state === "approved" ? "edit" : "judge", round: rn, pos: j })}
                                >
                                  {x.state === "scoring" ? "…" : `${w.red}-${w.blue}`}
                                  {x.state === "approved" && <i aria-hidden="true">✎</i>}
                                </button>
                              </td>
                            );
                          })}
                          <td>
                            {done ? (
                              <span className="ss-done">✓ Xong</span>
                            ) : (
                              <>
                                {sent > 0 && <span className="ss-wait">{`${sent} chờ duyệt`}</span>}
                                {(VENUE_MODE ? rn === scoringKey(l) : sent > 0) && (
                                  <button type="button" className="ss-btn is-sm is-ok" onClick={() => roundControls.approveRound(rn)}>
                                    Duyệt hiệp
                                  </button>
                                )}
                              </>
                            )}
                          </td>
                          <td>
                            <input
                              type="checkbox"
                              className="ss-chk"
                              aria-label={`Hiện ${name} lên màn chiếu`}
                              checked={!!R.display}
                              disabled={VENUE_MODE && !done}
                              onChange={() => roundControls.confirmRound(rn, !R.display)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                    {rounds.length >= 2 && (
                      <tr className="is-total">
                        <th scope="row">Tổng</th>
                        {JUDGE_POSITIONS.map((j) => (
                          <td key={j}>{c.perJudge[j] ? `${c.perJudge[j]!.red}-${c.perJudge[j]!.blue}` : "–"}</td>
                        ))}
                        <td colSpan={2}>{`Đỏ ${c.totals.red} · Xanh ${c.totals.blue}`}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="ss-note">
                {VENUE_MODE
                  ? "Bấm “Duyệt hiệp” để duyệt cả hiệp như MMA: ghế đã gửi phiếu được duyệt, ghế chưa gửi bị bỏ qua. Bấm ô điểm đã duyệt để sửa; hiệp duyệt xong mới bật hiện lên màn chiếu được."
                  : "Bấm ô điểm để duyệt hoặc sửa phiếu từng giám định. Duyệt điểm và bật hiện lên màn chiếu là hai thao tác riêng; hiệp chưa duyệt chưa tính vào tổng."}
              </p>
            </>
          )}
        </section>
      </main>

      {dialog?.kind === "ot" && <OvertimeModal onClose={close} />}
      {dialog?.kind === "reset" && <ResetAllModal onClose={close} />}
      {dialog?.kind === "end" && <EndMatchModal onClose={close} />}
      {dialog?.kind === "judge" && <JudgeScoresModal round={dialog.round} pos={dialog.pos} onClose={close} />}
      {dialog?.kind === "edit" && <ScoreEditModal round={dialog.round} pos={dialog.pos} onClose={close} />}
      {dialog?.kind === "remove" && (
        <ConfirmDialog
          danger
          eyebrow={`Giám định ${dialog.pos}`}
          title="Gỡ giám định khỏi trận?"
          confirmLabel="Gỡ giám định"
          body={["Máy của giám định bị ngắt khỏi ghế ngay. Phiếu đã duyệt được giữ nguyên; người vào thay phải ghép PIN lại."]}
          onClose={close}
          onConfirm={() => {
            judgeControls.removeJudge(dialog.pos);
            close();
          }}
        />
      )}
      {dialog?.kind === "resetRound" && (
        <ConfirmDialog
          danger
          eyebrow="Thao tác không hoàn tác"
          title="Đặt lại đồng hồ hiệp?"
          confirmLabel="Đặt lại đồng hồ"
          body={["Đồng hồ hiệp về thời lượng ban đầu và dừng lại. Điểm giám định và nhật ký được giữ nguyên."]}
          onClose={close}
          onConfirm={() => {
            clockControls.reset();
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
            <Link className="ss-btn is-sm" href="/headjudge/headJudge">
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
