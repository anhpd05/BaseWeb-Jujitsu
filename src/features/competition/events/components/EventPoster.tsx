import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { posterDate } from "../model";

/** Poster tối của giải: ảnh tải lên, hoặc khối chữ dọc + ngày. `corner` là chữ nhỏ góc trên trái (tên giải khi xem trước). */
export function EventPoster({ word, startTime, posterUrl, corner, className }: {
  word: string;
  startTime: string | null;
  posterUrl?: string | null;
  corner?: ReactNode;
  className?: string;
}) {
  const d = startTime ? posterDate(startTime) : { day: "--/--", month: "" };
  return (
    <div className={cn("poster", className)}>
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
