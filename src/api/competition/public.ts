// competition · dữ liệu công khai cho khán giả (lịch, sơ đồ, kết quả). Không cần đăng nhập; nginx cache 5 s
// các GET này (báo cáo kiến trúc, mục 3.1, 4.8), nên kết quả công khai có thể trễ tối đa ≈ 6 s.
import { competition } from "@/api/gateway";
import type { BracketDTO } from "./brackets";
import type { CategorySummary } from "./categories";
import type { EventSummary } from "./events";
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
export const listPublicEvents = () => competition.get<EventSummary[]>("/public/events", undefined, pub);

/** null when the id is unknown or hidden. */
export const getPublicEvent = (eventId: string) => competition.get<PublicEvent | null>(`/public/events/${eventId}`, undefined, pub);

/** The published schedule (empty board until BTC publishes). */
export const getPublicSchedule = (eventId: string) => competition.get<ScheduleState>(`/public/events/${eventId}/schedule`, undefined, pub);

/** Matches of published brackets only. */
export const listPublicMatches = (eventId: string) => competition.get<MatchDTO[]>(`/public/events/${eventId}/matches`, undefined, pub);

export const listPublicCategories = (eventId: string) => competition.get<CategorySummary[]>(`/public/events/${eventId}/categories`, undefined, pub);

/** null unless the bracket is published. */
export const getPublicBracket = (categoryId: string) => competition.get<BracketDTO | null>(`/public/categories/${categoryId}/bracket`, undefined, pub);

/** Every category (with or without medals) grouped by discipline · gender · age, plus the medal table. */
export const getPublicResults = (eventId: string) => competition.get<PublicResults>(`/public/events/${eventId}/results`, undefined, pub);
