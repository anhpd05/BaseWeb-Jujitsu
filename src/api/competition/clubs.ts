// competition · CLB: dữ liệu đơn vị của VĐV (CLB không có tài khoản). BE gọi là club (/admin/clubs), màn gọi là đơn vị.
import { competition } from "@/lib/http";

export type Club = {
  id: number;
  name: string;
  shortName: string;
  /** Optional contact email (not a login). Empty when unknown. */
  email: string;
  city: string;
  contactName: string;
  contactPhone: string;
  color: string;
  activeAthletes: number;
};

export type ClubInput = {
  name: string;
  shortName: string;
  city: string;
  contactName: string;
  contactPhone: string;
  email: string;
};

/** Một CLB như BE trả về (snake_case). */
interface IClubResponse {
  id: number;
  name: string;
  short_name: string;
  city: string;
  contact_name: string;
  contact_phone: string;
  email: string;
  color: string;
  /** Số VĐV đang hoạt động (chưa xóa, is_active). */
  active_athletes: number;
}

// Đổi CLB của BE sang kiểu Club của màn.
const toClub = (club: IClubResponse): Club => ({
  id: club.id,
  name: club.name,
  shortName: club.short_name,
  email: club.email,
  city: club.city,
  contactName: club.contact_name,
  contactPhone: club.contact_phone,
  color: club.color,
  activeAthletes: club.active_athletes,
});

// Đổi dữ liệu form CLB sang body của BE.
const toClubBody = (input: ClubInput) => ({
  name: input.name,
  short_name: input.shortName,
  city: input.city,
  contact_name: input.contactName,
  contact_phone: input.contactPhone,
  email: input.email,
});

/** Mọi CLB theo tên A→Z, kèm số VĐV đang hoạt động. */
export const listClubs = () => competition.get<IClubResponse[]>("/admin/clubs").then((clubs) => clubs.map(toClub));

/** Thêm CLB (id null) hoặc sửa CLB; tên viết tắt trùng CLB khác thì 409. */
export async function saveClub(id: number | null, input: ClubInput): Promise<void> {
  const body = toClubBody(input);
  if (id) await competition.patch(`/admin/clubs/${id}`, body);
  else await competition.post("/admin/clubs", body);
}

/** Refused (409 CLUB_IN_USE) while athlete records still point at the club. */
export const deleteClub = (id: number) => competition.del(`/admin/clubs/${id}`);
