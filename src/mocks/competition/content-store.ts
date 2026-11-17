import type { Video } from "@/api/competition/content";

// competition_content_db: videos (and the announcements kept in the main store) — the content module of competition.

let videos: Video[] | null = null;

export function getVideos(): Video[] {
  if (videos) return videos;
  // Videos optionally link to the shared tournament data (EV01: current event in the competition mock).
  videos = (
    [
      ["Chung kết Ne-Waza 2025 — toàn trận", "Full fight", true, true, null],
      ["Highlight giải Jujitsu mở rộng 2026", "Highlight", true, false, "EV01"],
      ["Hướng dẫn luật Duo System", "Hướng dẫn", true, true, null],
      ["Phỏng vấn nhà vô địch", "Phỏng vấn", false, false, "EV01"],
      ["Faceoff chung kết hạng cân 69 kg", "Faceoff", true, false, "EV01"],
      ["Kỹ thuật khóa tay cơ bản", "Hướng dẫn", true, false, null],
    ] as const
  ).map(([title, cat, active, featured, eventId], i) => ({
    id: 801 + i,
    title,
    cat,
    active,
    featured,
    order: i + 1,
    publish: `2026-0${4 + i}-1${i}`,
    created: `2026-0${3 + i}-2${i}`,
    views: 1200 * (i + 1),
    url: `https://www.youtube.com/watch?v=MINHHOA${i}`,
    eventId,
    athleteId: null,
    matchId: null,
  }));
  return videos;
}
