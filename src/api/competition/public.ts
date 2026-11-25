// competition · dữ liệu công khai cho khán giả (lịch, sơ đồ, kết quả). Không cần đăng nhập; nginx cache 5 s
// các GET này (báo cáo kiến trúc, mục 3.1, 4.8), nên kết quả công khai có thể trễ tối đa ≈ 6 s.
import { ApiError, competition } from "@/lib/http";
import type { BracketDTO } from "./brackets";
import { toCategorySummary, type CategorySummary, type ICategoryResponse } from "./categories";
import { toEventSummary, type EventSummary, type IEventResponse } from "./events";
import type { MatchDTO } from "./matches";
import type { ScheduleState } from "./schedule";

export type PublicEvent = {
  id: string;
  name: string;
  locationName: string;
  startTime: string;
  schedulePublishedAt: string | null;
};

export type PublicMedalist = { name: string; unit: string; year: string };

export type PublicCategoryResult = {
  categoryId: string;
  name: string;
  kg: number | null;
  hasResult: boolean;
  /** Team categories: medals cannot be computed yet. */
  unsupported: boolean;
  gold: PublicMedalist[];
  silver: PublicMedalist[];
  bronze: PublicMedalist[];
};

export type PublicResults = {
  groups: { title: string; categories: PublicCategoryResult[] }[];
  medalCount: number;
  finished: number;
  categoryCount: number;
  tally: {
    rank: number;
    name: string;
    shortName: string;
    color: string;
    gold: number;
    silver: number;
    bronze: number;
    total: number;
  }[];
  /** One line per finished category, for the "new result" ticker. */
  headlines: string[];
};

const pub = { anonymous: true } as const;

/** Events shown to the public (not hidden by BTC). */
export const listPublicEvents = (): Promise<EventSummary[]> =>
  competition.get<IEventResponse[]>("/public/events", undefined, pub).then((events) => events.map(toEventSummary));

/** null when the id is unknown or hidden (BE trả 404 cho cả hai, không lộ giải ẩn có tồn tại). */
export async function getPublicEvent(eventId: string): Promise<PublicEvent | null> {
  try {
    const event = toEventSummary(await competition.get<IEventResponse>(`/public/events/${eventId}`, undefined, pub));
    return {
      id: event.id,
      name: event.name,
      locationName: event.locationName,
      startTime: event.startTime,
      schedulePublishedAt: event.schedulePublishedAt,
    };
  } catch (error) {
    if (error instanceof ApiError && error.kind === "notFound") return null;
    throw error;
  }
}

/** The published schedule (empty board until BTC publishes). */
export const getPublicSchedule = (eventId: string) => competition.get<ScheduleState>(`/public/events/${eventId}/schedule`, undefined, pub);

/** Matches of published brackets only. */
export const listPublicMatches = (eventId: string) => competition.get<MatchDTO[]>(`/public/events/${eventId}/matches`, undefined, pub);

/** Hạng mục của giải đang hiện, đã sắp; giải ẩn hoặc không có thì 404. */
export const listPublicCategories = (eventId: string): Promise<CategorySummary[]> =>
  competition
    .get<ICategoryResponse[]>(`/public/events/${eventId}/categories`, undefined, pub)
    .then((categories) => categories.map(toCategorySummary));

/** null unless the bracket is published. */
export const getPublicBracket = (categoryId: string) => competition.get<BracketDTO | null>(`/public/categories/${categoryId}/bracket`, undefined, pub);

/** Every category (with or without medals) grouped by discipline · gender · age, plus the medal table. */
export const getPublicResults = (eventId: string) => competition.get<PublicResults>(`/public/events/${eventId}/results`, undefined, pub);
