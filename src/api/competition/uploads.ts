// competition · tải ảnh lên Cloudinary. FE xin chữ ký ở BE (POST /admin/uploads/signature) rồi tải thẳng lên Cloudinary;
// BE chỉ nhận lại URL ảnh khi lưu form. Hợp đồng: BE-Jujitsu/apps/competition/src/features/uploads/context.md.
import { ApiError, competition } from "@/lib/http";

/** Loại ảnh, quyết định thư mục lưu ở Cloudinary; khớp UPLOAD_KINDS của BE. */
export type UploadKind = "event_poster" | "announcement" | "athlete_avatar" | "athlete_cccd" | "product" | "pro_event_poster" | "pro_fighter_photo" | "banner";

/** Các định dạng ảnh nhận (khớp allowed_formats BE ký); dùng cho thuộc tính accept của ô chọn file. */
export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp";

/** Dung lượng tối đa mỗi ảnh khi BE chưa trả max_bytes; mỗi lần tải lấy số BE trả về. */
export const DEFAULT_MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Chữ ký BE cấp cho đúng một lần tải; gửi nguyên các trường này cùng file tới upload_url. */
interface IUploadSignature {
  upload_url: string;
  api_key: string;
  timestamp: number;
  folder: string;
  allowed_formats: string;
  /** Chỉ ảnh CCCD có ("authenticated"): Cloudinary lưu ảnh riêng tư, link trần không mở được. */
  type?: string;
  signature: string;
  max_bytes: number;
}

/** Xin chữ ký rồi tải ảnh lên Cloudinary, trả URL https của ảnh để lưu vào form. Lỗi chữ ký, mạng hoặc Cloudinary từ
 * chối thì ném ApiError có câu tiếng Việt đọc được. */
export async function uploadImage(file: File, kind: UploadKind): Promise<string> {
  const sign = await competition.post<IUploadSignature>("/admin/uploads/signature", { kind });
  if (file.size > sign.max_bytes) throw new ApiError(`Ảnh vượt quá ${Math.round(sign.max_bytes / 1024 / 1024)} MB. Chọn ảnh nhỏ hơn.`, 400);
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sign.api_key);
  form.append("timestamp", String(sign.timestamp));
  form.append("folder", sign.folder);
  form.append("allowed_formats", sign.allowed_formats);
  if (sign.type) form.append("type", sign.type);
  form.append("signature", sign.signature);
  let response: Response;
  try {
    response = await fetch(sign.upload_url, { method: "POST", body: form });
  } catch {
    throw new ApiError("Không kết nối được máy chủ lưu ảnh. Kiểm tra mạng rồi thử lại.", 0);
  }
  const body = (await response.json().catch(() => null)) as { secure_url?: unknown; error?: { message?: unknown } } | null;
  if (!response.ok || typeof body?.secure_url !== "string") {
    // Cloudinary trả lý do bằng tiếng Anh (sai định dạng, file hỏng); không hiện nguyên văn cho người dùng.
    throw new ApiError("Máy chủ lưu ảnh từ chối ảnh này. Dùng ảnh PNG, JPG hoặc WebP rồi thử lại.", response.status || 400);
  }
  return body.secure_url;
}
