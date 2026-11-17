// competition · hồ sơ đăng ký thi đấu: BTC xác nhận / loại / gỡ, sửa bản chụp VĐV của giải.
import { competition } from "@/api/gateway";
import type { AthleteSnapshot, Gender, RegistrationStatus } from "@/types/domain";

export type PersonDTO = {
  fullName: string;
  gender: Gender;
  dob: string | null;
  cccd: string;
  /** Image URL, or a non-URL marker when the server has an image but no preview. */
  cccdFront: string | null;
  cccdBack: string | null;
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

/** One row per entry (team = lead row), removed entries excluded. */
export const listRegistrations = (eventId: string) => competition.get<RegistrationDTO[]>(`/events/${eventId}/registrations`);

export const approveRegistration = (id: number) => competition.post(`/registrations/${id}/approve`);

/** Moves a pending entry to DISQUALIFIED. */
export const rejectRegistration = (id: number) => competition.post(`/registrations/${id}/reject`);

/** Kept on file, can be approved again later. */
export const disqualifyRegistration = (id: number) => competition.post(`/registrations/${id}/disqualify`);

/** Removes the entry (and team members) from the event. No undo. */
export const removeRegistration = (id: number, reason: string) => competition.del(`/registrations/${id}`, { reason });

/** Each entry is approved separately; locked categories are refused. */
export const approveAllPending = (eventId: string) => competition.post<{ approved: number; total: number }>(`/events/${eventId}/registrations/approve-all`);

/** Edits this event's copy of the athlete data only. */
export const updateSnapshot = (id: number, snapshot: AthleteSnapshot) => competition.patch(`/registrations/${id}/snapshot`, snapshot);
