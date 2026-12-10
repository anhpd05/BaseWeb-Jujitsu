"use client";

import { useRouter } from "next/navigation";
import { type CSSProperties, type ReactNode } from "react";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useLiveCore, useVenueSocket } from "../hooks";
import { JUDGE_POSITIONS, WARNING_BOXES, judgePoints, matchWarnings, tally, type Corner, type JudgePos, type LiveState } from "../model";
import { useVenueStatus } from "../socket";
import { useLive } from "../store";
import { SubClockPopups } from "./SubClockPopups";

/** What the brand bar prints about the match on the mat. */
export interface BoutInfo {
  slot: string;
  bout: string;
  category: string;
}
interface ClockInfo {
  clock: string;
  low: boolean;
  roundLabel: string;
}
interface Fighter {
  name: string;
  unit: string;
}
interface ScoreSource {
  l: LiveState;
  red: Fighter;
  blue: Fighter;
}

/** Chế độ venue: chưa nối laptop hoặc laptop chưa mở trận thì báo, không chiếu bảng điểm trống. */
function useDisplayWaiting() {
  const matchId = useLive((s) => s.matchId);
  const link = useVenueStatus((s) => s.link);
  return !VENUE_MODE ? null : link !== "online" ? "Đang chờ kết nối laptop sân" : matchId ? null : "Chưa mở trận";
}

function ExitButton({ className }: { className: string }) {
  const router = useRouter();
  return (
    <button type="button" className={className} onClick={() => (window.history.length > 1 ? router.back() : router.push("/headjudge/scoreSystem"))}>
      Thoát
    </button>
  );
}

/**
 * Full-screen frame of the mat screens: brand bar (emblem, mat/bout, category, optional aside) with the exit button inside
 * it, so nothing floats over the scores. `ground` is the tablet's navy; the default is the darker projector background.
 */
export function DisplayFrame({
  title,
  c,
  aside,
  tone = "tv",
  children,
}: {
  title: string;
  c: BoutInfo;
  aside?: ReactNode;
  tone?: "tv" | "ground";
  children: ReactNode;
}) {
  const where = [c.slot, c.bout && `Trận ${c.bout}`].filter(Boolean).join(" · ");
  const waiting = useDisplayWaiting();
  return (
    <div className="fs">
      <div className={`dsp${tone === "ground" ? " is-ground" : ""}`}>
        <h1 className="sr-only">{title}</h1>
        <header className="dsp-bar">
          <span className="brand-chip">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static emblem, no resize needed */}
            <img {...DAI_HOI_IMG.emblem} alt="" />
          </span>
          <div className="dsp-ttl">
            {where && <small>{where}</small>}
            <b>{c.category}</b>
          </div>
          {aside && <div className="dsp-aside">{aside}</div>}
          <ExitButton className="dsp-exit" />
        </header>
        {waiting ? (
          <div className="dsp3">
            <div className="dsp3-round">{waiting}</div>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

/** Round label and running clock in the brand bar (observer). */
function ClockAside({ c }: { c: ClockInfo }) {
  return (
    <>
      <b className={`dsp-time${c.low ? " is-low" : ""}`}>{c.clock}</b>
      <span className="dsp-round">{c.roundLabel}</span>
    </>
  );
}

const unitOf = (u: string) => (u ? <small>{u}</small> : null);

type Pair = { red: number; blue: number };

/** Dữ liệu Trình chiếu 1 cần, lấy từ useLiveCore. */
interface Board1Source extends ScoreSource {
  clock: string;
  remaining: number;
  category: string;
  statusLabel: string;
  votes: Pair;
  perJudge: Partial<Record<JudgePos, Pair>>;
}

/**
 * Màn chiếu toàn màn hình của bảng điểm theo MMA (Trình chiếu 1, 2): không thanh brand, Thoát ẩn ở góc. Chế độ venue chưa
 * có trận thì dùng khung chung để báo chờ. `.sb-stage` là container: cỡ chữ của bảng tính theo khung này, không theo
 * viewport, nên cùng một bảng vừa màn chiếu lẫn ô xem trước ở bàn trọng tài chính.
 */
function BoardScreen({ title, c, children }: { title: string; c: BoutInfo; children: ReactNode }) {
  const waiting = useDisplayWaiting();
  if (waiting) return <DisplayFrame title={title} c={c}>{null}</DisplayFrame>;
  return (
    <div className="fs sb-stage">
      <h1 className="sr-only">{title}</h1>
      {children}
      <ExitButton className="dsp-exit sb-exit" />
    </div>
  );
}

/**
 * Bảng Trình chiếu 1 theo SC1 của màn chiếu MMA: Xanh bên trái, Đỏ bên phải, logo giữa; số giám định chấm thắng mỗi góc,
 * đồng hồ, hiệp + hạng cân, rồi tổng từng giám định (Xanh:Đỏ, ô tô màu góc đang thắng). Đặt trong một `.sb-stage`.
 */
export function Scoreboard1({ c }: { c: Board1Source }) {
  // Hiệp của đồng hồ như MMA: hết giờ thì đồng hồ sang hiệp sau trước khi bàn duyệt hiệp vừa xong.
  const round = c.l.timerRound ?? c.l.round;
  const roundCount = Math.max(round, c.l.roundCount ?? 0);
  const fighter = (k: Corner) => (
    <section className={`sb1-fighter is-${k}`} aria-label={k === "red" ? "Góc Đỏ" : "Góc Xanh"}>
      <div className="sb1-unit">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG flag */}
        <img src={VN_FLAG} alt="Cờ Việt Nam" />
        {c[k].unit && <span>{c[k].unit}</span>}
      </div>
      <b className="sb1-name">{c[k].name}</b>
    </section>
  );
  return (
    <div className="sb1">
      <div className="sb1-top">
        {fighter("blue")}
        <span className="sb1-logo">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo on a white chip */}
          <img {...DAI_HOI_IMG.logo} />
        </span>
        {fighter("red")}
        <b className="sb1-votes is-blue" aria-label={`Xanh ${c.votes.blue} giám định`}>
          {c.votes.blue}
        </b>
        <b className="sb1-votes is-red" aria-label={`Đỏ ${c.votes.red} giám định`}>
          {c.votes.red}
        </b>
      </div>
      <div className={`sb1-clock${c.remaining <= 0 ? " is-low" : ""}`}>{c.clock}</div>
      <div className="sb1-info">
        <div className="sb1-round">
          <b>{c.l.ot ? "Hiệp phụ (OT)" : `Hiệp ${round}/${roundCount}`}</b>
          <span>{`${c.category} | ${c.statusLabel}`}</span>
        </div>
        <ul className="sb1-judges" aria-label="Tổng điểm từng giám định, Xanh:Đỏ">
          {JUDGE_POSITIONS.map((j) => {
            const p = c.perJudge[j];
            const tone = p && p.red > p.blue ? " is-red" : p && p.blue > p.red ? " is-blue" : "";
            return (
              <li key={j} className={`sb1-judge${tone}`}>
                <span>{j}</span>
                <b>{p ? `${p.blue}:${p.red}` : "-"}</b>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Display 1: bảng SC1 toàn màn hình. */
export function Display1() {
  useVenueSocket("display");
  const c = useLiveCore();
  return (
    <BoardScreen title="Trình chiếu 1" c={c}>
      <Scoreboard1 c={c} />
      <SubClockPopups l={c.l} now={c.now} tenths />
    </BoardScreen>
  );
}

type ScoreCell = { red: number | string; blue: number | string };
const NO_SCORE: ScoreCell = { red: "–", blue: "–" };

/**
 * Quan sát điểm: hàng R1..Rn × J1..J3 theo điểm thắng đã duyệt (kể cả điểm bàn đã sửa) của mọi hiệp, kể cả hiệp chưa
 * cho hiện lên màn chiếu. Tổng theo từng giám định chỉ cộng hiệp chính; hiệp phụ (OT) nằm hàng riêng sau Tổng.
 */
function roundTable(c: ScoreSource) {
  const approved = (key: string, pos: JudgePos): ScoreCell => {
    const x = c.l.rounds[key]?.[pos];
    return x?.state === "approved" ? judgePoints(x) : NO_SCORE;
  };
  const row = (key: string, label: string) => ({ label, cells: JUDGE_POSITIONS.map((pos) => approved(key, pos)) });
  const { perJudge } = tally(c.l);
  return {
    rows: Object.keys(c.l.rounds).filter((key) => key !== "OT").map((key) => row(key, `R${key}`)),
    total: JUDGE_POSITIONS.map((pos): ScoreCell => perJudge[pos] ?? NO_SCORE),
    ot: c.l.rounds.OT ? row("OT", "OT") : null,
  };
}

/** Two corner rows (Red then Blue): name, per-round judge scores, per-judge totals, OT. Used by the observer. */
function ScoreGrid({ c }: { c: ScoreSource }) {
  const t = roundTable(c);
  const online = c.l.judges.filter((j) => j.online);
  const section = (label: string, cells: ScoreCell[], k: Corner, className: string) => (
    <div key={label} className={className}>
      <span>{label}</span>
      <div className="dsp2-cells">
        {cells.map((cell, i) => (
          <i key={i}>{cell[k]}</i>
        ))}
      </div>
    </div>
  );
  return (
    <>
      <div className="dsp2">
        {(["red", "blue"] as const).map((k) => (
          <section key={k} className={`dsp2-row ${k === "red" ? "is-red" : "is-blue"}`} aria-label={k === "red" ? "Góc Đỏ" : "Góc Xanh"}>
            <div className="dsp2-nm">
              <span className="dsp-tag">{k === "red" ? "Đỏ" : "Xanh"}</span>
              <b>{c[k].name}</b>
              {unitOf(c[k].unit)}
            </div>
            {t.rows.map((rw) => section(rw.label, rw.cells, k, "dsp2-rd"))}
            {section("Tổng", t.total, k, "dsp2-tot")}
            {t.ot && section(t.ot.label, t.ot.cells, k, "dsp2-rd")}
          </section>
        ))}
      </div>
      <footer className="dsp-foot">
        <span>
          {"Giám định: "}
          {online.length === 0 ? "chưa có máy nào trực tuyến" : `${online.map((j) => j.pos).join(" · ")} trực tuyến`}
        </span>
        <span>{JUDGE_POSITIONS.join(" · ")}: điểm thắng từng hiệp; Tổng chỉ cộng các hiệp chính, hiệp phụ (OT) tính riêng</span>
      </footer>
    </>
  );
}

const JUDGE_COUNT = JUDGE_POSITIONS.length;
const EVENT_TITLE = "Đại hội Thể thao toàn quốc lần thứ X năm 2026";
const VN_FLAG = "/assets/flags/vn.svg";

/** Tên dài thì thu nhỏ dần thay vì cắt chữ (cùng ngưỡng màn chiếu MMA). */
function nameScale(name: string) {
  const n = name.trim().length;
  return n > 26 ? 0.7 : n > 20 ? 0.85 : 1;
}

/** Điểm `đỏ:xanh` của một ô; `mark` tô nền màu cho góc thắng. */
function Score({ w, mark }: { w: Pair | null; mark: boolean }) {
  if (!w) return null;
  return (
    <span className="sb2-score">
      <span className={mark && w.red > w.blue ? "is-red" : undefined}>{w.red}</span>:
      <span className={mark && w.blue > w.red ? "is-blue" : undefined}>{w.blue}</span>
    </span>
  );
}

/**
 * Bảng lưới Trình chiếu 2, theo màn chiếu MMA: hiệp + đồng hồ bên trái; tên giải, đơn vị + cờ, tên VĐV + ô cảnh cáo;
 * hàng R1..Rn × giám định, TOTAL, rồi OT tách riêng (không cộng vào tổng). Điểm chỉ hiện ở hiệp trọng tài chính đã cho hiện.
 * Đặt trong một `.sb-stage`.
 */
export function Scoreboard2({ c }: { c: ScoreSource & Pick<ClockInfo, "clock" | "low"> }) {
  const { l } = c;
  const regular = Object.keys(l.rounds).filter((k) => k !== "OT").map(Number);
  const roundCount = Math.max(1, l.roundCount ?? 0, ...regular);
  const hasOt = l.rounds.OT !== undefined;

  const warn = matchWarnings(l);

  // Điểm đã chốt khi duyệt (bàn có thể đã sửa tay), chỉ ở hiệp trọng tài chính đã cho hiện.
  const cell = (key: string, j: JudgePos): Pair | null => {
    const R = l.rounds[key];
    const x = R?.[j];
    return R?.display && x?.state === "approved" ? judgePoints(x) : null;
  };
  const total = (j: JudgePos) =>
    regular.reduce<Pair | null>((acc, r) => {
      const w = cell(String(r), j);
      return w ? { red: (acc?.red ?? 0) + w.red, blue: (acc?.blue ?? 0) + w.blue } : acc;
    }, null);

  // --u chia 96% chiều cao khung theo trọng số hàng: tên giải 3, đồng hồ + VĐV 7, nhãn J 2,5, mỗi hàng điểm (R, TOTAL, OT) 5.
  // --score: số điểm lấp 80% hàng, chặn theo bề rộng cột giám định để "20:20" vẫn vừa ô.
  const rows = roundCount + (hasOt ? 1 : 0);
  const style = {
    "--u": `calc((96cqh - ${(rows + 3) * 4}px) / ${12.5 + 5 * (rows + 1)})`,
    "--cols": JUDGE_COUNT,
    "--score": `min(calc(var(--u) * 4), calc(96cqw * 0.84 / ${JUDGE_COUNT} / 3.3))`,
  } as CSSProperties;

  const scoreRow = (label: string, get: (j: JudgePos) => Pair | null, mark: boolean) => (
    <div key={label} className="sb2-row">
      <div className="sb2-c sb2-side">
        <span className="sb2-lbl">{label}</span>
      </div>
      <div className="sb2-grid">
        {JUDGE_POSITIONS.map((j) => (
          <div key={j} className="sb2-c">
            <Score w={get(j)} mark={mark} />
          </div>
        ))}
      </div>
    </div>
  );

  const corner = (k: Corner) => (
    <section className="sb2-corner" aria-label={k === "red" ? "Góc Đỏ" : "Góc Xanh"}>
      <div className={`sb2-c sb2-unit is-${k}`}>
        <span className="sb2-trunc">{c[k].unit || "-"}</span>
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG flag */}
        <img src={VN_FLAG} alt="Cờ Việt Nam" />
      </div>
      <div className={`sb2-c sb2-name is-${k}`}>
        <b className="sb2-trunc" style={{ fontSize: `calc(var(--u) * ${1.5 * nameScale(c[k].name)})` }}>
          {c[k].name}
        </b>
        <div className="sb2-warn" role="img" aria-label={`Cảnh cáo ${warn[k]}/${WARNING_BOXES}`}>
          {Array.from({ length: WARNING_BOXES }, (_, i) => (
            <i key={i} className={i < warn[k] ? "is-on" : undefined}>
              {i < warn[k] ? "W" : null}
            </i>
          ))}
        </div>
      </div>
    </section>
  );

  return (
    <div className="sb2" style={style}>
      <div className="sb2-board">
        <div className="sb2-row is-head">
          <div className="sb2-c sb2-side is-navy">
            <span className="sb2-round">{l.ot ? "OT" : `R${l.timerRound ?? l.round}`}</span>
          </div>
          <div className="sb2-c sb2-title is-navy">
            <span className="sb2-logo">
              {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo on a white chip */}
              <img {...DAI_HOI_IMG.logo} />
            </span>
            <span className="sb2-trunc">{EVENT_TITLE}</span>
          </div>
        </div>
        <div className="sb2-row is-mid">
          <div className="sb2-c sb2-side is-navy">
            <span className={`sb2-clock${c.low ? " is-low" : ""}`}>{c.clock.replace(/^0(?=\d:)/, "")}</span>
          </div>
          <div className="sb2-fighters">
            {corner("red")}
            {corner("blue")}
          </div>
        </div>
        <div className="sb2-row is-jh">
          <div className="sb2-c sb2-side is-navy" />
          <div className="sb2-grid">
            {JUDGE_POSITIONS.map((j) => (
              <div key={j} className="sb2-c is-navy">
                <span className="sb2-lbl">{j}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Có hàng OT thì R1..Rn không tô màu: chỉ TOTAL và OT là hàng quyết định. */}
        {Array.from({ length: roundCount }, (_, i) => scoreRow(`R${i + 1}`, (j) => cell(String(i + 1), j), !hasOt))}
        {scoreRow("TOTAL", total, true)}
        {hasOt && scoreRow("OT", (j) => cell("OT", j), true)}
      </div>
    </div>
  );
}

/** Display 2: bảng lưới toàn màn hình. */
export function Display2() {
  useVenueSocket("display");
  const c = useLiveCore();
  return (
    <BoardScreen title="Trình chiếu 2" c={c}>
      <Scoreboard2 c={c} />
      <SubClockPopups l={c.l} now={c.now} tenths={false} />
    </BoardScreen>
  );
}

/** Display 3: just the clock. */
export function Display3() {
  useVenueSocket("display");
  const c = useLiveCore();
  return (
    <DisplayFrame title="Đồng hồ thi đấu" c={c}>
      <div className="dsp3">
        <div className={`dsp3-clock${c.low ? " is-low" : ""}`}>{c.clock}</div>
        <div className="dsp3-round">{c.roundLabel}</div>
      </div>
    </DisplayFrame>
  );
}

/** Score observer: every approved score of the running match, whether or not the round is shown to the audience. */
export function Observer() {
  useVenueSocket("display");
  const c = useLiveCore();
  return (
    <DisplayFrame title="Quan sát điểm" c={c} aside={<ClockAside c={c} />}>
      <ScoreGrid c={c} />
    </DisplayFrame>
  );
}
