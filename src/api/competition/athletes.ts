// competition · VĐV: hồ sơ gốc do BTC nhập dưới một CLB (VĐV không có tài khoản). BE: /admin/athletes.
import { competition } from "@/lib/http";
import type { Gender } from "@/types/domain";
import { fetchAllPages, storedImageUrl, toLocalDateTime } from "./wire";

/** An athlete's master record ("hồ sơ gốc") kept by BTC under a club, not an event registration. */
export type AthleteDTO = {
  id: number;
  unitId: number;
  unitName: string;
  fullName: string;
  gender: Gender;
  dob: string | null;
  cccd: string;
  /** Image URL, or a non-URL marker when the server has an image but no preview. */
  cccdFront: string | null;
  cccdBack: string | null;
  /** Link xem ảnh CCCD do BE cấp (ảnh riêng tư: có chữ ký, hết hạn sau 10 phút); null khi không có ảnh hoặc chưa xem được. */
  cccdFrontView?: string | null;
  cccdBackView?: string | null;
  avatar: string | null;
  isActive: boolean;
  createdAt: string;
};

export type AthleteInput = Omit<AthleteDTO, "id" | "unitId" | "unitName" | "createdAt" | "cccdFrontView" | "cccdBackView">;

/** Một VĐV như BE trả về (snake_case). */
interface IAthleteResponse {
  id: number;
  club_id: number;
  club_name: string;
  full_name: string;
  gender: Gender;
  dob: string | null;
  cccd: string;
  cccd_front_url: string | null;
  cccd_back_url: string | null;
  cccd_front_view_url?: string | null;
  cccd_back_view_url?: string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

// Đổi VĐV của BE sang kiểu AthleteDTO của màn (CLB gọi là unit).
const toAthleteDTO = (athlete: IAthleteResponse): AthleteDTO => ({
  id: athlete.id,
  unitId: athlete.club_id,
  unitName: athlete.club_name,
  fullName: athlete.full_name,
  gender: athlete.gender,
  dob: athlete.dob,
  cccd: athlete.cccd,
  cccdFront: athlete.cccd_front_url,
  cccdBack: athlete.cccd_back_url,
  cccdFrontView: athlete.cccd_front_view_url ?? null,
  cccdBackView: athlete.cccd_back_view_url ?? null,
  avatar: athlete.avatar_url,
  isActive: athlete.is_active,
  createdAt: toLocalDateTime(athlete.created_at),
});

// Đổi dữ liệu form VĐV sang body của BE (không có club_id: CLB chỉ chọn lúc tạo, sửa thì BE từ chối).
const toAthleteBody = (input: AthleteInput) => ({
  full_name: input.fullName,
  gender: input.gender,
  dob: input.dob,
  cccd: input.cccd,
  cccd_front_url: storedImageUrl(input.cccdFront),
  cccd_back_url: storedImageUrl(input.cccdBack),
  avatar_url: storedImageUrl(input.avatar),
  is_active: input.isActive,
});

/** Every club's athletes, or one club's when `unitId` is given. Newest first (đọc hết các trang của BE). */
export const listAthletes = (unitId?: number) =>
  fetchAllPages<IAthleteResponse>("/admin/athletes", { club_id: unitId }).then((athletes) => athletes.map(toAthleteDTO));

/** Thêm VĐV vào CLB `unitId` (id null) hoặc sửa VĐV (không đổi CLB). Returns the athlete id. */
export async function saveAthlete(unitId: number, id: number | null, input: AthleteInput): Promise<number> {
  if (id) {
    await competition.patch(`/admin/athletes/${id}`, toAthleteBody(input));
    return id;
  }
  const created = await competition.post<IAthleteResponse>("/admin/athletes", { club_id: unitId, ...toAthleteBody(input) });
  return created.id;
}

/** Refused (409) when the athlete has any registration: set it inactive instead. */
export const deleteAthlete = (id: number) => competition.del(`/admin/athletes/${id}`);
