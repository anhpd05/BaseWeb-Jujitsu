// competition · giải đấu. BE: /admin/events (CMS), /public/events (trang công khai, xem public.ts).
import { competition } from "@/lib/http";
import { downloadXlsx } from "@/lib/xlsx";
import type { EventStatus } from "@/types/domain";
import { getBracket } from "./brackets";
import { listCategories } from "./categories";
import { fetchAllPages, storedImageUrl, toLocalDateTime, toLocalDateTimeOrNull, toUtcIso, toUtcIsoOrNull } from "./wire";

export type EventSummary = {
  id: string;
  name: string;
  startTime: string;
  locationName: string;
  locationAddress: string;
  status: EventStatus;
  posterUrl: string | null;
  /** Big vertical word on the poster. */
  posterWord: string;
  hiddenFromPublic: boolean;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  schedulePublishedAt: string | null;
  categoryCount: number;
  /** Categories that already have a bracket (draft or published). */
  bracketCount: number;
};

export type EventInput = {
  name: string;
  status: EventStatus;
  startTime: string;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  locationName: string;
  locationAddress: string;
  posterUrl: string | null;
};

/** Một giải như BE trả về (snake_case, giờ ISO UTC). Trường đánh dấu "chưa có ở BE" thì BE chưa trả, màn lấy mặc định. */
export interface IEventResponse {
  id: number;
  name: string;
  start_time: string;
  location_name: string;
  location_address: string;
  poster_url: string | null;
  status: EventStatus;
  registration_open_at: string | null;
  registration_close_at: string | null;
  category_count: number;
  /** Chỉ có ở route admin; route công khai chỉ trả giải đang hiện. */
  is_public?: boolean;
  /** Chưa có ở BE (chờ lịch thi đấu). */
  schedule_published_at?: string | null;
  /** Chưa có ở BE (chờ sơ đồ). */
  bracket_count?: number;
  /** BE không lưu: chữ dọc trên poster. */
  poster_word?: string;
}

// Chữ dọc mặc định trên poster khi BE không có.
const DEFAULT_POSTER_WORD = "JUJITSU";

/** Đổi giải của BE (admin hoặc công khai) sang kiểu EventSummary của màn; trường BE chưa có thì lấy mặc định. */
export const toEventSummary = (event: IEventResponse): EventSummary => ({
  id: String(event.id),
  name: event.name,
  startTime: toLocalDateTime(event.start_time),
  locationName: event.location_name,
  locationAddress: event.location_address,
  status: event.status,
  posterUrl: event.poster_url,
  posterWord: event.poster_word ?? DEFAULT_POSTER_WORD,
  hiddenFromPublic: event.is_public === false,
  registrationOpenAt: toLocalDateTimeOrNull(event.registration_open_at),
  registrationCloseAt: toLocalDateTimeOrNull(event.registration_close_at),
  schedulePublishedAt: toLocalDateTimeOrNull(event.schedule_published_at),
  categoryCount: event.category_count,
  bracketCount: event.bracket_count ?? 0,
});

// Đổi dữ liệu form giải sang body của BE (giờ địa phương → ISO UTC).
const toEventBody = (input: EventInput) => ({
  name: input.name,
  status: input.status,
  start_time: toUtcIso(input.startTime),
  registration_open_at: toUtcIsoOrNull(input.registrationOpenAt),
  registration_close_at: toUtcIsoOrNull(input.registrationCloseAt),
  location_name: input.locationName,
  location_address: input.locationAddress,
  poster_url: storedImageUrl(input.posterUrl),
});

/** Mọi giải (cả giải đang ẩn), bắt đầu muộn nhất trước; đọc hết các trang của BE. */
export const listEvents = () => fetchAllPages<IEventResponse>("/admin/events").then((events) => events.map(toEventSummary));

/** Tạo giải (id null) hoặc sửa giải. Returns the event id. */
export async function saveEvent(id: string | null, input: EventInput): Promise<string> {
  if (id) {
    await competition.patch(`/admin/events/${id}`, toEventBody(input));
    return id;
  }
  const created = await competition.post<IEventResponse>("/admin/events", toEventBody(input));
  return String(created.id);
}

/** Hidden events stay intact; the public pages just don't show them. */
export const setHiddenFromPublic = (id: string, hidden: boolean) => competition.patch(`/admin/events/${id}`, { is_public: !hidden });

/** Results and snapshots are kept, event operations close. */
export const endEvent = (id: string) => competition.patch(`/admin/events/${id}`, { status: "ENDED" });

/** Refused (409 EVENT_HAS_CATEGORIES) while the event still has categories. */
export const deleteEvent = (id: string) => competition.del(`/admin/events/${id}`);

/** Hạng mục đã có sơ đồ (nháp hoặc công bố) của giải, cho hộp chọn xuất file; giữ thứ tự BE sắp. */
export const listBracketCategories = async (eventId: string) =>
  (await listCategories(eventId)).filter((c) => c.bracket !== "none").map((c) => ({ id: c.id, name: c.name, draft: c.bracket === "draft" }));

/** Tải một file Excel, mỗi hạng mục một trang tính liệt kê các trận theo vòng; trả số trang. Hạng mục chưa có sơ đồ bị bỏ qua. */
export async function exportBrackets(eventId: string, categories: { id: string; name: string }[]): Promise<number> {
  const brackets = await Promise.all(categories.map((c) => getBracket(c.id)));
  const sheets = categories.flatMap((c, i) => {
    const b = brackets[i];
    if (!b) return [];
    return [
      {
        name: c.name,
        header: ["Vòng", "Trận số", "Góc đỏ", "Đơn vị đỏ", "Góc xanh", "Đơn vị xanh", "Kết quả"],
        rows: b.rounds.flatMap((r) =>
          r.matches.map((m) => [r.label, m.bout, m.red.name, m.red.unit, m.blue.name, m.blue.unit, m.bye ? "Miễn đấu" : m.resultText]),
        ),
      },
    ];
  });
  if (sheets.length) await downloadXlsx(`so-do-giai-${eventId}.xlsx`, sheets);
  return sheets.length;
}
