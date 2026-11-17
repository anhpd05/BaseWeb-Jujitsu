import type { CSSProperties, ReactNode } from "react";
import { posterDate } from "../model";

/** Dark event poster: uploaded image, or the vertical word + date block. */
export function EventPoster({ word, startTime, posterUrl, corner, style }: {
  word: string;
  startTime: string | null;
  posterUrl?: string | null;
  /** Small text in the top-left corner (event id, or the name in previews). */
  corner?: ReactNode;
  style?: CSSProperties;
}) {
  const d = startTime ? posterDate(startTime) : { day: "--/--", month: "" };
  return (
    <div className="poster" style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded poster (object URL or remote) */}
      {posterUrl && <img src={posterUrl} alt="" />}
      <span className="k">{word}</span>
      {corner !== undefined && <span className="m">{corner}</span>}
      <div>
        <div className="d">{d.day}</div>
        <div className="m">{d.month}</div>
      </div>
    </div>
  );
}
