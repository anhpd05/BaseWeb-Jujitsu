"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { MatchDTO, ResultInput } from "@/api/competition/matches";
import { useApiMutation } from "@/lib/query";
import { useDeskToken } from "@/lib/venue-desk";
import { VENUE_MODE } from "@/lib/venue-mode";
import * as venue from "@/api/scoring/venue";
import { breakRemaining, breakVisible, mainRemaining, medicalRemaining, mmss, scoringKey, STATUS_LABEL, takedownRemaining, tally, type LiveState } from "./model";
import { connectVenue, getJudgeSession, nowMs, useVenueStatus, type VenueRole } from "./socket";
import { useLive } from "./store";

// Venue chạy trên chính laptop (localhost): gọi kể cả khi trình duyệt báo mất mạng, không để TanStack tạm dừng query.
const ALWAYS = "always" as const;

/**
 * Chế độ venue: nối socket với vai role và nhận trạng thái trận vào useLive. Bàn cần token bàn, giám định cần phiên ghế
 * (sessionStorage); thiếu thì không nối (màn tự đưa về chỗ đăng nhập). Không bật venue thì thôi.
 */
export function useVenueSocket(role: VenueRole) {
  const deskToken = useDeskToken();
  useEffect(() => {
    if (!VENUE_MODE) return;
    const token = role === "desk" ? deskToken : role === "judge" ? getJudgeSession()?.judgeId : null;
    if ((role === "desk" || role === "judge") && !token) return;
    return connectVenue(role, token ?? null);
  }, [role, deskToken]);
}

/** Giải và các ngày venue đang giữ (chế độ venue); null khi bàn chưa chọn giải. */
export const useVenueContext = () =>
  useQuery({ queryKey: ["venue", "context"], queryFn: venue.getVenueContext, networkMode: ALWAYS, enabled: VENUE_MODE });

/**
 * Giờ hiện tại theo laptop sân (nowMs) để các màn tính giờ còn lại từ mốc, như đồng hồ mượt của MMA
 * (mma-be docs/T12/261210-dong-ho-muot-timestamp-raf.md): một vòng requestAnimationFrame chỉ chạy khi có đồng hồ đang
 * chạy, nên số đổi đúng lúc sang giây (setInterval làm giây đổi lệch tới một nhịp). `shown(now)` là chữ các đồng hồ
 * đang hiện: chỉ vẽ lại khi chữ đổi, không vẽ 60 lần mỗi giây. Tab ẩn thì rAF dừng; hiện lại thì tính lại ngay.
 */
export function useNow(active: boolean, shown: (now: number) => string) {
  const [now, setNow] = useState(nowMs);
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });
  useEffect(() => {
    if (!active) return;
    let last = "";
    let frame = 0;
    const tick = () => {
      const t = nowMs();
      const text = shownRef.current(t);
      if (text !== last) {
        last = text;
        setNow(t);
      }
      frame = requestAnimationFrame(tick);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") setNow(nowMs());
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active]);
  return now;
}

// Chữ của mọi đồng hồ trên màn ở thời điểm `now`: đồng hồ hiệp theo giây, đồng hồ phụ theo 0,1 giây (SC1 hiện số lẻ),
// kèm việc Break đã hiện chưa để màn vẽ lại đúng lúc hết khoảng chờ 5 giây.
const clockText = (l: LiveState, now: number) =>
  Math.ceil(mainRemaining(l, now)) +
  [
    takedownRemaining(l.td, now),
    breakRemaining(l.brk, now),
    medicalRemaining(l.med.red, now),
    medicalRemaining(l.med.blue, now),
    medicalRemaining(l.med.both, now),
  ]
    .map((s) => Math.ceil(s * 10))
    .join() +
  breakVisible(l, now);

/**
 * Trạng thái nạp trận của màn: `loading` khi đang nối laptop sân hoặc đang tải trận, `error` khi tải trận lỗi, `retry` tải
 * lại. Cả hai false mà chưa có trận nghĩa là sàn thật sự chưa mở trận nào.
 */
export interface IMatchGate {
  loading: boolean;
  error: boolean;
  retry: () => void;
}

/**
 * Nạp trận đang đấu theo snapshot laptop sân; chế độ giả nạp trận hiện hành vào store trước khi hiện bảng điểm.
 */
function useLiveMatchQuery() {
  const matchId = useLive((s) => s.matchId);
  const adopt = useLive((s) => s.adopt);
  const currentQuery = useQuery({
    queryKey: ["venue", "current"],
    queryFn: venue.getCurrentMatchId,
    enabled: !matchId && !VENUE_MODE,
    staleTime: Infinity,
  });
  const current = currentQuery.data;
  const id = matchId ?? current ?? null;
  const matchQuery = useQuery({
    queryKey: ["venue", "match", id],
    queryFn: () => venue.getVenueMatch(id!),
    enabled: !!id,
    networkMode: ALWAYS,
  });
  const match = matchQuery.data;
  useEffect(() => {
    if (!matchId && current && match) adopt(current, match.bout);
  }, [matchId, current, match, adopt]);
  // Chế độ venue: chưa nhận `state` đầu tiên từ laptop thì chưa biết sàn có trận hay không, không coi là "chưa có trận".
  const waitingSnapshot = useVenueStatus((s) => VENUE_MODE && (s.link !== "online" || s.outbox === null));
  const checkingCurrent = !matchId && !VENUE_MODE;
  return {
    match,
    gate: {
      // Chỉ chặn khi chưa có trận để hiện; đã có trận thì rớt socket hay refetch nền lỗi không thay bàn điều khiển bằng thẻ tải/lỗi.
      loading: !match && (waitingSnapshot || (checkingCurrent && currentQuery.isPending) || (!!id && matchQuery.isPending)),
      error: !match && ((checkingCurrent && currentQuery.isError) || (!!id && matchQuery.isError)),
      retry: () => void (checkingCurrent && currentQuery.isError ? currentQuery.refetch() : matchQuery.refetch()),
    } satisfies IMatchGate,
  };
}

/** Trạng thái tải trận và dữ liệu thi đấu trực tiếp dùng cho bàn, giám định và các màn phụ. */
export function useLiveCore() {
  const l = useLive();
  const { match, gate } = useLiveMatchQuery();
  const subRunning = l.brk.on || l.td.on || l.med.red.on || l.med.blue.on || l.med.both.on;
  const now = useNow(l.status === "RUNNING" || subRunning, (t) => clockText(l, t));
  // Vừa bấm tạm dừng: giờ venue chốt có thể nhỉnh hơn số đang hiện vì lệch đồng hồ; giữ số nhỏ hơn để số không bật
  // ngược lên (như MMA). Chỉ áp cho RUNNING → PAUSED của đúng trận, hiệp và bản dừng đó; đặt lại, chỉnh giờ, hết giờ
  // hiện đúng số venue gửi.
  const clockKey = `${l.matchId}:${l.timerRound ?? l.round}`;
  const lastRun = useRef<{ key: string; shown: number; stoppedRem?: number } | null>(null);
  const core = deriveCore(l, match, now);
  const run = lastRun.current;
  if (l.status === "RUNNING") lastRun.current = { key: clockKey, shown: core.remaining };
  else if (l.status === "PAUSED" && run?.key === clockKey && (run.stoppedRem ?? l.rem) === l.rem) {
    run.stoppedRem = l.rem;
    if (run.shown < core.remaining) {
      core.remaining = run.shown;
      core.clock = mmss(run.shown);
    }
  } else lastRun.current = null;
  return { l, gate, ...core };
}

export function deriveCore(l: LiveState, m: MatchDTO | undefined, now: number) {
  const rem = mainRemaining(l, now);
  const low = rem <= 30 && l.status === "RUNNING";
  return {
    now,
    match: m,
    red: m?.red ?? {
      name: "—",
      unit: "",
      unitShort: "",
      unitId: null,
      year: "",
      known: false,
      state: "" as const,
    },
    blue: m?.blue ?? {
      name: "—",
      unit: "",
      unitShort: "",
      unitId: null,
      year: "",
      known: false,
      state: "" as const,
    },
    category: m?.categoryName ?? "—",
    bout: m ? `#${m.bout}` : "",
    slot: m?.slotName ?? "",
    /** Hiệp của đồng hồ (venue: có thể đi trước hiệp đang chấm khi bàn chưa duyệt). */
    roundLabel: l.ot ? "Hiệp phụ (OT)" : `Hiệp ${l.timerRound ?? l.round}`,
    /** Hiệp giám định đang chấm và khóa của nó trong `rounds`. */
    scoringLabel: l.ot ? "Hiệp phụ (OT)" : `Hiệp ${l.round}`,
    scoringKey: scoringKey(l),
    remaining: rem,
    clock: mmss(rem),
    statusLabel: STATUS_LABEL[l.status],
    low,
    ...tally(l),
  };
}

/** Bàn tạo PIN cho một máy giám định mới (chế độ venue). */
export const useCreatePin = () => useApiMutation((_: void) => venue.createPin(), { networkMode: ALWAYS });

/** Bàn bấm "Gửi lại" khi hàng lệnh lên cloud bị dừng (chế độ venue); badge đổi theo `state` venue phát sau đó. */
export const useRetryOutbox = () => useApiMutation((_: void) => venue.retryOutbox(), { networkMode: ALWAYS });

/** Bàn bấm "Đã xem" cảnh báo lệnh venue đã bỏ (chế độ venue); cảnh báo biến mất theo `state` venue phát sau đó. */
export const useClearOutboxWarning = () => useApiMutation((_: void) => venue.clearOutboxWarning(), { networkMode: ALWAYS });

/** The head judge takes a match onto the mat (venue → writer → S1a match.start). Caller keeps one openId per attempt. */
export const useLiveStart = () =>
  useApiMutation((v: { matchId: string; openId: string }) => venue.openMatch(v.matchId, v.openId), {
    invalidate: [["matches"], ["venue"]],
    networkMode: ALWAYS,
  });

/** Bàn chọn giải ("Tải lịch"): venue kéo lịch mọi ngày từ cloud; xong thì tải lại giải, ngày, thẻ sàn. */
export const useSwitchEvent = () => {
  const qc = useQueryClient();
  return useApiMutation(
    async (eventId: string) => {
      const context = await venue.switchEvent(eventId);
      // Ghi giải mới vào cache trước khi màn đặt lại ô chọn: không có nhịp nào ô hiện giải cũ trong lúc chờ tải lại.
      qc.setQueryData(["venue", "context"], context);
      return context;
    },
    {
      success: (_, context) => `Đã tải lịch ${context.eventName}: ${context.days.length} ngày.`,
      invalidate: [["venue"]],
      networkMode: ALWAYS,
    },
  );
};

/** Bàn rời sàn khi trận vừa mở chưa duyệt hiệp; venue phát `state` không còn trận. */
export const useLeaveMatch = () =>
  useApiMutation((matchId: string) => venue.leaveMatch(matchId), { invalidate: [["venue"]], networkMode: ALWAYS });

/** Tải thẻ sàn theo giải và ngày đã chọn; không gửi yêu cầu khi chưa có mã giải. */
export const useMatCards = (eventId: string, day: number) =>
  useQuery({
    queryKey: ["venue", "mats", eventId, day],
    queryFn: () => venue.listMatCards(eventId, day),
    enabled: !!eventId,
    networkMode: ALWAYS,
  });

/**
 * Closes the match with its official result (writer → E1 match.finished → competition advances the bracket) and
 * opens the next match of the mat. Resolves with that next match (or null) so the caller can load it onto the clock.
 */
export const useEndMatch = () =>
  useApiMutation(async (v: { matchId: string; input: ResultInput }) => (await venue.finishMatch(v.matchId, v.input)).next, {
    success: (_, next) => (next ? `Đã kết thúc trận. Chuyển sang trận #${next.bout}.` : "Đã kết thúc trận. Hết hàng đợi."),
    networkMode: ALWAYS,
  });

export const useNextInQueue = (matchId: string | null) =>
  useQuery({
    queryKey: ["venue", "next", matchId],
    queryFn: () => venue.getNextInQueue(matchId!),
    enabled: !!matchId,
    networkMode: ALWAYS,
  });
