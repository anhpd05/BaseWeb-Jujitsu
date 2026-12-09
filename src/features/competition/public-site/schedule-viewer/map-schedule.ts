import type { IPublicScheduleMatch, IPublicScheduleResponse } from "@/api/competition/public";
import type { IViewerDay, IViewerMatch, ViewerStatus } from "./viewer-types";

// Kết quả map: các tab ngày, id trận đang đấu, cờ chưa công bố, tên giải.
export interface IMappedSchedule {
  days: IViewerDay[];
  liveMatchIds: number[];
  notPublished: boolean;
  eventName: string;
}

const GENDER: Record<string, string> = { M: "NAM", F: "NỮ" };

// Hạng cân dạng số ("62", "+85") thêm hậu tố KG cho khớp thiết kế; giá trị khác giữ nguyên.
const fmtWeight = (w: string | null): string => (w ? (/^\+?\d+$/.test(w) ? `${w}KG` : w) : "");

// FINISHED → đã xong; FIGHTING hoặc nằm trong live_match_ids → đang đấu; còn lại → sắp tới.
function toStatus(m: IPublicScheduleMatch, live: Set<number>): ViewerStatus {
  if (m.status === "FINISHED") return "done";
  if (m.status === "FIGHTING" || live.has(m.id)) return "live";
  return "upcoming";
}

// Đổi response GET /public/events/:id/schedule sang kiểu của Viewer; sàn không tên thì đặt "Sàn n". Ngày xếp mới nhất trước
// (Ngày 3, 2, 1) nên tab đầu, cũng là tab mở mặc định, là ngày mới nhất.
export function mapPublicSchedule(payload: IPublicScheduleResponse): IMappedSchedule {
  const live = new Set(payload.live_match_ids);
  // Chép mảng trước khi sắp: payload nằm trong cache TanStack Query. Không dùng toSorted (Firefox < 115 không có).
  const days: IViewerDay[] = [...payload.days].sort((a, b) => b.day - a.day).map((d) => ({
    label: `Ngày ${d.day}`,
    // "2026-11-22" → "22/11/2026"
    date: d.date.split("-").reverse().join("/"),
    mats: d.slots.map((s, idx) => ({
      id: s.id,
      name: s.name || `Sàn ${idx + 1}`,
      start: s.start_time,
      end: s.end_time,
      matchMin: s.match_minutes,
      matches: s.matches.map(
        (m): IViewerMatch => ({
          id: m.id,
          no: m.bout,
          round: m.round_label,
          disc: m.discipline,
          gender: m.gender ? GENDER[m.gender] : "",
          weight: fmtWeight(m.weight_class),
          ageGroup: m.age_group,
          time: m.time,
          status: toStatus(m, live),
          winCorner: m.win_corner,
          resultType: m.result_type,
          aFeederBout: m.red_feeder_bout,
          bFeederBout: m.blue_feeder_bout,
          aN: m.red?.name ?? "",
          aY: m.red?.year ?? "",
          aU: m.red?.club_short ?? "",
          bN: m.blue?.name ?? "",
          bY: m.blue?.year ?? "",
          bU: m.blue?.club_short ?? "",
        }),
      ),
    })),
  }));
  return { days, liveMatchIds: [...live], notPublished: payload.not_published, eventName: payload.event.name };
}
