import type { EventRefereeDTO } from "@/api/competition/referees";
import { getCompetitionDb } from "./store";
import { ensureReferees } from "./referee-seed";
import type { EventReferee, MockData } from "@/types/domain";

function db(): MockData {
  const d = getCompetitionDb();
  ensureReferees(d);
  return d;
}

const toDTO = (d: MockData, r: EventReferee): EventRefereeDTO => {
  const s = r.referee_snapshot;
  const c = d.refCatalog!.find((x) => x.id === r.referee_id);
  const cur = c ? d.units.find((u) => u.id === c.unit_id) : undefined;
  return {
    id: r.id,
    refereeId: r.referee_id,
    name: s.full_name,
    level: s.level,
    nationality: s.nationality,
    birthYear: s.birth_year,
    unitId: s.unit_id,
    unitName: s.unit_name,
    unitShort: s.unit_short,
    color: d.units.find((u) => u.id === s.unit_id)?.color ?? "#999",
    neutral: r.is_neutral,
    note: r.note,
    createdAt: r.created_at,
    capturedAt: s.captured_at,
    drift:
      c && c.unit_id !== s.unit_id
        ? {
            currentUnitId: c.unit_id,
            currentUnitName: cur?.name ?? "Chưa có đơn vị",
          }
        : null,
  };
};

// Trọng tài của giải trong dữ liệu mock; chỉ còn mock phân công trận (assignments) dùng, API trọng tài thật đã nối BE.
export async function listEventReferees(eventId: string): Promise<EventRefereeDTO[]> {
  const d = db();
  return d.eventRefs!.filter((r) => r.event_id === eventId).map((r) => toDTO(d, r));
}

