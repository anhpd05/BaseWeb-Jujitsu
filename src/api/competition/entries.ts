// competition · BTC nhập đăng ký thi đấu thay CLB (cá nhân / đội); hồ sơ vào trạng thái PENDING. Gọi BE thật (/admin/...,
// BE-Jujitsu/Docs/api-competition.md); đổi snake_case của BE sang DTO camelCase mà các màn đang dùng.
import { competition } from "@/lib/http";
import type { RegistrationStatus } from "@/types/domain";
import { toRegistrationDTO, type IRegistrationResponse, type RegistrationDTO } from "./registrations";

/** One entry of the club in an event; removed entries are kept (with the reason) so BTC can see them. */
export type ClubEntryDTO = RegistrationDTO & {
  removed: boolean;
  removedBy: string;
  /** Empty when BTC removed the entry without a reason. */
  removedReason: string;
};

/** Every person-level entry of the club's athletes in the event (team members included), for "taken" checks. */
export type AthleteEntryDTO = {
  registrationId: number;
  athleteId: number;
  categoryId: string;
  categoryName: string;
  status: RegistrationStatus;
  removed: boolean;
  /** true = team lead, false = team member, null = individual entry. */
  isLead: boolean | null;
  isTeamCategory: boolean;
};

/** Hồ sơ của CLB như BE trả: hồ sơ đăng ký kèm cờ đã gỡ (BE không trả người gỡ). */
interface IClubEntryResponse extends IRegistrationResponse {
  removed: boolean;
  removed_reason: string | null;
}

/** Một dòng theo từng người của CLB trong giải như BE trả. */
interface IAthleteEntryResponse {
  registration_id: number;
  athlete_id: number;
  category_id: number;
  category_name: string;
  status: RegistrationStatus;
  removed: boolean;
  is_lead: boolean | null;
  is_team_category: boolean;
}

// BE chỉ cho BTC gỡ hồ sơ nên hồ sơ đã gỡ luôn ghi "Ban tổ chức".
const toClubEntryDTO = (entry: IClubEntryResponse): ClubEntryDTO => ({
  ...toRegistrationDTO(entry),
  removed: entry.removed,
  removedBy: entry.removed ? "Ban tổ chức" : "",
  removedReason: entry.removed_reason ?? "",
});

const toAthleteEntryDTO = (entry: IAthleteEntryResponse): AthleteEntryDTO => ({
  registrationId: entry.registration_id,
  athleteId: entry.athlete_id,
  categoryId: String(entry.category_id),
  categoryName: entry.category_name,
  status: entry.status,
  removed: entry.removed,
  isLead: entry.is_lead,
  isTeamCategory: entry.is_team_category,
});

/** One row per entry (team = lead row), newest first, removed ones included. */
export const listClubEntries = (eventId: string, unitId: number) =>
  competition.get<IClubEntryResponse[]>(`/admin/events/${eventId}/clubs/${unitId}/registrations`).then((entries) => entries.map(toClubEntryDTO));

export const listAthleteEntries = (eventId: string, unitId: number) =>
  competition.get<IAthleteEntryResponse[]>(`/admin/events/${eventId}/clubs/${unitId}/athlete-entries`).then((entries) => entries.map(toAthleteEntryDTO));

export const registerIndividual = (eventId: string, categoryId: string, athleteId: number) =>
  competition.post(`/admin/events/${eventId}/registrations/individual`, {
    category_id: Number(categoryId),
    athlete_id: athleteId,
  });

/** The lead's entry owns the members' entries. */
export const registerTeam = (eventId: string, categoryId: string, leadId: number, memberIds: number[]) =>
  competition.post(`/admin/events/${eventId}/registrations/team`, {
    category_id: Number(categoryId),
    lead_athlete_id: leadId,
    member_athlete_ids: memberIds,
  });

/** BTC withdraws a pending entry it entered (and the team members). */
export const cancelEntry = (id: number) => competition.del(`/admin/registrations/${id}/cancel`);
