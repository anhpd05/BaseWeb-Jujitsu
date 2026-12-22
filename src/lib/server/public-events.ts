import "server-only";
import type { IEventResponse } from "@/api/competition/events";
import { toPublicAnnouncement, toPublicVideos, type IPublicAnnouncementResponse, type IPublicVideoResponse, type PublicAnnouncement, type PublicVideo } from "@/api/competition/public-content";

// Đọc giải công khai ở server cho trang chủ và /giai/[eventId] (render sẵn, làm mới theo revalidate), không qua trình duyệt.
// Gốc API: NEXT_PUBLIC_API_URL (production) hoặc DEV_API_PROXY_TARGET (dev); không đặt thì trả rỗng và trang vẫn dựng được.

/** Giây giữ bản render sẵn trước khi dựng lại; khớp nginx cache 5 s của route công khai nhưng đủ thưa cho trang tĩnh. */
export const PUBLIC_REVALIDATE_SECONDS = 60;

const base = () => (process.env.NEXT_PUBLIC_API_URL || process.env.DEV_API_PROXY_TARGET || "").replace(/\/+$/, "");

/** GET một đường dẫn công khai của competition; null khi lỗi/404/chưa cấu hình BE. `revalidate` tính bằng giây. */
export async function getJson<T>(path: string, revalidate = PUBLIC_REVALIDATE_SECONDS): Promise<T | null> {
  const origin = base();
  if (!origin) return null;
  try {
    const res = await fetch(`${origin}/api/competition${path}`, { next: { revalidate } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null; // BE chưa lên: trang hiện trạng thái trống thay vì làm hỏng build/render
  }
}

/** Giải đang hiện cho công chúng; mảng rỗng khi không gọi được BE. */
export async function fetchPublicEvents(): Promise<IEventResponse[]> {
  return (await getJson<IEventResponse[]>("/public/events")) ?? [];
}

/** Một giải công khai; null khi không có, bị ẩn (BE trả 404) hoặc không gọi được BE. */
export const fetchPublicEvent = (id: string) => getJson<IEventResponse>(`/public/events/${encodeURIComponent(id)}`);

/** Thông báo đang hiện của giải, theo thứ tự hiển thị trên CMS; rỗng khi không gọi được BE. */
export async function fetchPublicAnnouncements(eventId: string): Promise<PublicAnnouncement[]> {
  const items = await getJson<IPublicAnnouncementResponse[]>(`/public/events/${encodeURIComponent(eventId)}/announcements`);
  return (items ?? []).map(toPublicAnnouncement);
}

/** Video đang hiện của giải (tối đa 100, mức cao nhất BE cho một trang); rỗng khi không gọi được BE. */
export async function fetchPublicVideos(eventId: string): Promise<PublicVideo[]> {
  const page = await getJson<{ items: IPublicVideoResponse[] }>(`/public/videos?event_id=${encodeURIComponent(eventId)}&limit=100`);
  return toPublicVideos(page?.items ?? []);
}
