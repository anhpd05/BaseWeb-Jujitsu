import { memo, useState } from "react";
import { Card, EmptyState, Table } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { IViewerMat, IViewerMatch, ViewerStatus } from "./viewer-types";
import { feederText } from "./viewer-utils";

// Font của Viewer theo token repo: tiêu đề Barlow Condensed (--f-display), số liệu --f-mono số đều cột.
export const DISPLAY_FONT = "font-display";
export const MONO_FONT = "font-mono tabular-nums";

// Trạng thái hiện trên màn: tắt nổi bật trận live (highlightLive=false) thì coi trận live như sắp tới.
export const effectiveStatus = (s: ViewerStatus, highlightLive: boolean): ViewerStatus =>
  s === "live" && !highlightLive ? "upcoming" : s;

// Nhãn trạng thái trận: "Đang diễn ra" (đỏ, nhấp nháy), "Đã xong", "Sắp tới".
export function StatusChip({ status }: { status: ViewerStatus }) {
  const base =
    "inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1 text-[12px] font-extrabold uppercase tracking-[.05em]";
  if (status === "live") {
    return (
      <span className={cn(base, "sv-badge-pulse border-transparent bg-[var(--sv-live-solid)] text-white")}>
        <span className="sv-pulse h-[7px] w-[7px] rounded-full bg-white" />
        Đang diễn ra
      </span>
    );
  }
  if (status === "done") {
    return (
      <span className={cn(base, "border-[color:var(--sv-chip-line)] bg-[var(--sv-chip)] text-[color:var(--sv-faint)]")}>
        Đã xong
      </span>
    );
  }
  return (
    <span className={cn(base, "border-[color:var(--sv-up-line)] bg-[var(--sv-up-bg)] text-[color:var(--sv-up-text)]")}>
      Sắp tới
    </span>
  );
}

// Cờ kết quả dùng chung cho bảng (lg+) và khối dọc (dưới lg) để hai bên không diễn giải thắng/thua lệch nhau.
interface IFlags {
  aWin: boolean;
  bWin: boolean;
  isDraw: boolean;
  isWO: boolean;
  woNoWinner: boolean;
}

// Tính cờ kết quả của trận đã xong; done + winCorner null (chưa phân định) không phải hòa.
function resultFlags(m: IViewerMatch): IFlags {
  const done = m.status === "done";
  const aWin = done && m.winCorner === "RED";
  const bWin = done && m.winCorner === "BLUE";
  const isDraw = done && m.winCorner === "DRAW";
  // Xử W.O: người thắng nhận "Thắng W.O"; không ai thắng thì "W.O" trung tính cả 2 bên.
  const isWO = done && m.resultType === "WALKOVER";
  const woNoWinner = isWO && !aWin && !bWin && !isDraw;
  return { aWin, bWin, isDraw, isWO, woNoWinner };
}

const CORNER = {
  red: { text: "text-[color:var(--sv-red-corner)]", bg: "bg-[var(--sv-red-corner)]", sr: "Góc đỏ:" },
  blue: { text: "text-[color:var(--sv-blue-corner)]", bg: "bg-[var(--sv-blue-corner)]", sr: "Góc xanh:" },
};

// Tên VĐV một góc kèm nhãn Thắng / Hòa / W.O; góc chưa có người thì "Thắng trận x". `big`: trận chưa xong chữ to hơn.
function AthleteName({
  corner,
  name,
  feeder,
  win,
  f,
  big,
}: {
  corner: keyof typeof CORNER;
  name: string;
  feeder: number | null;
  win: boolean;
  f: IFlags;
  big: boolean;
}) {
  const c = CORNER[corner];
  if (!name) {
    return (
      <span className={cn("font-semibold italic text-[color:var(--sv-faint)]", big ? "text-[17px]" : "text-[15px]")}>
        {feederText(feeder)}
      </span>
    );
  }
  const badge = "ml-2 whitespace-nowrap px-2 py-0.5 align-middle text-[11px] font-extrabold uppercase tracking-[.04em]";
  return (
    <span className="min-w-0">
      <span className="sr-only">{c.sr} </span>
      <span className={cn("leading-snug", big ? "text-[20px]" : "text-[16px]", c.text, win ? "font-extrabold" : "font-bold")}>
        {name}
      </span>
      {win && <span className={cn(badge, c.bg, "text-[color:var(--sv-on-corner)]")}>{f.isWO ? "Thắng W.O" : "Thắng"}</span>}
      {(f.isDraw || f.woNoWinner) && (
        <span className={cn(badge, "bg-[var(--sv-faint)] text-[color:var(--sv-on-corner)]")}>{f.isDraw ? "Hòa" : "W.O"}</span>
      )}
    </span>
  );
}

// Thẻ hạng cân và lứa tuổi của trận.
function Tags({ m }: { m: IViewerMatch }) {
  const tag = "border px-2 py-px text-[13px] font-bold";
  return (
    <span className="flex flex-wrap gap-1">
      <span className={cn(tag, MONO_FONT, "border-[color:var(--sv-chip-line)] bg-[var(--sv-chip)] text-[color:var(--sv-muted)]")}>
        {m.weight}
      </span>
      {m.ageGroup && (
        <span className={cn(tag, "border-[color:var(--sv-up-line)] bg-[var(--sv-up-bg)] uppercase text-[color:var(--sv-up-text)]")}>
          {m.ageGroup}
        </span>
      )}
    </span>
  );
}

// Khung dòng trận theo trạng thái: live có vạch cam đỏ bên trái + nền ấm.
const rowFrame = (s: ViewerStatus) =>
  cn(
    "relative border-b border-[color:var(--sv-line)] transition-colors",
    s === "live" &&
      "[background:var(--sv-live-row)] before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-gradient-to-b before:from-[var(--sv-live)] before:to-[var(--sv-live-2)]",
  );

// Quét sáng một lần khi trận đổi trạng thái lúc màn đang mở (vừa vào đấu / vừa xong), để người nhìn từ xa bắt được thay đổi
// sau nhịp poll. Trạng thái lúc dòng mới dựng thì không quét: mở trang hay đổi tab mà mọi dòng cùng nháy là nhiễu.
function StatusFlash({ status }: { status: ViewerStatus }) {
  const [initial] = useState(status);
  if (status === initial) return null;
  return <span key={status} aria-hidden="true" className="sv-flash" data-tone={status} />;
}

// Một trận dạng hàng 7 cột (lg+): góc đỏ hàng trên, góc xanh hàng dưới; trận đã xong làm mờ phía thua.
function MatchRow({ m, status }: { m: IViewerMatch; status: ViewerStatus }) {
  const f = resultFlags(m);
  const done = status === "done";
  const big = !done;
  const dimA = done && !f.aWin && "opacity-60";
  const dimB = done && !f.bWin && "opacity-60";
  const dim = done && "opacity-60";
  const sub = cn("text-[color:var(--sv-muted)]", big ? "text-[16px]" : "text-[14px]");
  return (
    // Mỗi trận một nhóm hai hàng. Các ô dùng chung trải qua cả hai góc; data-live cho thao tác tự cuộn.
    <tbody data-live={status === "live" || undefined}>
      <tr>
        <td rowSpan={2} className="c sv-match-no">
          <StatusFlash status={status} />
          <b className={cn(DISPLAY_FONT, big ? "text-[26px]" : "text-[20px]", dim)}>{m.no ?? "–"}</b>
        </td>
        <td rowSpan={2} className={cn("c", dim)}>
          <span className="border border-[color:var(--sv-chip-line)] bg-[var(--sv-chip)] px-2 py-1.5 text-[13px] font-bold leading-tight text-[color:var(--sv-muted)]">
            {m.round}
          </span>
        </td>
        <td rowSpan={2} className={dim || undefined}>
          <b className={big ? "text-[16px]" : "text-[14px]"}>{m.disc} {m.gender}</b>
          <Tags m={m} />
        </td>
        <td className={cn("sv-athlete", dimA)} data-corner="red">
          <AthleteName corner="red" name={m.aN} feeder={m.aFeederBout} win={f.aWin} f={f} big={big} />
        </td>
        <td className={cn("c", MONO_FONT, sub, dimA)}>{m.aY}</td>
        <td className={cn(sub, dimA)}>{m.aU}</td>
        <td rowSpan={2} className="c sv-match-time">
          <div className="flex flex-col items-center gap-2">
            <span className={cn(MONO_FONT, "font-semibold", big ? "text-[22px]" : "text-[17px]")}>{m.time}</span>
            <StatusChip status={status} />
          </div>
        </td>
      </tr>
      <tr>
        <td className={cn("sv-athlete", dimB)} data-corner="blue">
          <AthleteName corner="blue" name={m.bN} feeder={m.bFeederBout} win={f.bWin} f={f} big={big} />
        </td>
        <td className={cn("c", MONO_FONT, sub, dimB)}>{m.bY}</td>
        <td className={cn(sub, dimB)}>{m.bU}</td>
      </tr>
    </tbody>
  );
}

// Một góc trong khối dọc điện thoại: vạch màu + tên + năm sinh · đơn vị.
function MobileCorner({
  corner,
  name,
  year,
  unit,
  feeder,
  win,
  dim,
  f,
  big,
}: {
  corner: keyof typeof CORNER;
  name: string;
  year: string;
  unit: string;
  feeder: number | null;
  win: boolean;
  dim: boolean;
  f: IFlags;
  big: boolean;
}) {
  return (
    <div className={cn("flex gap-3 py-2", dim && "opacity-60")}>
      <span className={cn("w-1 flex-none", CORNER[corner].bg)} />
      <div className="min-w-0">
        <AthleteName corner={corner} name={name} feeder={feeder} win={win} f={f} big={big} />
        {name && (
          <div className="text-[15px] text-[color:var(--sv-muted)]">
            <span className={MONO_FONT}>{year}</span>
            {unit ? ` · ${unit}` : ""}
          </div>
        )}
      </div>
    </div>
  );
}

// Một trận dạng khối dọc dưới lg: bảng 7 cột cần ~784px, thẻ sàn ở tablet 768px chỉ rộng ~728px. Từ sm xếp 2 cột nên
// khối lẻ có viền phải ngăn đôi.
function MatchRowMobile({ m, status }: { m: IViewerMatch; status: ViewerStatus }) {
  const f = resultFlags(m);
  const done = status === "done";
  return (
    <div className={cn(rowFrame(status), "px-4 py-4 sm:odd:border-r")} data-live={status === "live" || undefined}>
      <StatusFlash status={status} />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className={cn(DISPLAY_FONT, "text-[22px] font-extrabold text-[color:var(--sv-faint)]")}>#{m.no ?? "–"}</span>
        <span className="border border-[color:var(--sv-chip-line)] bg-[var(--sv-chip)] px-2 py-0.5 text-[13px] font-bold text-[color:var(--sv-muted)]">
          {m.round}
        </span>
        <span className={cn(MONO_FONT, "ml-auto text-[19px] font-semibold")}>{m.time}</span>
        <StatusChip status={status} />
      </div>
      <div className={cn("my-2.5 flex flex-wrap items-center gap-2 text-[15px] font-bold", done && "opacity-60")}>
        {m.disc} {m.gender}
        <Tags m={m} />
      </div>
      <MobileCorner
        corner="red"
        name={m.aN}
        year={m.aY}
        unit={m.aU}
        feeder={m.aFeederBout}
        win={f.aWin}
        dim={done && !f.aWin}
        f={f}
        big={!done}
      />
      <MobileCorner
        corner="blue"
        name={m.bN}
        year={m.bY}
        unit={m.bU}
        feeder={m.bFeederBout}
        win={f.bWin}
        dim={done && !f.bWin}
        f={f}
        big={!done}
      />
    </div>
  );
}

const HEADERS = [
  { label: "Số", center: true },
  { label: "Vòng", center: true },
  { label: "Nội dung" },
  { label: "Vận động viên" },
  { label: "Năm sinh", center: true },
  { label: "Đơn vị" },
  { label: "Giờ", center: true },
];

// Thẻ một sàn: ô "SÀN n" theo màu sàn, giờ bắt đầu / kết thúc, tiến độ, rồi bảng trận (lg+) hoặc khối dọc (dưới lg).
// `matches` là danh sách đã lọc; tiến độ và trạng thái sàn tính trên toàn bộ trận của sàn.
function ViewerMatCard({
  mat,
  matches,
  highlightLive,
  color,
}: {
  mat: IViewerMat;
  matches: IViewerMatch[];
  highlightLive: boolean;
  color: { bg: string; ink: string };
}) {
  const statuses = mat.matches.map((m) => effectiveStatus(m.status, highlightLive));
  const doneCount = statuses.filter((s) => s === "done").length;
  const hasLive = statuses.includes("live");
  const allDone = statuses.length > 0 && doneCount === statuses.length;
  // Tên sàn của BTC dạng "Sàn 1 - Buổi Chiều": ô vuông chỉ hiện "1", tên đầy đủ ở tiêu đề.
  const letter = mat.name.match(/^sàn\s*([^\s-]+)/i)?.[1] ?? mat.name;
  const pill = "border px-3 py-0.5 text-[14px] font-bold";
  const neutralPill = "border-[color:var(--sv-chip-line)] bg-[var(--sv-chip)] text-[color:var(--sv-muted)]";
  const statePill = hasLive
    ? "border-[color:var(--sv-live-pill-line)] bg-[var(--sv-live-pill-bg)] text-[color:var(--sv-red-corner)]"
    : allDone
      ? "border-[color:var(--sv-done-pill-line)] bg-[var(--sv-chip)] text-[color:var(--sv-green)]"
      : neutralPill;

  return (
    <Card
      className="sv-mat-card"
      style={{ "--sv-mat": color.bg } as React.CSSProperties}
    >
      <div className="relative flex flex-wrap items-center gap-3 border-b border-[color:var(--sv-line)] px-4 py-3 before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-[linear-gradient(90deg,var(--sv-mat),transparent_75%)] sm:flex-nowrap sm:gap-4 sm:px-5 sm:py-4">
        <div
          aria-hidden="true"
          className="flex h-[56px] w-[56px] flex-none flex-col items-center justify-center bg-[var(--sv-mat)] [clip-path:polygon(14%_0,100%_0,86%_100%,0_100%)] sm:h-[70px] sm:w-[70px]"
          style={{ color: color.ink }}
        >
          <span className="text-[11px] font-extrabold tracking-[.18em]">SÀN</span>
          <b className={cn(DISPLAY_FONT, "text-[30px] font-extrabold italic leading-[.9] sm:text-[36px]")}>{letter}</b>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={cn(DISPLAY_FONT, "text-[26px] font-extrabold uppercase leading-none tracking-[.01em] sm:text-[30px]")}>
              {mat.name}
            </h2>
            <span className={cn(pill, neutralPill)}>{matches.length} trận</span>
            <span className={cn(pill, statePill)}>{hasLive ? "Đang thi đấu" : allDone ? "Hoàn thành" : "Chờ thi đấu"}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-[color:var(--sv-muted)]">
            <span>
              Bắt đầu <b className={cn(MONO_FONT, "text-[color:var(--sv-green)]")}>{mat.start}</b>
            </span>
            <span>
              Kết thúc <b className={cn(MONO_FONT, "text-[color:var(--sv-text)]")}>{mat.end}</b>
            </span>
            <span className={MONO_FONT}>{mat.matchMin}&apos;/trận</span>
          </div>
        </div>
        <div className="w-full flex-none sm:w-[210px]" aria-label={`Tiến độ ${doneCount} trên ${statuses.length} trận`}>
          <div className="flex items-baseline justify-between text-[12px] font-bold uppercase tracking-[.06em] text-[color:var(--sv-faint)]">
            <span>Tiến độ</span>
            <b className={cn(MONO_FONT, "text-[16px] tracking-normal text-[color:var(--sv-text)]")}>
              {doneCount}/{statuses.length}
            </b>
          </div>
          <div className="mt-1.5 flex gap-[3px]">
            {statuses.map((s, i) => (
              <i
                key={i}
                className={cn(
                  "h-2.5 flex-1 -skew-x-[18deg] transition-colors duration-700",
                  s === "done" ? "bg-[var(--sv-mat)]" : s === "live" ? "sv-pulse bg-[var(--sv-live)]" : "bg-[var(--sv-chip-line)]",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {matches.length === 0 ? (
        <EmptyState title="Không có trận nào để hiển thị ở sàn này" />
      ) : (
        <>
          <div className="hidden lg:block">
            <Table minWidth={784} className="sv-table" aria-label={`Các trận ở ${mat.name}`}>
              <colgroup>
                {HEADERS.map(({ label }) => <col key={label} />)}
              </colgroup>
              <thead>
                <tr>
                  {HEADERS.map((h) => <th key={h.label} scope="col" className={h.center ? "c" : undefined}>{h.label}</th>)}
                </tr>
              </thead>
              {matches.map((m) => (
                <MatchRow key={m.id} m={m} status={effectiveStatus(m.status, highlightLive)} />
              ))}
            </Table>
          </div>
          <div className="sm:grid sm:grid-cols-2 lg:hidden">
            {matches.map((m) => (
              <MatchRowMobile key={m.id} m={m} status={effectiveStatus(m.status, highlightLive)} />
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

// memo: màn lịch vẽ lại cả cây khi đổi nền, bật/tắt tự cuộn hay poll trả về; sàn có `mat`/`matches` giữ nguyên tham
// chiếu (useMemo của màn + TanStack Query giữ object cũ khi dữ liệu không đổi) thì bỏ qua, không dựng lại các dòng trận.
export default memo(ViewerMatCard);
