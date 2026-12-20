// competition · hồ sơ đăng ký thi đấu: BTC xác nhận / loại / gỡ, sửa bản chụp VĐV của giải. Gọi BE thật (/admin/...,
// BE-Jujitsu/Docs/api-competition.md); đổi snake_case của BE sang DTO camelCase mà các màn đang dùng.
import { competition } from "@/lib/http";
import type { AthleteSnapshot, Gender, RegistrationStatus } from "@/types/domain";
import { storedImageUrl, toLocalDateTime } from "./wire";

export type PersonDTO = {
  fullName: string;
  gender: Gender;
  dob: string | null;
  cccd: string;
  /** Image URL, or a non-URL marker when the server has an image but no preview. */
  cccdFront: string | null;
  cccdBack: string | null;
  /** Link xem ảnh CCCD do BE cấp (ảnh riêng tư: có chữ ký, hết hạn sau 10 phút). */
  cccdFrontView?: string | null;
  cccdBackView?: string | null;
  avatar: string | null;
};

export type RegistrationDTO = {
  id: number;
  eventId: string;
  eventStart: string;
  status: RegistrationStatus;
  registeredAt: string;
  athlete: PersonDTO;
  /** Team members (team lead registrations only). */
  members: PersonDTO[];
  isTeam: boolean;
  unit: { id: number; name: string; shortName: string; color: string };
  category: {
    id: string;
    name: string;
    kg: number | null;
    ageMin: number | null;
    ageMax: number | null;
    /** "O18", "U16"… */
    ageGroup: string;
    disciplineId: number;
    disciplineName: string;
    isTeam: boolean;
    isLocked: boolean;
  };
  /** The athlete's other registrations in the same event. */
  otherEntries: { categoryName: string; status: RegistrationStatus }[];
};

/** Người trong hồ sơ như BE trả (VĐV hoặc thành viên đội): bản chụp lúc duyệt, chưa duyệt thì là hồ sơ gốc của VĐV. */
export interface IPersonResponse {
  full_name: string;
  gender: Gender;
  dob: string | null;
  cccd: string;
  cccd_front_url: string | null;
  cccd_back_url: string | null;
  cccd_front_view_url?: string | null;
  cccd_back_view_url?: string | null;
  avatar_url: string | null;
}

/** Một hồ sơ đăng ký như BE trả (dòng trưởng đội / cá nhân). */
export interface IRegistrationResponse {
  id: number;
  event_id: number;
  /** ISO UTC. */
  event_start: string;
  status: RegistrationStatus;
  /** ISO UTC. */
  registered_at: string;
  athlete: IPersonResponse;
  members: IPersonResponse[];
  is_team: boolean;
  club: { id: number; name: string; short_name: string; color: string };
  category: {
    id: number;
    name: string;
    weight_class: string | null;
    age_min: number | null;
    age_max: number | null;
    age_group: string;
    discipline_id: number;
    discipline_name: string;
    is_team: boolean;
    is_locked: boolean;
  };
  other_entries: { category_name: string; status: RegistrationStatus }[];
}

// Đổi người trong hồ sơ của BE sang PersonDTO.
const toPersonDTO = (person: IPersonResponse): PersonDTO => ({
  fullName: person.full_name,
  gender: person.gender,
  dob: person.dob,
  cccd: person.cccd,
  cccdFront: person.cccd_front_url,
  cccdBack: person.cccd_back_url,
  cccdFrontView: person.cccd_front_view_url ?? null,
  cccdBackView: person.cccd_back_view_url ?? null,
  avatar: person.avatar_url,
});

/** Đổi hồ sơ đăng ký của BE sang RegistrationDTO; giờ ISO UTC thành giờ máy người xem, id số thành chuỗi như các màn khác. */
export const toRegistrationDTO = (registration: IRegistrationResponse): RegistrationDTO => ({
  id: registration.id,
  eventId: String(registration.event_id),
  eventStart: toLocalDateTime(registration.event_start),
  status: registration.status,
  registeredAt: toLocalDateTime(registration.registered_at),
  athlete: toPersonDTO(registration.athlete),
  members: registration.members.map(toPersonDTO),
  isTeam: registration.is_team,
  unit: {
    id: registration.club.id,
    name: registration.club.name,
    shortName: registration.club.short_name,
    color: registration.club.color,
  },
  category: {
    id: String(registration.category.id),
    name: registration.category.name,
    // "+94" vẫn ra 94, như toCategorySummary.
    kg: registration.category.weight_class ? parseFloat(registration.category.weight_class) : null,
    ageMin: registration.category.age_min,
    ageMax: registration.category.age_max,
    ageGroup: registration.category.age_group,
    disciplineId: registration.category.discipline_id,
    disciplineName: registration.category.discipline_name,
    isTeam: registration.category.is_team,
    isLocked: registration.category.is_locked,
  },
  otherEntries: registration.other_entries.map((entry) => ({ categoryName: entry.category_name, status: entry.status })),
});

/** One row per entry (team = lead row), newest first. */
export const listRegistrations = (eventId: string) =>
  competition.get<IRegistrationResponse[]>(`/admin/events/${eventId}/registrations`).then((registrations) => registrations.map(toRegistrationDTO));

export const approveRegistration = (id: number) => competition.post(`/admin/registrations/${id}/approve`);

/** Moves a pending entry to DISQUALIFIED. */
export const rejectRegistration = (id: number) => competition.post(`/admin/registrations/${id}/reject`);

/** Kept on file, can be approved again later. */
export const disqualifyRegistration = (id: number) => competition.post(`/admin/registrations/${id}/disqualify`);

/** Removes the entry (and team members) from the event. No undo. */
export const removeRegistration = (id: number, reason: string) => competition.del(`/admin/registrations/${id}`, { reason });

/** Each entry is approved separately; locked categories are refused. */
export const approveAllPending = (eventId: string) => competition.post<{ approved: number; total: number }>(`/admin/events/${eventId}/registrations/approve-all`);

/** Edits this event's copy of the athlete data only (BE chỉ nhận hồ sơ đã duyệt). Ảnh chọn từ máy (blob:) không gửi
 * nên BE giữ ảnh cũ; trường undefined bị bỏ khỏi body khi gửi JSON. */
export const updateSnapshot = (id: number, snapshot: AthleteSnapshot) =>
  competition.patch(`/admin/registrations/${id}/snapshot`, {
    full_name: snapshot.full_name,
    gender: snapshot.gender,
    dob: snapshot.dob,
    cccd: snapshot.cccd,
    cccd_front_url: snapshot.cccd_front_url === undefined ? undefined : storedImageUrl(snapshot.cccd_front_url),
    cccd_back_url: snapshot.cccd_back_url === undefined ? undefined : storedImageUrl(snapshot.cccd_back_url),
    avatar_url: snapshot.avatar_url === undefined ? undefined : storedImageUrl(snapshot.avatar_url),
  });
