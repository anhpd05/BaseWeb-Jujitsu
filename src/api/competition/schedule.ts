// competition · lịch thi đấu: bảng xếp sàn (nháp) và lịch chính thức đã công bố. Gọi BE thật (/admin/...); đổi
// snake_case của BE sang Board/ScheduleState camelCase mà các màn đang dùng.
import { competition } from "@/lib/http";
import { toLocalDateTimeOrNull } from "./wire";

/** One mat on one competition day, with its ordered match queue (match ids). */
export type BoardSlot = {
  slotId: string;
  name: string;
  day: number;
  startTime: string;
  matchMin: number;
  restMin: number;
  delayMinutes: number;
  /** null = không giới hạn số trận/sàn. */
  maxMatches: number | null;
  queue: string[];
  /** Thứ tự hiển thị của BE; sàn mới tạo chưa có, BE khóa trường này khi sàn đã bắt đầu thi đấu nên phải gửi lại nguyên giá trị. */
  displayOrder?: number;
};

export type Board = {
  days: { day: number; date: string }[];
  slots: BoardSlot[];
};

export type ScheduleState = Board & { publishedAt: string | null };

export type PublishResult = {
  ok: boolean;
  written: number;
  renumbered: number;
  /** Cảnh báo của BE sau khi chốt lịch (VĐV đấu dồn, sàn quá tải…); mock backend không gửi. */
  warnings?: string[];
};

/** Một sàn như BE trả; `queue` là hàng đợi NHÁP. */
interface ISlotResponse {
  id: number;
  name: string;
  day: number;
  /** "HH:MM". */
  start_time: string;
  match_minutes: number;
  rest_minutes: number;
  delay_minutes: number;
  max_matches: number | null;
  display_order: number;
  queue: number[];
}

/** Bảng lịch như BE trả. */
interface IScheduleResponse {
  days: { day: number; date: string }[];
  slots: ISlotResponse[];
  published_at: string | null;
}

/** Sàn gửi lên BE: `id` null khi sàn mới. */
interface ISlotBody {
  id: number | null;
  name: string;
  day: number;
  start_time: string;
  match_minutes: number;
  rest_minutes: number;
  delay_minutes: number;
  max_matches: number | null;
  display_order: number;
  queue: number[];
}

interface IBoardBody {
  days: { day: number; date: string }[];
  slots: ISlotBody[];
}

const MAX_DISPLAY_ORDER = 100;

const toState = (s: IScheduleResponse): ScheduleState => ({
  days: s.days.map((d) => ({ day: d.day, date: d.date })),
  slots: s.slots.map((x) => ({
    slotId: String(x.id),
    name: x.name,
    day: x.day,
    startTime: x.start_time,
    matchMin: x.match_minutes,
    restMin: x.rest_minutes,
    delayMinutes: x.delay_minutes,
    maxMatches: x.max_matches,
    queue: x.queue.map(String),
    displayOrder: x.display_order,
  })),
  publishedAt: toLocalDateTimeOrNull(s.published_at),
});

// Sàn đã có ở BE giữ nguyên display_order (BE khóa nó khi sàn đã thi đấu); sàn mới lấy số lớn nhất cùng ngày + 1.
function toBody(board: Board): IBoardBody {
  const next = new Map<number, number>();
  board.slots.forEach((s) => {
    if (s.displayOrder !== undefined) next.set(s.day, Math.max(next.get(s.day) ?? -1, s.displayOrder));
  });
  return {
    days: board.days.map((d) => ({ day: d.day, date: d.date })),
    slots: board.slots.map((s) => {
      let order = s.displayOrder;
      if (order === undefined) {
        order = Math.min(MAX_DISPLAY_ORDER, (next.get(s.day) ?? -1) + 1);
        next.set(s.day, order);
      }
      return {
        // Id số là sàn đã có ở BE; id do FE tự đặt ("new-…") là sàn mới.
        id: /^\d+$/.test(s.slotId) ? Number(s.slotId) : null,
        name: s.name,
        day: s.day,
        start_time: s.startTime,
        match_minutes: s.matchMin,
        rest_minutes: s.restMin,
        delay_minutes: s.delayMinutes,
        max_matches: s.maxMatches,
        display_order: order,
        queue: s.queue.map(Number),
      };
    }),
  };
}

/** The mat board as last saved (queue = nháp; lịch đã chốt nằm ở slotId/queuePosition của từng trận). */
export const getSchedule = async (eventId: string): Promise<ScheduleState> => toState(await competition.get<IScheduleResponse>(`/admin/events/${eventId}/schedule`));

/** Saves the draft board (spectators don't see it until published); trả bảng đã lưu (có id sàn thật) và cảnh báo của BE. */
export async function saveSchedule(eventId: string, board: Board): Promise<{ state: ScheduleState; warnings: string[] }> {
  const res = await competition.put<IScheduleResponse & { warnings: string[] }>(`/admin/events/${eventId}/schedule`, toBody(board));
  return { state: toState(res), warnings: res.warnings };
}

/** Saves the board, renumbers bouts in mat order and publishes the day or the whole event in one transaction. */
export const publishSchedule = (eventId: string, board: Board, scope: "day" | "all", day: number) =>
  competition.post<PublishResult>(`/admin/events/${eventId}/schedule/publish`, {
    board: toBody(board),
    scope,
    day,
  });
