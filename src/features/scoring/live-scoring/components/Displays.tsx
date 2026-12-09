"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useLiveCore, useVenueSocket } from "../hooks";
import { JUDGE_POSITIONS, winningPoints, type LiveState } from "../model";
import { useVenueStatus } from "../socket";
import { useLive } from "../store";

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
  const router = useRouter();
  const where = [c.slot, c.bout && `Trận ${c.bout}`].filter(Boolean).join(" · ");
  const matchId = useLive((s) => s.matchId);
  const link = useVenueStatus((s) => s.link);
  // Chế độ venue: chưa nối laptop hoặc laptop chưa mở trận thì báo, không chiếu bảng điểm trống.
  const waiting = !VENUE_MODE ? null : link !== "online" ? "Đang chờ kết nối laptop sân" : matchId ? null : "Chưa mở trận";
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
          <button type="button" className="dsp-exit" onClick={() => (window.history.length > 1 ? router.back() : router.push("/headjudge/scoreSystem"))}>
            Thoát
          </button>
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

/** Round label and, when the screen has no big clock of its own, the running clock. */
function ClockAside({ c, withClock }: { c: ClockInfo; withClock: boolean }) {
  return (
    <>
      {withClock && <b className={`dsp-time${c.low ? " is-low" : ""}`}>{c.clock}</b>}
      <span className="dsp-round">{c.roundLabel}</span>
    </>
  );
}

const unitOf = (u: string) => (u ? <small>{u}</small> : null);

/** Display 1: votes per corner, clock and per-judge totals. */
export function Display1() {
  useVenueSocket("display");
  const c = useLiveCore();
  return (
    <DisplayFrame title="Trình chiếu 1" c={c} aside={<ClockAside c={c} withClock={false} />}>
      <div className="dsp1">
        <section className="dsp1-side is-red" aria-label="Góc Đỏ">
          <span className="dsp-tag">Đỏ</span>
          <b className="dsp1-name">{c.red.name}</b>
          {unitOf(c.red.unit)}
          <div className="dsp1-votes">
            {c.votes.red}
            <span>phiếu</span>
          </div>
        </section>
        <section className="dsp1-mid" aria-label="Đồng hồ và điểm từng giám định">
          <div className={`dsp1-clock${c.low ? " is-low" : ""}`}>{c.clock}</div>
          <table className="dsp1-jt">
            <caption className="sr-only">Điểm từng giám định đã duyệt</caption>
            <thead>
              <tr>
                <th scope="col" className="is-red">
                  Đỏ
                </th>
                <th scope="col">Giám định</th>
                <th scope="col" className="is-blue">
                  Xanh
                </th>
              </tr>
            </thead>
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
          {c.votes.draw > 0 && <p className="dsp1-draw">{`Hòa ${c.votes.draw} phiếu`}</p>}
        </section>
        <section className="dsp1-side is-blue" aria-label="Góc Xanh">
          <span className="dsp-tag">Xanh</span>
          <b className="dsp1-name">{c.blue.name}</b>
          {unitOf(c.blue.unit)}
          <div className="dsp1-votes">
            {c.votes.blue}
            <span>phiếu</span>
          </div>
        </section>
      </div>
    </DisplayFrame>
  );
}

/**
 * Rows R1..Rn × present judges: approved scores. `onlyShown` keeps just the rounds the head judge ticked "show" (the
 * audience screen); the observer sees every approved round.
 */
function roundTable(c: ScoreSource, onlyShown: boolean) {
  const present = c.l.judges.filter((j) => j.online);
  const rounds = Object.keys(c.l.rounds).filter((rn) => rn !== "OT");
  let red = 0;
  let blue = 0;
  const rows = rounds.map((rn) => {
    const R = c.l.rounds[rn];
    return {
      label: `R${rn}`,
      cells: present.map((j) => {
        const x = R[j.pos];
        const w = x && x.state === "approved" && (R.display || !onlyShown) ? winningPoints(x.red, x.blue) : null;
        if (w) {
          red += w.red;
          blue += w.blue;
        }
        return { red: w ? w.red : "–", blue: w ? w.blue : "–" };
      }),
    };
  });
  return { present, rows, red, blue };
}

/** Two corner rows (Red then Blue): name, per-round judge scores, big total. Shared by Display 2 and the observer. */
function ScoreGrid({ c, onlyShown }: { c: ScoreSource; onlyShown: boolean }) {
  const t = roundTable(c, onlyShown);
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
            {t.rows.map((rw) => (
              <div key={rw.label} className="dsp2-rd">
                <span>{rw.label}</span>
                <div className="dsp2-cells">
                  {rw.cells.map((cell, i) => (
                    <i key={i}>{cell[k]}</i>
                  ))}
                </div>
              </div>
            ))}
            <div className="dsp2-tot">
              <span>Tổng</span>
              <b>{t[k]}</b>
            </div>
          </section>
        ))}
      </div>
      <footer className="dsp-foot">
        <span>
          {"Giám định: "}
          {t.present.length === 0 ? "chưa có ai vào bàn" : t.present.map((j) => j.pos).join(" · ")}
        </span>
        {c.l.otUsed && <span>Hiệp phụ chưa tính vào tổng</span>}
      </footer>
    </>
  );
}

/** Display 2: round-by-round approved scores. */
export function Display2() {
  useVenueSocket("display");
  const c = useLiveCore();
  return (
    <DisplayFrame title="Trình chiếu 2" c={c} aside={<ClockAside c={c} withClock />}>
      <ScoreGrid c={c} onlyShown />
    </DisplayFrame>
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
    <DisplayFrame title="Quan sát điểm" c={c} aside={<ClockAside c={c} withClock />}>
      <ScoreGrid c={c} onlyShown={false} />
    </DisplayFrame>
  );
}
