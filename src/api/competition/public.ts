// competition · dữ liệu công khai cho khán giả (lịch, sơ đồ, kết quả). Không cần đăng nhập; nginx cache 5 s
// các GET này (báo cáo kiến trúc, mục 3.1, 4.8), nên kết quả công khai có thể trễ tối đa ≈ 6 s.
import { ApiError, competition } from "@/lib/http";
import { toBracket, type BracketDTO, type IBracketResponse } from "./brackets";
import { toCategorySummary, type CategorySummary, type ICategoryResponse } from "./categories";
import { toEventSummary, type EventSummary, type IEventResponse } from "./events";
import { toResults, type IResultsResponse, type Medalist, type Results } from "./results";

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

// Một góc của trận trong lịch công khai: tên, năm sinh, mã ngắn đơn vị.
export interface IPublicScheduleSide {
  name: string;
  year: string;
  club_short: string;
}

// Một trận trong lịch công khai; góc chưa có người thì `red`/`blue` null và `*_feeder_bout` là số trận nguồn.
export interface IPublicScheduleMatch {
  id: number;
  bout: number | null;
  round_label: string;
  category_name: string;
  discipline: string;
  gender: "M" | "F" | null;
  weight_class: string | null;
  age_group: string | null;
  status: "SCHEDULED" | "FIGHTING" | "FINISHED";
  /** Giờ bắt đầu dự kiến `HH:MM`. */
  time: string;
  win_corner: "RED" | "BLUE" | "DRAW" | null;
  result_type: string | null;
  red: IPublicScheduleSide | null;
  blue: IPublicScheduleSide | null;
  red_feeder_bout: number | null;
  blue_feeder_bout: number | null;
}

// Một sàn trong một ngày, trận theo thứ tự hàng chờ; giờ `HH:MM`.
export interface IPublicScheduleSlot {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  match_minutes: number;
  matches: IPublicScheduleMatch[];
}

// Một ngày thi đấu (`date` dạng `YYYY-MM-DD`).
export interface IPublicScheduleDay {
  day: number;
  date: string;
  slots: IPublicScheduleSlot[];
}

// Response GET /public/events/:id/schedule: cây ngày → sàn → trận đã công bố; chưa công bố thì `days` rỗng.
export interface IPublicScheduleResponse {
  event: { id: number; name: string; start_time: string; status: string; schedule_published_at: string | null };
  not_published: boolean;
  live_match_ids: number[];
  days: IPublicScheduleDay[];
}

// Lịch đã công bố của giải công khai; giải ẩn hoặc không có thì BE trả 404 (ApiError kind "notFound").
export const getPublicSchedule = (eventId: string) =>
  competition.get<IPublicScheduleResponse>(`/public/events/${eventId}/schedule`, undefined, pub);

/** Hạng mục của giải đang hiện, đã sắp; giải ẩn hoặc không có thì 404. */
export const listPublicCategories = (eventId: string): Promise<CategorySummary[]> =>
  competition
    .get<ICategoryResponse[]>(`/public/events/${eventId}/categories`, undefined, pub)
    .then((categories) => categories.map(toCategorySummary));

/** null unless the bracket is published (BE trả thân rỗng, axios đưa ra chuỗi rỗng); hạng mục không có thì 404. */
export async function getPublicBracket(categoryId: string): Promise<BracketDTO | null> {
  const b = await competition.get<IBracketResponse | "">(`/public/categories/${categoryId}/bracket`, undefined, pub);
  return b ? toBracket(b) : null;
}

const genderWord = (g: CategorySummary["gender"]) => (g === "M" ? "Nam" : g === "F" ? "Nữ" : "Hỗn hợp");
const toPublicMedalist = (m: Medalist): PublicMedalist => ({ name: m.name, unit: m.unit, year: m.year });

// Ghép hạng mục công khai với bục trao giải của BE thành dữ liệu trang Kết quả: mọi hạng mục (có hay chưa có huy
// chương) theo nhóm loại hình · giới tính · lứa tuổi, tổng sắp đã xếp hạng và dòng tin HCV mới.
export function toPublicResults(categories: CategorySummary[], results: Results): PublicResults {
  const podiums = new Map(results.podiums.map((p) => [p.categoryId, p]));
  const groups = new Map<string, PublicCategoryResult[]>();
  for (const c of categories) {
    const p = podiums.get(c.id);
    const title = `${c.disciplineName} · ${genderWord(c.gender)} · ${c.ageGroup}`;
    groups.set(title, [
      ...(groups.get(title) ?? []),
      {
        categoryId: c.id,
        name: c.name,
        kg: c.kg,
        hasResult: !!p,
        unsupported: c.type === "TEAM",
        gold: p?.gold ? [toPublicMedalist(p.gold)] : [],
        silver: p?.silver ? [toPublicMedalist(p.silver)] : [],
        bronze: p ? p.bronze.map(toPublicMedalist) : [],
      },
    ]);
  }
  return {
    groups: [...groups].map(([title, list]) => ({ title, categories: list })),
    medalCount: results.podiums.reduce((n, p) => n + Number(!!p.gold) + Number(!!p.silver) + p.bronze.length, 0),
    finished: results.podiums.length,
    categoryCount: categories.length,
    // BE đã xếp tổng sắp (vàng → bạc → đồng); hạng là vị trí trong mảng.
    tally: results.tally.map(({ unitId: _unitId, ...t }, i) => ({ rank: i + 1, ...t })),
    headlines: results.podiums.flatMap((p) => (p.gold ? [`HCV ${p.name}: ${p.gold.name} (${p.gold.unit})`] : [])),
  };
}

/** Every category (with or without medals) grouped by discipline · gender · age, plus the medal table; giải ẩn thì 404. */
export async function getPublicResults(eventId: string): Promise<PublicResults> {
  const [categories, results] = await Promise.all([
    listPublicCategories(eventId),
    competition.get<IResultsResponse>(`/public/events/${eventId}/results`, undefined, pub).then(toResults),
  ]);
  return toPublicResults(categories, results);
}

/** Cộng một lượt xem khi khán giả mở video; BE không chống bấm lặp nên chỉ gọi một lần mỗi lần mở. */
export const addVideoView = (id: string) => competition.post(`/public/videos/${id}/view`, undefined, pub);
