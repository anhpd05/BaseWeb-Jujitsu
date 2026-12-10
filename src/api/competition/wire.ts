// Đổi dữ liệu giữa API competition (snake_case, giờ ISO UTC, danh sách phân trang) và kiểu các màn FE đang dùng
// (camelCase, giờ địa phương "YYYY-MM-DDTHH:mm"). Hợp đồng BE: BE-Jujitsu/Docs/api-competition.md.
import { competition } from "@/lib/http";
import { pad2 } from "@/lib/format";
import type { Query } from "@/types/gateway.http";

/** Một trang của danh sách phân trang BE trả về (VĐV, giải đấu). */
export interface IPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// Số dòng mỗi lần đọc khi cần cả danh sách: mức tối đa BE cho phép.
const MAX_PAGE_SIZE = 100;

/** Đọc hết mọi trang của một danh sách phân trang rồi gộp lại; cho các màn đang cần cả danh sách một lần. */
export async function fetchAllPages<T>(path: string, query: Query = {}): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const result = await competition.get<IPage<T>>(path, { ...query, page, limit: MAX_PAGE_SIZE });
    items.push(...result.items);
    // Dừng cả khi trang rỗng: dữ liệu bị xóa giữa chừng làm total lớn hơn số dòng còn đọc được.
    if (items.length >= result.total || result.items.length === 0) return items;
  }
}

/** Giờ BE (ISO 8601, UTC) → "YYYY-MM-DDTHH:mm" theo giờ máy người xem, dạng các màn đang cắt chuỗi để hiển thị. */
export function toLocalDateTime(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/** Như toLocalDateTime, giữ null (không có mốc giờ). */
export const toLocalDateTimeOrNull = (iso: string | null | undefined) => (iso ? toLocalDateTime(iso) : null);

/** Giờ địa phương của form ("2026-11-14T08:00") → ISO 8601 UTC có "Z", để BE không hiểu sai múi giờ. */
export const toUtcIso = (local: string) => new Date(local).toISOString();

/** Như toUtcIso, giữ null (bỏ mốc giờ). */
export const toUtcIsoOrNull = (local: string | null) => (local ? toUtcIso(local) : null);

/** Ảnh trên form đã được tải lên Cloudinary nên là URL https thật và gửi nguyên cho BE. Chỉ còn blob: URL tạm (ảnh mock cũ)
 * thì bỏ trường khỏi body (undefined; BE giữ ảnh cũ). null (xóa ảnh) giữ nguyên. */
export const storedImageUrl = (url: string | null): string | null | undefined => (url?.startsWith("blob:") ? undefined : url);
