import "server-only";
import { dehydrate, QueryClient, type DehydratedState } from "@tanstack/react-query";
import { toCategorySummary, type ICategoryResponse } from "@/api/competition/categories";
import { toEventSummary, type IEventResponse } from "@/api/competition/events";
import { toPublicResults, type IPublicScheduleResponse } from "@/api/competition/public";
import { toResults, type IResultsResponse } from "@/api/competition/results";
import { getJson } from "./public-events";

/** Dữ liệu công khai đổi theo từng giây trận đấu; khớp cache nginx 5 s của BE. */
const LIVE_REVALIDATE_SECONDS = 5;

type Page = "lich" | "bd" | "kq";

// Lấy sẵn ở server dữ liệu đầu trang của một màn công khai rồi nhồi vào TanStack Query bằng đúng queryKey của hooks,
// để HTML đầu tiên đã có nội dung (SEO, hiện nhanh); từ đó client vẫn tự làm mới mỗi 5 s như cũ.
// BE chưa cấu hình hoặc lỗi thì không nhồi gì, trang tự tải ở client như trước.
export async function prefetchPublicPage(page: Page, eventIdParam: string | null): Promise<DehydratedState> {
  const qc = new QueryClient();
  const raw = await getJson<IEventResponse[]>("/public/events", LIVE_REVALIDATE_SECONDS);
  if (!raw) return dehydrate(qc);
  const events = raw.map(toEventSummary);
  qc.setQueryData(["public", "events"], events);

  let eventId: string | undefined = events[0]?.id;
  if (eventIdParam) {
    const one = await getJson<IEventResponse>(`/public/events/${encodeURIComponent(eventIdParam)}`, LIVE_REVALIDATE_SECONDS);
    // Giải không có hoặc bị ẩn thì client tự tải và hiện trạng thái "không tìm thấy"; không nhồi để tránh sai lệch.
    if (!one) return dehydrate(qc);
    const e = toEventSummary(one);
    qc.setQueryData(["public", "event", eventIdParam], {
      id: e.id,
      name: e.name,
      locationName: e.locationName,
      startTime: e.startTime,
      schedulePublishedAt: e.schedulePublishedAt,
    });
    eventId = e.id;
  }
  if (!eventId) return dehydrate(qc);

  const base = `/public/events/${eventId}`;
  // /lich-thi-dau (màn Viewer) chỉ cần cây lịch; hạng mục cho bảng đấu và để ghép trang kết quả.
  const [schedule, categories, results] = await Promise.all([
    page === "lich" ? getJson<IPublicScheduleResponse>(`${base}/schedule`, LIVE_REVALIDATE_SECONDS) : null,
    page !== "lich" ? getJson<ICategoryResponse[]>(`${base}/categories`, LIVE_REVALIDATE_SECONDS) : null,
    page === "kq" ? getJson<IResultsResponse>(`${base}/results`, LIVE_REVALIDATE_SECONDS) : null,
  ]);
  if (schedule) qc.setQueryData(["public", "schedule", eventId], schedule);
  const cats = categories?.map(toCategorySummary);
  if (cats && page === "bd") qc.setQueryData(["public", "categories", eventId], cats);
  // Cùng dạng getPublicResults ở client: hạng mục + bục trao giải của BE ghép lại.
  if (cats && results) qc.setQueryData(["public", "results", eventId], toPublicResults(cats, toResults(results)));
  return dehydrate(qc);
}
