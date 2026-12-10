import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Eye, LocateFixed, SunMoon } from "lucide-react";
import { cn } from "@/lib/cn";
import type { IScheduleBrand } from "./schedule-brand";
import type { ISpotlightMatch, IViewerKpis, ViewerTheme } from "./viewer-types";
import { feederText, pad } from "./viewer-utils";
import ViewerRibbons from "./ViewerRibbons";
import { DISPLAY_FONT, MONO_FONT, StatusChip } from "./ViewerMatCard";

// three.js nặng: nạp chunk riêng ở client sau khi trang đã có chữ; SSR bỏ qua vì canvas WebGL không có nghĩa trên server.
const ViewerHeroFx = dynamic(() => import("./ViewerHeroFx"), { ssr: false });

// Chỉ mount hiệu ứng WebGL khi trình duyệt rảnh (sau hydrate danh sách trận), để không chặn luồng chính lúc mới vào trang.
function IdleHeroFx() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(() => setReady(true), 2000); // Safari chưa có requestIdleCallback
    return () => clearTimeout(t);
  }, []);
  return ready ? <ViewerHeroFx /> : null;
}

// Hiện dần lần lượt khi mở trang; --sv-i là thứ tự để giãn nhịp.
const rise = (i: number) => ({ "--sv-i": i }) as React.CSSProperties;

// Nút trong băng hero: khung chung; màu tách riêng vì cn của repo không cho class sau đè class trước.
// backdrop-blur chỉ từ md: trên điện thoại nền kính đã đậm hơn (--sv-glass), mà blur phải vẽ lại mỗi khung hình nền
// động phía sau, đắt nhất trên máy yếu.
const TOOL_BTN =
  "min-h-11 items-center gap-2 border px-4 text-[13px] font-bold text-white transition-colors md:backdrop-blur-sm";
// Nền tối mờ để chữ vẫn đọc được khi dải lụa chạy phía sau.
const TOOL_IDLE =
  "border-white/25 bg-[var(--sv-glass-btn)] hover:border-white/40 hover:bg-[var(--sv-glass-btn-hover)]";
const GLASS = "border border-white/15 bg-[var(--sv-glass)] md:bg-[var(--sv-glass-md)] md:backdrop-blur-md";

// Một góc ở khung nổi bật: nhãn góc, tên (chưa có người thì "Thắng trận x"), đơn vị, vạch màu góc.
function Fighter({ side, name, unit, feeder }: { side: "red" | "blue"; name: string; unit: string; feeder: number | null }) {
  const red = side === "red";
  return (
    <div className={cn("min-w-0", !red && "md:text-right")}>
      <div
        className={cn(
          "text-[13px] font-extrabold uppercase tracking-[.14em]",
          red ? "text-[color:var(--sv-hero-red)]" : "text-[color:var(--sv-hero-blue)]",
        )}
      >
        {red ? "Góc đỏ" : "Góc xanh"}
      </div>
      <div className={cn(DISPLAY_FONT, "mt-1 text-[26px] font-extrabold leading-tight lg:text-[34px]")}>
        {name || <span className="italic opacity-70">{feederText(feeder)}</span>}
      </div>
      <div className="mt-1 min-h-6 text-[15px] text-white/80">
        {name && unit && (
          <>
            Đơn vị <b className={MONO_FONT}>{unit}</b>
          </>
        )}
      </div>
      <div
        className={cn(
          "mt-3 h-1",
          red
            ? "bg-gradient-to-r from-[var(--brand-red)] to-transparent"
            : "bg-gradient-to-r from-[var(--sv-hero-blue-bar)] to-transparent md:bg-gradient-to-l",
        )}
      />
    </div>
  );
}

// Khung trận nổi bật: trận đang đấu, không có thì trận kế tiếp; không còn trận thì một dòng báo ngày trống hoặc đã xong.
function Spotlight({ spot, emptyDay }: { spot: ISpotlightMatch | null; emptyDay: boolean }) {
  if (!spot) {
    return (
      <div className="p-5 font-semibold text-white/85">
        {emptyDay ? "Chưa có trận nào trong ngày." : "Đã hoàn thành các trận trong ngày."}
      </div>
    );
  }
  const m = spot.match;
  // Wrapper có key ở chỗ gọi: đổi trận nổi bật thì khối này dựng lại và chạy chuyển cảnh; poll cùng trận thì không nháy.
  return (
    <div className="sv-swap">
      <div className="flex flex-wrap items-center gap-3 px-5 pt-4">
        {spot.isLive ? (
          <StatusChip status="live" />
        ) : (
          <span className="border border-[color:var(--sv-next-line)] bg-[var(--sv-next-bg)] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[.06em] text-[color:var(--sv-next-text)]">
            Trận kế tiếp
          </span>
        )}
        <span className="text-[15px] text-white/85">
          <b className="text-white">{spot.matName}</b> · Trận {m.no ?? "–"} · {m.round} · {m.disc} {m.gender} {m.weight}
        </span>
        <span className={cn(MONO_FONT, "ml-auto text-[22px] font-semibold")}>{m.time}</span>
      </div>
      <div className="grid grid-cols-1 items-center gap-2 px-5 pb-5 pt-4 md:grid-cols-[1fr_auto_1fr] md:gap-4">
        <Fighter side="red" name={m.aN} unit={m.aU} feeder={m.aFeederBout} />
        <div aria-hidden="true" className={cn(DISPLAY_FONT, "text-[18px] font-extrabold italic text-[var(--sv-yellow)] md:text-[26px]")}>
          VS
        </div>
        <Fighter side="blue" name={m.bN} unit={m.bU} feeder={m.bFeederBout} />
      </div>
    </div>
  );
}

// Đồng hồ ở băng hero: giữ state giây trong component riêng để mỗi nhịp chỉ vẽ lại chữ giờ, không vẽ lại cả màn lịch
// (hàng trăm trận). Rỗng lúc render server để HTML server và client khớp nhau.
function HeroClock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNow(`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return <span className={cn(MONO_FONT, "text-[20px] font-semibold")}>{now}</span>;
}

// Băng hero của màn lịch: logo, tên giải, đồng hồ, nút tự cuộn và đổi nền, tiêu đề, 4 KPI, khung trận nổi bật.
export default function ViewerHero({
  brand,
  orgLabel,
  summary,
  kpis,
  spotlight,
  autoFollow,
  onToggleFollow,
  theme,
  onToggleTheme,
}: {
  brand: IScheduleBrand;
  orgLabel: string;
  summary: string;
  kpis: IViewerKpis;
  spotlight: ISpotlightMatch | null;
  autoFollow: boolean;
  onToggleFollow: () => void;
  theme: ViewerTheme;
  onToggleTheme: () => void;
}) {
  const kpiItems = [
    { label: "Tổng trận", value: kpis.total, color: "var(--white)" },
    { label: "Đã xong", value: kpis.done, color: "var(--sv-green)" },
    { label: "Đang diễn ra", value: kpis.live, color: "var(--sv-live)" },
    { label: "Sắp tới", value: kpis.upcoming, color: "var(--sv-cyan)" },
  ];

  return (
    <header className="sv-hero relative overflow-hidden text-white">
      <div className="h-[5px]" style={{ background: brand.stripe }} />
      <ViewerRibbons />
      <IdleHeroFx />

      <div className="relative mx-auto w-full max-w-[1760px] px-3 pb-6 pt-5 sm:px-5 2xl:max-w-[2200px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            {/* Nền trắng giữ logo đúng màu gốc: logo chữ xanh đậm đặt thẳng lên nền xanh thì không đọc được. */}
            <div className="flex flex-none items-center bg-white px-1.5 py-1 shadow-[var(--sv-logo-shadow)] sm:px-2.5 sm:py-1.5">
              <img {...brand.logo} className="hidden h-[72px] w-auto md:block" />
              <img {...brand.emblem} className="h-11 w-auto md:hidden" />
            </div>
            <div className="min-w-0">
              <div className={cn(DISPLAY_FONT, "truncate text-[11px] font-bold uppercase tracking-[.14em] text-white/80 sm:text-[12px]")}>
                {orgLabel}
              </div>
              <div className={cn(DISPLAY_FONT, "text-[14px] font-extrabold uppercase tracking-[.02em] sm:text-[17px]")}>
                {brand.gamesName.main}
                <span className="mx-2 text-white/50">·</span>
                <span className="text-[var(--sv-yellow)]">{brand.gamesName.accent}</span>
              </div>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
            <div className={cn(GLASS, "flex min-h-11 flex-1 items-center justify-center gap-2 px-4 md:flex-none")}>
              <span className="h-2 w-2 rounded-full bg-[var(--sv-green)] shadow-[0_0_0_4px_var(--sv-clock-ring)]" />
              <span className="hidden text-[11px] font-bold uppercase tracking-[.12em] text-white/70 sm:inline">Cập nhật</span>
              <HeroClock />
            </div>
            {/* Mặc định bật cho màn phòng chờ; khán giả muốn tự kéo xem trận khác thì tắt. */}
            <button
              type="button"
              onClick={onToggleFollow}
              aria-pressed={autoFollow}
              aria-label="Tự cuộn tới trận đang diễn ra"
              title="Tự cuộn màn hình tới trận đang diễn ra"
              className={cn(
                TOOL_BTN,
                "inline-flex cursor-pointer",
                autoFollow ? "border-[color:var(--sv-live-solid)] bg-[var(--sv-live-solid)]" : TOOL_IDLE,
              )}
            >
              <LocateFixed className="h-4 w-4" />
              <span className="hidden sm:inline">Tự cuộn tới trận live</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              title="Đổi nền xanh / nền trắng"
              className={cn(TOOL_BTN, TOOL_IDLE, "inline-flex cursor-pointer")}
            >
              <SunMoon className="h-4 w-4" />
              {theme === "dark" ? "Nền trắng" : "Nền xanh"}
            </button>
            <span className={cn(TOOL_BTN, "hidden border-dashed border-white/25 lg:inline-flex")}>
              <Eye className="h-4 w-4" />
              Chế độ xem
            </span>
          </div>
        </div>

        {/* Điện thoại: khoảng cách và ô KPI gọn hơn để tab ngày và lịch lên sớm trong màn đầu. */}
        <div className="mt-4 grid items-end gap-4 sm:mt-5 sm:gap-5 md:mt-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] xl:gap-8">
          <div>
            <h1
              className={cn(
                DISPLAY_FONT,
                "sv-rise-title text-[42px] font-extrabold uppercase italic leading-[.92] tracking-[-.01em] [text-shadow:var(--sv-title-shadow)] lg:text-[64px] 2xl:text-[74px]",
              )}
            >
              Lịch{" "}
              {/* pr: chữ nghiêng tràn ra ngoài hộp span mà bg-clip-text chỉ tô trong hộp; không đệm thì nét cuối bị cắt. */}
              <span className="sv-shine bg-clip-text pr-[.12em] text-transparent">thi đấu</span>
            </h1>
            <div style={rise(1)} className="sv-rise mt-3 text-[16px] text-white/90 sm:mt-5 sm:text-[19px]">
              {summary}
            </div>
            <div className="mt-4 grid max-w-[680px] grid-cols-4 gap-1.5 sm:mt-5 sm:gap-2.5">
              {kpiItems.map((k, i) => (
                <div key={k.label} style={rise(2 + i)} className={cn(GLASS, "sv-rise relative overflow-hidden px-2.5 py-2 sm:px-4 sm:py-3")}>
                  <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: k.color }} />
                  <div className={cn(DISPLAY_FONT, "text-[26px] font-extrabold leading-none tabular-nums sm:text-[36px]")}>
                    {/* key theo giá trị: số đổi sau nhịp poll thì lật lên, báo bảng vừa cập nhật. */}
                    <span key={k.value} className="sv-tick inline-block">
                      {k.value}
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] font-bold uppercase leading-tight tracking-[.04em] text-white/80 sm:mt-1.5 sm:text-[13px] sm:tracking-[.08em]">
                    {k.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <section
            aria-live="polite"
            aria-label="Trận đang diễn ra"
            style={rise(3)}
            className="sv-rise relative overflow-hidden border border-white/20 shadow-[var(--sv-spot-shadow)] [background:var(--sv-spot-bg)] before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-gradient-to-r before:from-[var(--sv-live)] before:via-[var(--sv-live-2)] before:to-[var(--sv-yellow)] md:backdrop-blur-md"
          >
            <Spotlight
              key={spotlight ? `${spotlight.match.id}-${spotlight.isLive}` : "none"}
              spot={spotlight}
              emptyDay={kpis.total === 0}
            />
          </section>
        </div>
      </div>
    </header>
  );
}
