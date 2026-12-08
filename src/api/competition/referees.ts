// competition · trọng tài: hồ sơ hệ thống (catalog) và trọng tài của giải (bản chụp lúc thêm vào giải).
// Hợp đồng BE: BE-Jujitsu/apps/competition/src/features/{referees,event-referees}/context.md (route /admin/..., snake_case).
import { competition } from "@/lib/http";
import { toLocalDateTime } from "./wire";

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
  birthYear: number | null;
};

export type SnapshotInput = {
  name: string;
  level: string;
  nationality: string;
  unitId: number;
  neutral: boolean;
};

/** Một hồ sơ trọng tài như BE trả (snake_case); `in_event` chỉ có ở danh sách ứng viên của giải. */
interface IRefereeResponse {
  id: number;
  name: string;
  level: string;
  nationality: string;
  birth_year: number | null;
  club_id: number | null;
  club_name: string | null;
  club_short_name: string | null;
  in_event?: boolean;
}

/** Một trọng tài của giải như BE trả. */
interface IEventRefereeResponse {
  id: number;
  referee_id: number;
  name: string;
  level: string;
  nationality: string;
  birth_year: number | null;
  club_id: number;
  club_name: string;
  club_short_name: string;
  club_color: string | null;
  is_neutral: boolean;
  note: string;
  created_at: string;
  captured_at: string;
  drift: { current_club_id: number | null; current_club_name: string } | null;
}

/** Kết quả thêm hàng loạt như BE trả. */
interface IAddResultResponse {
  added: { id: number; name: string }[];
  failed: { referee_id: number; name: string; error: string }[];
}

// Lý do từng hồ sơ không thêm được vào giải (mã lỗi BE → câu hiển thị).
const ADD_FAILURE_TEXT: Record<string, string> = {
  REFEREE_NOT_FOUND: "Không tìm thấy hồ sơ trọng tài.",
  REFEREE_NO_CLUB: "Hồ sơ chưa có đơn vị — gán đơn vị gốc trước khi thêm.",
  REFEREE_ALREADY_IN_EVENT: "Trọng tài đã có trong giải này.",
  REFEREE_BUSY_ELSEWHERE: "Hồ sơ đang ở một giải chưa kết thúc khác — chưa thêm được.",
};

// Đổi hồ sơ BE sang kiểu của màn.
const toProfile = (r: IRefereeResponse): RefereeProfileDTO => ({
  id: r.id,
  name: r.name,
  level: r.level,
  nationality: r.nationality,
  birthYear: r.birth_year,
  unitId: r.club_id,
  unitName: r.club_name,
  unitShort: r.club_short_name,
});

// Đổi trọng tài của giải sang kiểu của màn; thiếu màu đơn vị thì dùng màu trung tính của theme.
const toEventReferee = (r: IEventRefereeResponse): EventRefereeDTO => ({
  id: String(r.id),
  refereeId: r.referee_id,
  name: r.name,
  level: r.level,
  nationality: r.nationality,
  birthYear: r.birth_year,
  unitId: r.club_id,
  unitName: r.club_name,
  unitShort: r.club_short_name,
  color: r.club_color ?? "var(--muted)",
  neutral: r.is_neutral,
  note: r.note,
  createdAt: toLocalDateTime(r.created_at),
  capturedAt: toLocalDateTime(r.captured_at),
  drift: r.drift ? { currentUnitId: r.drift.current_club_id, currentUnitName: r.drift.current_club_name } : null,
});

export const listEventReferees = (eventId: string) => competition.get<IEventRefereeResponse[]>(`/admin/events/${eventId}/referees`).then((rows) => rows.map(toEventReferee));

/** The system catalog, flagged with who is already in the event. */
export const listCatalog = (eventId: string) =>
  competition.get<IRefereeResponse[]>(`/admin/events/${eventId}/referee-candidates`).then((rows) => rows.map((r): CatalogRefereeDTO => ({ ...toProfile(r), inEvent: !!r.in_event })));

/** Each pick is added separately (snapshot taken now); some may fail. */
export const addReferees = (eventId: string, picks: AddPick[]) =>
  competition
    .post<IAddResultResponse>(`/admin/events/${eventId}/referees`, { picks: picks.map((p) => ({ referee_id: p.refereeId, is_neutral: p.neutral, note: p.note })) })
    .then(
      (r): AddResult => ({
        added: r.added.map((a) => ({ id: String(a.id), name: a.name })),
        failed: r.failed.map((f) => ({ refereeId: f.referee_id, name: f.name, error: ADD_FAILURE_TEXT[f.error] ?? f.error })),
      }),
    );

/** New catalog record (not added to any event). */
export const createCatalogReferee = (input: CatalogInput) =>
  competition.post("/admin/referees", { name: input.name, club_id: input.unitId, level: input.level, nationality: input.nationality, birth_year: input.birthYear });

/** Catalog records need a home unit before joining an event. */
export const setCatalogUnit = (refereeId: number, unitId: number) => competition.patch(`/admin/referees/${refereeId}`, { club_id: unitId });

/** The whole system catalog (hồ sơ trọng tài), independent of any event. */
export const listRefereeProfiles = () => competition.get<IRefereeResponse[]>("/admin/referees").then((rows) => rows.map(toProfile));

export const getRefereeProfile = (id: number) => competition.get<IRefereeResponse>(`/admin/referees/${id}`).then(toProfile);

/** Edits the system record only; event snapshots keep their own copy. */
export const saveRefereeProfile = (id: number, input: RefereeProfileInput) => competition.patch(`/admin/referees/${id}`, { name: input.name, level: input.level, nationality: input.nationality, birth_year: input.birthYear });

/** Edits the event snapshot only. */
export const updateSnapshot = (id: string, input: SnapshotInput) =>
  competition.patch(`/admin/event-referees/${id}`, { name: input.name, level: input.level, nationality: input.nationality, club_id: input.unitId, is_neutral: input.neutral });

/** Takes the catalog's current unit into the snapshot. */
export const acceptUnitDrift = (id: string) => competition.post(`/admin/event-referees/${id}/accept-unit`);

/** Seats and fixed roles held by an event referee (blocks removal). BE chưa có phân công trận nên chưa ai giữ ghế. */
export const getAssignments = async (_id: string): Promise<{ count: number; bouts: string[] }> => ({ count: 0, bouts: [] });

/** Gỡ khỏi giải; khi BE có phân công trận thì refused (409) khi trọng tài còn giữ ghế. */
export const removeEventReferee = (id: string) => competition.del(`/admin/event-referees/${id}`);
