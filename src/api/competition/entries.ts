// competition · BTC nhập đăng ký thi đấu thay CLB (cá nhân / đội); hồ sơ vào trạng thái PENDING.
import { competition } from "@/api/gateway";
import type { RegistrationStatus } from "@/types/domain";
import type { RegistrationDTO } from "./registrations";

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

/** One row per entry (team = lead row), newest first, removed ones included. */
export const listClubEntries = (eventId: string, unitId: number) => competition.get<ClubEntryDTO[]>(`/events/${eventId}/units/${unitId}/registrations`);

export const listAthleteEntries = (eventId: string, unitId: number) => competition.get<AthleteEntryDTO[]>(`/events/${eventId}/units/${unitId}/athlete-entries`);

export const registerIndividual = (eventId: string, categoryId: string, athleteId: number) =>
  competition.post(`/events/${eventId}/registrations/individual`, {
    categoryId,
    athleteId,
  });

/** The lead's entry owns the members' entries. */
export const registerTeam = (eventId: string, categoryId: string, leadId: number, memberIds: number[]) =>
  competition.post(`/events/${eventId}/registrations/team`, {
    categoryId,
    leadId,
    memberIds,
  });

/** BTC withdraws a pending entry it entered (and the team members). */
export const cancelEntry = (id: number) => competition.del(`/registrations/${id}/cancel`);
