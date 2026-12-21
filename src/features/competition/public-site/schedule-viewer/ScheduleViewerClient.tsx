"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button, Card, EmptyState, ErrorState, FilterBar, FilterItem, Icon, SearchInput, Select } from "@/components/ui";
import { ApiError } from "@/lib/http";
import { cn } from "@/lib/cn";
import { PUBLIC_PAGES, PublicEventNotice, PublicHero, PublicLoading, PublicNotice, PublicPage, withEvent } from "../components/PublicFrame";
import { usePublicSchedule, useResolvedPublicEvent } from "../hooks";
import { mapPublicSchedule } from "./map-schedule";
import { SCHEDULE_BRAND as brand } from "./schedule-brand";
import type { ISpotlightMatch, IViewerKpis, IViewerMatch, ViewerTheme } from "./viewer-types";
import ViewerHero from "./ViewerHero";
import ViewerMatCard, { DISPLAY_FONT, MONO_FONT, StatusChip, effectiveStatus } from "./ViewerMatCard";

// Lưu lựa chọn nền xanh/trắng trên máy người xem; đọc trong effect để HTML server và client khớp nhau.
const THEME_KEY = "lich-thi-dau-theme";
// Màn công khai luôn nổi bật trận đang đấu (MMA có cờ tắt cho màn nhúng, ở đây không có).
const HIGHLIGHT_LIVE = true;

// Id của tab ngày và vùng nội dung của nó, để tab trỏ tới vùng bằng aria-controls và vùng gọi lại tên tab.
const dayTabId = (i: number) => `sv-day-tab-${i}`;
const DAY_PANEL_ID = "sv-day-panel";

// Class gốc của Viewer: nền trắng gắn thêm theme-dai-hoi-light để token vai trò (--ground, --ink…) của cây con đổi theo.
const viewerRootClass = (theme: ViewerTheme) =>
  cn("sv-root min-h-dvh bg-[var(--sv-page)] font-sans text-[color:var(--sv-text)]", theme === "light" && "theme-dai-hoi-light");

// /lich-thi-dau?eventId=… · lịch thi đấu công khai theo sàn, bố cục màn Viewer của MMA. Link không có eventId thì lấy giải
// công khai đầu tiên; dữ liệu tự làm mới 5 giây (dừng khi tab ẩn), lỗi mạng giữa chừng thì giữ dữ liệu cũ.
export function ScheduleViewerClient() {
  const eventId = useSearchParams().get("eventId");
  const resolved = useResolvedPublicEvent(eventId);
  const scheduleQuery = usePublicSchedule(resolved.event?.id ?? "");
  const mapped = useMemo(() => (scheduleQuery.data ? mapPublicSchedule(scheduleQuery.data) : null), [scheduleQuery.data]);
  const days = useMemo(() => mapped?.days ?? [], [mapped]);

  const [dayIndex, setDayIndex] = useState(0);
  const [discipline, setDiscipline] = useState("all");
  const [weight, setWeight] = useState("all");
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<ViewerTheme>("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") setTheme(saved);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem(THEME_KEY, next);
  };

  const hasData = days.length > 0;
  const di = hasData ? Math.min(dayIndex, days.length - 1) : 0;
  const day = hasData ? days[di] : null;

  // Tự cuộn tới trận đang diễn ra (màn phòng chờ). Chỉ cuộn khi danh sách trận live đổi, không cuộn lại mỗi nhịp poll:
  // người xem đang kéo xem trận khác sẽ không bị giật về.
  const [autoFollow, setAutoFollow] = useState(true);
  const liveKey = useMemo(
    () =>
      days
        .flatMap((d) => d.mats.flatMap((mat) => mat.matches))
        .filter((m) => m.status === "live")
        .map((m) => m.id)
        .join(","),
    [days],
  );
  // Key live đã cuộn tới: ref vì đổi nó không cần render.
  const followedKey = useRef("");

  useEffect(() => {
    if (!autoFollow) return;
    if (!liveKey) {
      // Nghỉ giữa 2 trận: quên trận đã cuộn, để BTC lỡ tắt/bật lại đúng trận đó vẫn cuộn về.
      followedKey.current = "";
      return;
    }
    if (followedKey.current === liveKey) return;

    // Trận live ở ngày khác tab đang xem: nhảy tab trước, effect chạy lại sau khi `di` đổi rồi mới cuộn.
    const liveDay = days.findIndex((d) => d.mats.some((mat) => mat.matches.some((m) => m.status === "live")));
    if (liveDay >= 0 && liveDay !== di) {
      setDayIndex(liveDay);
      return;
    }

    const t = setTimeout(() => {
      // Bảng (lg+) và khối dọc (dưới lg) cùng render, ẩn nhau bằng CSS: lọc offsetParent để lấy phần tử đang hiện.
      const el = [...document.querySelectorAll<HTMLElement>("[data-live]")].find((n) => n.offsetParent !== null);
      if (!el) return; // bộ lọc đang ẩn trận live → thử lại ở nhịp poll sau
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      followedKey.current = liveKey;
    }, 150);
    return () => clearTimeout(t);
  }, [autoFollow, liveKey, days, di]);

  // Lựa chọn Nội dung / Hạng cân tính theo ngày đang xem.
  const { discOptions, weightOptions } = useMemo(() => {
    const dset = new Set<string>();
    const wset = new Set<string>();
    (day?.mats ?? []).forEach((mat) =>
      mat.matches.forEach((m) => {
        dset.add(m.disc);
        wset.add(m.weight);
      }),
    );
    return { discOptions: [...dset], weightOptions: [...wset].sort((a, b) => parseInt(a) - parseInt(b)) };
  }, [day]);
  // Lựa chọn của ngày trước mà ngày này không có thì coi như "Tất cả", để ô chọn và bảng không lệch nhau.
  const disc = discOptions.includes(discipline) ? discipline : "all";
  const wgt = weightOptions.includes(weight) ? weight : "all";

  // Trận còn lại sau bộ lọc, theo từng sàn, và tổng số.
  const { mats, total } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pass = (m: IViewerMatch) =>
      (disc === "all" || m.disc === disc) &&
      (wgt === "all" || m.weight === wgt) &&
      (!q || m.aN.toLowerCase().includes(q) || m.bN.toLowerCase().includes(q));
    let count = 0;
    const list = (day?.mats ?? []).map((mat) => {
      const filtered = mat.matches.filter(pass);
      count += filtered.length;
      return { mat, filtered };
    });
    return { mats: list, total: count };
  }, [day, disc, wgt, query]);

  // KPI và khung nổi bật tính trên cả ngày, không theo bộ lọc: đang lọc hạng cân khác vẫn phải thấy trận đang đấu.
  const { kpis, spotlight } = useMemo(() => {
    const flat = (day?.mats ?? []).flatMap((mat) =>
      mat.matches.map((m) => ({ match: m, matName: mat.name, status: effectiveStatus(m.status, HIGHLIGHT_LIVE) })),
    );
    const count = (s: string) => flat.filter((x) => x.status === s).length;
    const k: IViewerKpis = { total: flat.length, done: count("done"), live: count("live"), upcoming: count("upcoming") };
    const live = flat.find((x) => x.status === "live");
    const pick = live ?? flat.find((x) => x.status === "upcoming");
    const spot: ISpotlightMatch | null = pick ? { match: pick.match, matName: pick.matName, isLive: !!live } : null;
    return { kpis: k, spotlight: spot };
  }, [day]);

  const eventName = mapped?.eventName || resolved.event?.name || "";
  // Tên giải trùng dòng tên giải của bộ nhận diện (ngay bên dưới) thì nhãn chỉ còn "Ban tổ chức", khỏi lặp và bị cắt "…".
  const orgLabel =
    eventName && !eventName.startsWith(brand.gamesName.main) ? `Ban tổ chức · ${eventName}` : "Ban tổ chức";
  const rootClass = viewerRootClass(theme);

  // Trạng thái thay cho lịch: đang tải, lỗi tải, không có giải, chưa công bố, chưa có trận; đều nằm trong khung công khai
  // chung (thanh đầu + hero) và có lối đi tiếp. 404 lúc đang xem (BTC vừa ẩn giải) cũng thay lịch cũ; lỗi khác giữa chừng
  // thì giữ lịch cũ.
  const scheduleNotFound = scheduleQuery.error instanceof ApiError && scheduleQuery.error.kind === "notFound";
  if (!hasData || mapped?.notPublished || scheduleNotFound) {
    const { event } = resolved;
    let body: ReactNode;
    if (!event) {
      body = <PublicEventNotice page="lich" state={resolved} />;
    } else if (scheduleNotFound) {
      body = (
        <PublicNotice
          page="lich"
          title="Không tìm thấy giải"
          actions={
            eventId ? (
              <Button variant="primary" href={PUBLIC_PAGES.lich.path}>Xem giải khác</Button>
            ) : (
              <Button variant="primary" icon="refresh" onClick={() => void scheduleQuery.refetch()}>Thử lại</Button>
            )
          }
        >
          Giải không tồn tại hoặc không còn công khai.
        </PublicNotice>
      );
    } else if (scheduleQuery.isError) {
      body = (
        <>
          <PublicHero title={PUBLIC_PAGES.lich.label} event={event} />
          <div className="pub-wrap pb-body">
            <ErrorState what="lịch thi đấu" onRetry={() => void scheduleQuery.refetch()} />
          </div>
        </>
      );
    } else if (!mapped) {
      body = <PublicLoading page="lich" event={event} />;
    } else {
      body = (
        <PublicNotice
          page="lich"
          event={event}
          title={mapped.notPublished ? "Lịch thi đấu chưa được công bố" : "Chưa có trận nào trong lịch thi đấu"}
          actions={
            <Button variant="primary" href={withEvent(PUBLIC_PAGES.bd.path, event.id)}>
              Xem bảng đấu
            </Button>
          }
        >
          {mapped.notPublished ? "Lịch hiện ở đây khi Ban tổ chức công bố." : "Các trận hiện ở đây khi Ban tổ chức xếp lịch."}
        </PublicNotice>
      );
    }
    return (
      <PublicPage page="lich" eventId={eventId} className={rootClass} theme={theme}>
        {body}
      </PublicPage>
    );
  }

  // Tab ngày theo mẫu tablist: Tab vào tab đang chọn, mũi tên và Home/End đổi ngày.
  const onDayKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = ({ ArrowRight: di + 1, ArrowLeft: di - 1, Home: 0, End: days.length - 1 } as Record<string, number>)[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const next = (target + days.length) % days.length;
    setDayIndex(next);
    document.getElementById(dayTabId(next))?.focus();
  };

  const summary = `${day!.label} · ${day!.date} · ${day!.mats.length} sàn · ${total} trận`;
  const wrap = "mx-auto w-full max-w-[1760px] px-3 sm:px-5 2xl:max-w-[2200px]";

  return (
    <PublicPage page="lich" eventId={eventId} className={rootClass} theme={theme}>
      <ViewerHero
        brand={brand}
        orgLabel={orgLabel}
        summary={summary}
        kpis={kpis}
        spotlight={spotlight}
        autoFollow={autoFollow}
        onToggleFollow={() => {
          const next = !autoFollow;
          // Bật lại → quên trận đã cuộn để effect cuộn ngay.
          if (next) followedKey.current = "";
          setAutoFollow(next);
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Giờ trong lịch chỉ là dự kiến theo thứ tự trận; đặt trên tab ngày để người xem đọc trước khi tra giờ trận. */}
      <div className={wrap}>
        <div className="mt-4 flex items-start gap-3 border border-[color:var(--sv-notice-line)] bg-[var(--sv-notice-bg)] px-3.5 py-3 text-[14px] leading-[1.55] text-[color:var(--sv-notice-text)] sm:mt-6 sm:px-5 sm:py-3.5 sm:text-[16px] sm:leading-[1.6]">
          <Icon name="info" size={18} className="mt-0.5" />
          <p>
            <b>Thời gian chỉ mang tính dự kiến.</b> Trận có thể diễn ra sớm hoặc muộn hơn lịch. Vận động viên và huấn luyện viên
            theo dõi trạng thái <StatusChip status="live" /> cùng kết quả thắng/thua để chủ động chuẩn bị vào sàn.
          </p>
        </div>
      </div>

      {/* Thanh ngày + bộ lọc dính đầu trang khi cuộn (từ md). Điện thoại cuộn theo trang: 3 hàng bộ lọc dính lại chiếm
          1/5 màn hình; không dính thì không có gì phía sau để làm mờ, nên blur cũng chỉ từ md. */}
      <div className="z-20 mt-4 border-b border-[color:var(--sv-line)] bg-[color-mix(in_srgb,var(--sv-page)_88%,transparent)] md:sticky md:top-0 md:backdrop-blur-md">
        <div className={cn(wrap, "flex flex-wrap items-center gap-x-5 gap-y-2 py-3")}>
          <div
            role="tablist"
            aria-label="Ngày thi đấu"
            onKeyDown={onDayKey}
            className="flex w-full max-w-full gap-2 overflow-x-auto [scrollbar-width:none] sm:w-auto [&::-webkit-scrollbar]:hidden"
          >
            {days.map((d, i) => {
              const active = i === di;
              const dayLive = d.mats.some((mat) =>
                mat.matches.some((m) => effectiveStatus(m.status, HIGHLIGHT_LIVE) === "live"),
              );
              return (
                <button
                  key={d.label}
                  id={dayTabId(i)}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={DAY_PANEL_ID}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setDayIndex(i)}
                  className={cn(
                    // Điện thoại: các tab chia đều bề ngang để 3 ngày vừa khung 320px; từ sm giữ bề rộng cố định như MMA.
                    "relative flex min-h-14 min-w-[88px] flex-1 cursor-pointer flex-col items-start justify-center border px-2.5 py-2 text-left transition-colors sm:min-w-[116px] sm:flex-none sm:px-4",
                    active
                      ? "border-transparent bg-gradient-to-br from-[var(--sv-hero-1)] to-[var(--sv-hero-2)] text-white shadow-[0_10px_24px_-14px_var(--sv-hero-1)]"
                      : "border-[color:var(--sv-line-strong)] bg-[var(--sv-surface)] text-[color:var(--sv-muted)] hover:border-[color:var(--sv-focus)] hover:text-[color:var(--sv-text)]",
                  )}
                >
                  {dayLive && (
                    <>
                      <span aria-hidden="true" className="sv-pulse absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--sv-live)]" />
                      <span className="sr-only">Có trận đang diễn ra</span>
                    </>
                  )}
                  <span className={cn(DISPLAY_FONT, "text-[17px] font-extrabold uppercase tracking-[.04em] sm:text-[19px]")}>
                    {d.label}
                  </span>
                  <span className={cn(MONO_FONT, "text-[12px] sm:text-[13px]")}>{d.date}</span>
                  {active && <span className="absolute inset-x-2.5 bottom-0 h-[3px]" style={{ background: brand.stripe }} />}
                </button>
              );
            })}
          </div>

          <Button variant="ghost" size="sm" icon="file" className="sv-print" onClick={() => window.print()}>
            In lịch
          </Button>

          <div className="sv-filters">
            <FilterBar>
              <FilterItem label="Nội dung">
                <Select
                  aria-label="Nội dung"
                  value={disc}
                  onChange={(e) => setDiscipline(e.target.value)}
                  options={[{ value: "all", label: "Tất cả nội dung" }, ...discOptions.map((o) => ({ value: o, label: o }))]}
                />
              </FilterItem>
              <FilterItem label="Hạng cân">
                <Select
                  aria-label="Hạng cân"
                  value={wgt}
                  onChange={(e) => setWeight(e.target.value)}
                  options={[{ value: "all", label: "Mọi hạng cân" }, ...weightOptions.map((o) => ({ value: o, label: o }))]}
                />
              </FilterItem>
              <FilterItem label="Vận động viên" width="lg">
                <SearchInput type="search" aria-label="Tìm tên vận động viên" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tên vận động viên…" />
              </FilterItem>
            </FilterBar>
          </div>
        </div>
      </div>

      {/* minmax(min(100%,800px),1fr): bảng chữ to cần ~784px; laptop 1440–1600 là 1 cột, màn chiếu 1920 trở lên 2 cột. */}
      <div className={cn(wrap, "pb-10 sm:pb-12")} role="tabpanel" id={DAY_PANEL_ID} aria-labelledby={dayTabId(di)}>
        <div className="mt-6 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,800px),1fr))] sm:gap-6">
          {total === 0 && (disc !== "all" || wgt !== "all" || query.trim()) ? (
            <Card>
              <EmptyState title={query.trim() ? `Không có trận nào khớp “${query.trim()}”` : "Không có trận nào khớp bộ lọc"}>
                <Button variant="ghost" onClick={() => { setDiscipline("all"); setWeight("all"); setQuery(""); }}>
                  Xóa bộ lọc
                </Button>
              </EmptyState>
            </Card>
          ) : mats.map(({ mat, filtered }, i) => (
            <ViewerMatCard
              key={mat.id}
              mat={mat}
              matches={filtered}
              highlightLive={HIGHLIGHT_LIVE}
              color={brand.matColors[i % brand.matColors.length]}
            />
          ))}
        </div>

        <div className="mt-8 text-center text-[14px] text-[color:var(--sv-faint)]">
          <div className="mx-auto mb-3 h-1 w-[120px]" style={{ background: brand.stripe }} />
          Danh sách do Ban tổ chức công bố
        </div>
      </div>
    </PublicPage>
  );
}
