import type { ReactNode } from "react";

// The hero stats band each screen carries under its title (VIMMA · Jujitsu MMA look): big italic numbers on a dark
// red-glow panel with the fighter photo on the right. Only compact visuals (gauge, ring, tiles) are kept beside the
// numbers; the caption becomes the band's tooltip.

export type StatTone = "red" | "green" | "amber" | "gold" | "blue" | "ink";
export type Stat = [label: string, value: ReactNode, tone?: StatTone];

const VISUAL_KINDS = new Set(["gauge", "ring", "tiles"]);

/** Colour a stat like the design does, from what its label says (an explicit tone wins). */
export function statTone(label: string): StatTone {
  const l = label.toLowerCase();
  if (/^đã\/|đã\/đang/.test(l)) return "green";
  if (/rớt|trống|đang mở|đang đấu|chờ duyệt|chưa xếp|lỗi|khóa tài khoản|^đã khóa$/.test(l)) return l === "đã khóa" ? "green" : "red";
  if (/đã duyệt|đã khóa|duyệt chính thức|hoạt động|đã xong|đã đấu|đạt|đã cân|hoàn thành|đã thanh toán/.test(l)) return "green";
  if (/chờ|cảnh báo|nháp|đang ẩn|khiếu nại|tbd/.test(l)) return "amber";
  if (/vô địch|huy chương|xong|kết thúc/.test(l)) return "gold";
  if (/sắp tới|kế tiếp/.test(l)) return "blue";
  return "ink";
}

export function SignatureBand({ kind, visual, stats, caption }: {
  /** Visual variant (gauge, ring, tiles keep their visual; belt, stamp… are numbers only). */
  kind: string;
  visual?: ReactNode;
  stats: Stat[];
  caption?: ReactNode;
}) {
  const showVisual = VISUAL_KINDS.has(kind) && visual;
  return (
    <section className={`sigband sig-${kind}`} title={typeof caption === "string" ? caption : undefined}>
      {showVisual && <div className="sigvis">{visual}</div>}
      <div className="sigstats">
        {stats.map(([label, value, tone]) => (
          <div key={label} className={`st t-${tone ?? statTone(label)}`}>
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** "Obi" belt: proportional coloured segments with a knot at the end. */
export function Belt({ segments }: { segments: { weight: number; color: string; title: string; label?: string }[] }) {
  const segs = segments.length ? segments : [{ weight: 1, color: "rgba(255,255,255,.12)", title: "Chưa có dữ liệu" }];
  return (
    <div className="obi">
      <div className="obi-body">
        {segs.map((s, i) => (
          <i key={i} style={{ flex: s.weight, background: s.color }} title={s.title}>
            <span>{"label" in s ? s.label : ""}</span>
          </i>
        ))}
      </div>
      <div className="obi-tab">
        {[0, 1, 2, 3].map((i) => (
          <b key={i} />
        ))}
      </div>
    </div>
  );
}

/** Hanko stamp: big number + caption, optional faded second stamp. */
export function Stamp({ value, label, ghost, ghostLabel }: { value: ReactNode; label: string; ghost?: ReactNode; ghostLabel?: string }) {
  return (
    <div className="hanko-wrap">
      <div className="hanko">
        <b>{value}</b>
        <span>{label}</span>
      </div>
      {ghost ? (
        <div className="hanko ghost">
          <b>{ghost}</b>
          <span>{ghostLabel}</span>
        </div>
      ) : null}
    </div>
  );
}
