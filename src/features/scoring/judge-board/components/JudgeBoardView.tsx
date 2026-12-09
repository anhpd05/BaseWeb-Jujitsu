"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui";
import {
  CRITERIA,
  getJudgeSession,
  judgeControls,
  technical,
  useLive,
  useLiveCore,
  useVenueSocket,
  useVenueStatus,
  winningPoints,
  type Corner,
} from "@/features/scoring/live-scoring";
import { VENUE_MODE } from "@/lib/venue-mode";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";

type Counter = (typeof CRITERIA)[number][1];

// Thuật ngữ gốc in nhỏ dưới nhãn tiếng Việt, như nhãn tiếng Anh của bảng chấm mma
const TERM: Record<Counter, string> = { oob: "Out of boundary", minus: "−1 point", warn: "Warning", plus2: "+2 points", td: "Takedown +1", str: "Striking +1" };
// Trần mỗi tiêu chí theo bảng chấm mma: ra biên và cảnh cáo tối đa 3, trừ điểm tối đa 2; còn lại không giới hạn
const MAX: Partial<Record<Counter, number>> = { oob: 3, minus: 2, warn: 3 };
// Kẻ vạch ngăn trước Ném ngã: trên là lỗi/điểm phạt, dưới là điểm kỹ thuật (như mma)
const SPLIT_BEFORE: Counter = "td";

const CORNER_LABEL = { red: "Góc Đỏ", blue: "Góc Xanh" } as const;
const CONN = { online: "Đã kết nối", reconnecting: "Đang kết nối lại…", offline: "Mất kết nối" } as const;
const FINISHES = ["KO", "TKO", "SUB"] as const;
// Danh sách trọng tài của giải để giám định tự chọn tên (như JudgeNamePicker của mma); bản thật lấy từ phân công
const ROSTER = [
  { name: "Trần Văn Khải", unit: "Liên đoàn Jujitsu TP.HCM" },
  { name: "Lê Minh Châu", unit: "Liên đoàn Jujitsu Hà Nội" },
  { name: "Nguyễn Thị Thu", unit: "Sở VHTT Đà Nẵng" },
  { name: "Phạm Quốc Hưng", unit: "Liên đoàn Jujitsu Cần Thơ" },
  { name: "Võ Thanh Tâm", unit: "Sở VHTT Bình Dương" },
] as const;

/**
 * Bảng chấm trên tablet của một giám định, bố cục như bảng chấm TTTTC bên mma: XANH bên trái, ĐỎ bên phải; mỗi hàng
 * là [+ −] số xanh · tiêu chí · số đỏ [− +]; dưới cùng là điểm kỹ thuật, điểm thắng, kết thúc sớm và nút Gửi.
 */
export function JudgeBoardView() {
  const router = useRouter();
  useVenueSocket("judge");
  const link = useVenueStatus((s) => s.link);
  const c = useLiveCore();
  const live = useLive();
  // Chế độ venue: chưa ghép ghế, bàn gỡ ghế hoặc phiên hết hạn → về màn nhập PIN.
  useEffect(() => {
    if (!VENUE_MODE || (getJudgeSession() && link !== "denied")) return;
    useLive.setState({ pair: "idle" });
    router.replace("/judge/login");
  }, [link, router]);
  const [asking, setAsking] = useState(false);
  const [pick, setPick] = useState("");
  const J = live.judge;
  // Cùng khóa hiệp với sendScores/reopen (hiệp đang chấm; hiệp phụ là "OT")
  const mine = c.l.rounds[c.scoringKey]?.[J.pos];
  const seat = c.l.judges.find((j) => j.pos === J.pos);
  const ro = J.state === "submitted" || J.state === "sending";
  const w = winningPoints(J.red, J.blue);

  // Đã gửi mà phiếu không còn ở trạng thái chờ duyệt (đã duyệt, bỏ qua hoặc đã sang hiệp mới) thì Làm mới để chấm hiệp
  // kế. Venue tự đưa máy sang hiệp kế khi bàn duyệt; còn ở đây là hiệp cuối đã chốt, không còn gì để chấm.
  const moved = J.state === "submitted" && mine?.state !== "sent";
  const banner =
    J.state === "sending"
      ? { text: "Đang gửi điểm…", cls: "is-wait" }
      : J.state === "error"
        ? { text: `Chưa gửi được · ${CONN[J.conn]} · Bấm Gửi lại`, cls: "is-bad" }
        : moved
          ? { text: VENUE_MODE ? "Hiệp đã chốt · Chờ trọng tài chính" : "Hiệp đã chốt · Bấm Làm mới để chấm hiệp kế", cls: "is-bad" }
          : J.state === "submitted"
            ? { text: "Đã gửi điểm · Chờ trọng tài chính duyệt", cls: "is-ok" }
            : { text: "Sẵn sàng chấm", cls: "" };
  const resetLabel = moved ? (VENUE_MODE ? "Hiệp đã chốt" : "Làm mới · Chấm hiệp kế") : J.state === "submitted" ? "Mở lại phiếu để sửa" : "Làm mới";
  const onReset = () => (moved ? !VENUE_MODE && live.newRound() : judgeControls.reopen());

  const fighter = (k: Corner) => (
    <div className={cn("jb-pill", k === "red" ? "is-red" : "is-blue")}>
      {c[k].name}
      {c[k].unit && <small>{`, ${c[k].unit}`}</small>}
    </div>
  );

  const step = (k: Corner, key: Counter, d: 1 | -1, label: string) => {
    const v = J[k][key];
    const cap = MAX[key];
    const off = ro || (d < 0 ? v <= 0 : cap !== undefined && v >= cap);
    return (
      <button
        type="button"
        className={cn(d > 0 ? "jb-add" : "jb-sub", k === "red" ? "is-red" : "is-blue")}
        disabled={off}
        aria-label={`${d > 0 ? "Tăng" : "Giảm"} ${label}, ${CORNER_LABEL[k]}`}
        onClick={() => judgeControls.bump(k, key, d)}
      >
        {d > 0 ? "+" : "−"}
      </button>
    );
  };

  const finish = (k: Corner) => (
    <div className={cn("jb-fin", k === "red" ? "is-red" : "is-blue")} role="group" aria-label={`Kết thúc sớm, ${CORNER_LABEL[k]}`}>
      {FINISHES.map((f) => (
        <button key={f} type="button" className={cn(J[k].fin === f && "is-on")} aria-pressed={J[k].fin === f} disabled={ro} onClick={() => judgeControls.setFinish(k, f)}>
          {f}
        </button>
      ))}
    </div>
  );

  const line = (k: Corner) => {
    const fin = J[k].fin;
    return `${CORNER_LABEL[k]} — ${c[k].name}: ${technical(J[k])} điểm kỹ thuật, ${w[k]} điểm thắng${fin ? `, kết thúc bằng ${fin}` : ""}.`;
  };

  return (
    <div className="fs">
      <div className="jb">
        <header className="jb-head">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh của bộ nhận diện */}
          <img className="jb-icon" {...DAI_HOI_IMG.jujitsu} />
          <h1>
            {`ViMMA Scoring · Giám định ${J.pos}`}
            {seat?.name ? ` · ${seat.name}` : ""}
            {!seat?.name && <span className="jb-noname">Chưa chọn tên</span>}
          </h1>
          <span className={cn("jb-conn", J.conn !== "online" && "is-bad")} role="status">
            {CONN[J.conn]}
          </span>
          <button type="button" className="jb-exit" aria-label="Thoát về màn đăng nhập giám định" onClick={() => router.push("/judge/login")}>
            Thoát
          </button>
        </header>

        <div className="jb-state">
          <p className={cn("jb-banner", banner.cls)} role="status">
            {banner.text}
          </p>
          <button type="button" className="jb-reset" disabled={J.state !== "submitted"} onClick={onReset}>
            {resetLabel}
          </button>
        </div>

        <div className="jb-name">
          <p>
            {seat?.name ? (
              <>
                Đang chấm: <b>{seat.name}</b>
              </>
            ) : (
              <b className="is-bad">Chưa chọn tên. Chọn tên của bạn rồi bấm Xác nhận</b>
            )}
          </p>
          <div>
            <select className="jb-sel" aria-label="Chọn tên giám định" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Chọn tên giám định</option>
              {ROSTER.map((r) => (
                <option key={r.name} value={r.name}>{`${r.name} - ${r.unit}`}</option>
              ))}
            </select>
            <button
              type="button"
              className="jb-ok"
              disabled={!pick || pick === seat?.name}
              onClick={() => {
                live.patch((s) => ({ judges: s.judges.map((j) => (j.pos === J.pos ? { ...j, name: pick, online: true } : j)) }));
                live.log(`${J.pos} xác nhận tên: ${pick}`, J.pos, J.pos);
                setPick("");
              }}
            >
              Xác nhận
            </button>
          </div>
        </div>

        <main className="jb-body">
          <p className="jb-cat">{[c.category, c.bout && `Trận ${c.bout}`, c.statusLabel].filter(Boolean).join(" | ")}</p>
          <div className="jb-vs">
            {fighter("red")}
            <span>vs.</span>
            {fighter("blue")}
          </div>
          <h2 className="jb-round">{c.scoringLabel}</h2>

          <div className="jb-rows">
            {CRITERIA.map(([label, key]) => (
              <Fragment key={key}>
                {key === SPLIT_BEFORE && <hr className="jb-split" />}
                <div className="jb-row">
                  <div className="jb-side is-blue">
                    {step("blue", key, 1, label)}
                    {step("blue", key, -1, label)}
                  </div>
                  <div className="jb-cell">
                    <b aria-label={`${label}, ${CORNER_LABEL.blue}: ${J.blue[key]}`}>{J.blue[key]}</b>
                    <span>
                      {label}
                      <small>{TERM[key]}</small>
                    </span>
                    <b aria-label={`${label}, ${CORNER_LABEL.red}: ${J.red[key]}`}>{J.red[key]}</b>
                  </div>
                  <div className="jb-side is-red">
                    {step("red", key, -1, label)}
                    {step("red", key, 1, label)}
                  </div>
                </div>
              </Fragment>
            ))}
          </div>

          <div className="jb-total">
            <div>
              <b>{technical(J.blue)}</b>
              <span>Điểm kỹ thuật</span>
              <b>{technical(J.red)}</b>
            </div>
            <div className="is-win">
              <b className="is-blue">{w.blue}</b>
              <span>Điểm thắng</span>
              <b className="is-red">{w.red}</b>
            </div>
          </div>

          <div className="jb-fins">
            {finish("blue")}
            <span>
              Kết thúc sớm
              <small>KO / TKO / SUB</small>
            </span>
            {finish("red")}
          </div>

          <button
            type="button"
            className="jb-send"
            disabled={ro}
            aria-busy={J.state === "sending"}
            onClick={() => (J.state === "active" ? setAsking(true) : judgeControls.sendScores())}
          >
            {J.state === "submitted" ? "Đã gửi" : J.state === "sending" ? "Đang gửi…" : J.state === "error" ? "Gửi lại" : "Gửi"}
          </button>
        </main>
      </div>

      {J.conn !== "online" && (
        <div className="jb-wait" role="status">
          <i aria-hidden="true" />
          {J.conn === "offline" ? "Mất kết nối · Đang thử lại…" : "Đang kết nối…"}
        </div>
      )}

      <ConfirmDialog
        open={asking}
        eyebrow={`Giám định ${J.pos} · ${c.scoringLabel}`}
        title="Gửi điểm hiệp này?"
        body={[line("blue"), line("red"), "Sau khi gửi, điểm bị khóa. Muốn sửa thì bấm Mở lại phiếu trước khi trọng tài chính duyệt."]}
        confirmLabel="Gửi điểm"
        onClose={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          judgeControls.sendScores();
        }}
      />
    </div>
  );
}
