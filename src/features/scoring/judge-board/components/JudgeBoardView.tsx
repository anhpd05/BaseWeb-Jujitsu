"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { Alert, Badge, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, LoadingState, Select } from "@/components/ui";
import {
  CORNERS,
  CORNER_LABEL,
  CRITERIA,
  getJudgeSession,
  judgeControls,
  leaveJudgeSeat,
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

const CONN = { online: "Đã kết nối", reconnecting: "Đang kết nối lại…", offline: "Mất kết nối" } as const;
const FINISHES = ["KO", "TKO", "SUB"] as const;
// Danh sách trọng tài của giải để giám định tự chọn tên (như JudgeNamePicker của mma); bản thật lấy từ phân công
const JUDGE_ROSTER = [
  { name: "Trần Văn Khải", unit: "Liên đoàn Jujitsu TP.HCM" },
  { name: "Lê Minh Châu", unit: "Liên đoàn Jujitsu Hà Nội" },
  { name: "Nguyễn Thị Thu", unit: "Sở VHTT Đà Nẵng" },
  { name: "Phạm Quốc Hưng", unit: "Liên đoàn Jujitsu Cần Thơ" },
  { name: "Võ Thanh Tâm", unit: "Sở VHTT Bình Dương" },
] as const;
const ROSTER_OPTIONS = [{ value: "", label: "Chọn tên giám định" }, ...JUDGE_ROSTER.map((r) => ({ value: r.name, label: `${r.name} · ${r.unit}` }))];

/** Bảng chấm của giám định: Đỏ bên trái, Xanh bên phải; ghi điểm, đánh dấu kết thúc sớm và gửi phiếu. */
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
  const ready = J.conn === "online" && !!c.match && !c.gate.error && !c.gate.loading;
  // Cùng khóa hiệp với sendScores/reopen (hiệp đang chấm; hiệp phụ là "OT")
  const mine = c.l.rounds[c.scoringKey]?.[J.pos];
  const seat = c.l.judges.find((j) => j.pos === J.pos);
  const ro = J.state === "submitted" || J.state === "sending";
  const w = winningPoints(J.red, J.blue);

  // Đã gửi mà phiếu không còn ở trạng thái chờ duyệt (đã duyệt, bỏ qua hoặc đã sang hiệp mới) thì Làm mới để chấm hiệp
  // kế. Venue tự đưa máy sang hiệp kế khi bàn duyệt; còn ở đây là hiệp cuối đã chốt, không còn gì để chấm.
  const moved = J.state === "submitted" && mine?.state !== "sent";
  const banner: { text: string; tone: "info" | "err" | "ok" } =
    J.state === "sending"
      ? { text: "Đang gửi điểm…", tone: "info" }
      : J.state === "error"
        ? { text: `Chưa gửi được · ${CONN[J.conn]} · Bấm Gửi lại`, tone: "err" }
        : moved
          ? { text: VENUE_MODE ? "Hiệp đã chốt · Chờ trọng tài chính" : "Hiệp đã chốt · Bấm Làm mới để chấm hiệp kế", tone: "info" }
          : J.state === "submitted"
            ? { text: "Đã gửi điểm · Chờ trọng tài chính duyệt", tone: "ok" }
            : { text: "Sẵn sàng chấm", tone: "info" };
  const resetLabel = moved ? "Làm mới · Chấm hiệp kế" : "Mở lại phiếu để sửa";
  const onReset = () => (moved ? !VENUE_MODE && live.newRound() : judgeControls.reopen());

  const fighter = (k: Corner) => (
    <div key={k} className={`jb-pill is-${k}`}>
      {CORNER_LABEL[k]} · {c[k].name}
      {c[k].unit && <small>{`, ${c[k].unit}`}</small>}
    </div>
  );

  const step = (k: Corner, key: Counter, d: 1 | -1, label: string) => {
    const v = J[k][key];
    const cap = MAX[key];
    const off = ro || (d < 0 ? v <= 0 : cap !== undefined && v >= cap);
    return (
      <IconButton
        className={`kbtn ${d > 0 ? "jb-add" : "jb-sub"} is-${k}`}
        icon={d > 0 ? "plus" : "minus"}
        disabled={off}
        label={`${d > 0 ? "Tăng" : "Giảm"} ${label}, ${CORNER_LABEL[k]}`}
        onClick={() => judgeControls.bump(k, key, d)}
      />
    );
  };

  const finish = (k: Corner) => (
    <div key={k} className={`jb-fin is-${k}`} role="group" aria-label={`Kết thúc sớm, ${CORNER_LABEL[k]}`}>
      {FINISHES.map((f) => (
        <button key={f} type="button" className="kbtn" aria-pressed={J[k].fin === f} disabled={ro} onClick={() => judgeControls.setFinish(k, f)}>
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
          <img className="jb-icon" {...DAI_HOI_IMG.jujitsu} alt="" />
          <h1>
            {`VIMMA · Giám định ${J.pos}`}
            {seat?.name ? ` · ${seat.name}` : ""}
          </h1>
          <span className={cn("jb-conn", J.conn !== "online" && "is-bad")} role="status">
            {CONN[J.conn]}
          </span>
          <button type="button" className="kbtn is-ghost is-sm" aria-label="Thoát về màn đăng nhập giám định" onClick={() => {
              leaveJudgeSeat();
              router.push("/judge/login");
            }}>
            Thoát
          </button>
        </header>

        {ready ? (
          <>
            <div className="jb-state">
              <div role={banner.tone === "err" ? undefined : "status"}>
                <Alert tone={banner.tone}>{banner.text}</Alert>
              </div>
              {J.state === "submitted" && !(moved && VENUE_MODE) && (
                <button type="button" className="kbtn is-ink" onClick={onReset}>{resetLabel}</button>
              )}
            </div>

            <div className="jb-name">
              <p>{seat?.name ? <>Đang chấm: <b>{seat.name}</b></> : <Badge tone="pending">Chọn tên của bạn rồi bấm Xác nhận</Badge>}</p>
              <div>
                <Select aria-label="Chọn tên giám định" value={pick} onChange={(e) => setPick(e.target.value)} options={ROSTER_OPTIONS} />
                <button
                  type="button"
                  className="kbtn is-ink"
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
              <p className="jb-cat">{[c.category, c.bout && `Trận ${c.bout}`, c.statusLabel].filter(Boolean).join(" · ")}</p>
              <div className="jb-vs">{CORNERS.map(fighter)}</div>
              <h2 className="jb-round">{c.scoringLabel}</h2>

              <div className="jb-rows">
                {CRITERIA.map(([label, key]) => (
                  <Fragment key={key}>
                    {key === SPLIT_BEFORE && <hr className="jb-split" />}
                    <div className="jb-row">
                      <div className={`jb-side is-${CORNERS[0]}`}>
                        {step(CORNERS[0], key, 1, label)}
                        {step(CORNERS[0], key, -1, label)}
                      </div>
                      <div className="jb-cell">
                        <b aria-label={`${label}, ${CORNER_LABEL[CORNERS[0]]}: ${J[CORNERS[0]][key]}`}>{J[CORNERS[0]][key]}</b>
                        <span>
                          {label}
                          <small>{TERM[key]}</small>
                        </span>
                        <b aria-label={`${label}, ${CORNER_LABEL[CORNERS[1]]}: ${J[CORNERS[1]][key]}`}>{J[CORNERS[1]][key]}</b>
                      </div>
                      <div className={`jb-side is-${CORNERS[1]}`}>
                        {step(CORNERS[1], key, -1, label)}
                        {step(CORNERS[1], key, 1, label)}
                      </div>
                    </div>
                  </Fragment>
                ))}
              </div>

              <div className="jb-total">
                <div>
                  <b className={`c-${CORNERS[0]}`}>{technical(J[CORNERS[0]])}</b>
                  <span>Điểm kỹ thuật</span>
                  <b className={`c-${CORNERS[1]}`}>{technical(J[CORNERS[1]])}</b>
                </div>
                <div className="jb-winning">
                  <b className={`is-${CORNERS[0]}`}>{w[CORNERS[0]]}</b>
                  <span>Điểm thắng</span>
                  <b className={`is-${CORNERS[1]}`}>{w[CORNERS[1]]}</b>
                </div>
              </div>

              <div className="jb-fins">
                {finish(CORNERS[0])}
                <span>
                  Kết thúc sớm
                  <small>KO / TKO / SUB</small>
                </span>
                {finish(CORNERS[1])}
              </div>

              <button
                type="button"
                className="kbtn is-primary is-big"
                disabled={ro}
                aria-busy={J.state === "sending"}
                onClick={() => (J.state === "active" ? setAsking(true) : judgeControls.sendScores())}
              >
                {J.state === "submitted" ? "Đã gửi" : J.state === "sending" ? "Đang gửi…" : J.state === "error" ? "Gửi lại" : "Gửi"}
              </button>
            </main>
          </>
        ) : (
          <main className="jb-body">
            {J.conn !== "online" ? (
              <Card><LoadingState label={J.conn === "offline" ? "Mất kết nối · Đang thử lại…" : "Đang kết nối…"} /></Card>
            ) : c.gate.error ? <ErrorState what="trận trên sàn" onRetry={c.gate.retry} /> : (
              <Card>
                {c.gate.loading ? <LoadingState label="Đang tải trận…" /> : <EmptyState title="Chưa mở trận">Chờ trọng tài chính mở trận trên sàn.</EmptyState>}
              </Card>
            )}
          </main>
        )}
      </div>

      <ConfirmDialog
        open={asking && ready}
        eyebrow={`Giám định ${J.pos} · ${c.scoringLabel}`}
        title="Gửi điểm hiệp này?"
        body={[...CORNERS.map(line), "Sau khi gửi, điểm bị khóa. Muốn sửa thì bấm Mở lại phiếu trước khi trọng tài chính duyệt."]}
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
