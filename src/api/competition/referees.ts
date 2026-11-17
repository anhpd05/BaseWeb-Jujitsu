// competition · trọng tài: hồ sơ hệ thống (catalog) và trọng tài của giải (bản chụp lúc thêm vào giải).
import { competition } from "@/api/gateway";

export type EventRefereeDTO = {
  id: string;
  refereeId: number;
  name: string;
  level: string;
  nationality: string;
  birthYear: number | null;
  unitId: number;
  unitName: string;
  unitShort: string;
  color: string;
  neutral: boolean;
  note: string;
  createdAt: string;
  capturedAt: string;
  /** The catalog record now has another unit than the snapshot (null unit = none). */
  drift: { currentUnitId: number | null; currentUnitName: string } | null;
};

export type CatalogRefereeDTO = {
  id: number;
  name: string;
  level: string;
  nationality: string;
  birthYear: number | null;
  unitId: number | null;
  unitName: string | null;
  unitShort: string | null;
  inEvent: boolean;
};

export type RefereeProfileDTO = Omit<CatalogRefereeDTO, "inEvent">;

export type AddPick = { refereeId: number; neutral: boolean; note: string };

export type AddResult = {
  added: { id: string; name: string }[];
  failed: { refereeId: number; name: string; error: string }[];
};

export type CatalogInput = {
  name: string;
  unitId: number;
  level: string;
  nationality: string;
  birthYear: number | null;
};

export type RefereeProfileInput = {
  name: string;
  level: string;
  nationality: string;
};

export type SnapshotInput = {
  name: string;
  level: string;
  nationality: string;
  unitId: number;
  neutral: boolean;
};

export const listEventReferees = (eventId: string) => competition.get<EventRefereeDTO[]>(`/events/${eventId}/referees`);

/** The system catalog, flagged with who is already in the event. */
export const listCatalog = (eventId: string) => competition.get<CatalogRefereeDTO[]>(`/events/${eventId}/referee-candidates`);

/** Each pick is added separately (snapshot taken now); some may fail. */
export const addReferees = (eventId: string, picks: AddPick[]) => competition.post<AddResult>(`/events/${eventId}/referees`, { picks });

/** New catalog record (not added to any event). */
export const createCatalogReferee = (input: CatalogInput) => competition.post("/referees", input);

/** Catalog records need a home unit before joining an event. */
export const setCatalogUnit = (refereeId: number, unitId: number) => competition.patch(`/referees/${refereeId}/unit`, { unitId });

/** The whole system catalog (hồ sơ trọng tài), independent of any event. */
export const listRefereeProfiles = () => competition.get<RefereeProfileDTO[]>("/referees");

export const getRefereeProfile = (id: number) => competition.get<RefereeProfileDTO>(`/referees/${id}`);

/** Edits the system record only; event snapshots keep their own copy. */
export const saveRefereeProfile = (id: number, input: RefereeProfileInput) => competition.patch(`/referees/${id}`, input);

/** Edits the event snapshot only. */
export const updateSnapshot = (id: string, input: SnapshotInput) => competition.put(`/event-referees/${id}`, input);

/** Takes the catalog's current unit into the snapshot. */
export const acceptUnitDrift = (id: string) => competition.post(`/event-referees/${id}/accept-unit`);

/** Seats and fixed roles held by an event referee (blocks removal). */
export const getAssignments = (id: string) => competition.get<{ count: number; bouts: string[] }>(`/event-referees/${id}/assignments`);

/** Refused (409) while the referee holds seats. */
export const removeEventReferee = (id: string) => competition.del(`/event-referees/${id}`);
