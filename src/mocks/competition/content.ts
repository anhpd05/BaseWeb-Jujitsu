import { isYoutubeUrl, type VideoDTO, type VideoInput } from "@/api/competition/content";
import { HttpError, route } from "../http";
import { getVideos } from "./content-store";
import { toMatchDTO } from "./matches";
import { getCompetitionDb } from "./store";

function listVideos(): VideoDTO[] {
  const db = getCompetitionDb();
  return getVideos().map((v) => {
    const m = v.matchId ? db.matches.find((x) => x.id === v.matchId) : undefined;
    const dto = m && toMatchDTO(db, m);
    return {
      ...v,
      matchLabel: dto ? `#${dto.bout ?? "—"} · ${dto.categoryName}` : null,
    };
  });
}

function fetchVideoMetadata(url: string) {
  if (!isYoutubeUrl(url)) throw new HttpError("Nhập link YouTube hợp lệ trước khi tải metadata.");
  return {
    title: "Video minh họa từ YouTube",
    channel: "Kênh minh họa",
    duration: "08:12",
    views: 4210,
  };
}

function saveVideo(id: number | null, input: VideoInput) {
  if (!isYoutubeUrl(input.url) || !input.title.trim()) throw new HttpError("Cần link hợp lệ và tiêu đề.");
  const list = getVideos();
  if (id) {
    const v = list.find((x) => x.id === id);
    if (!v) throw new HttpError("Không tìm thấy video.", 404);
    return void Object.assign(v, input);
  }
  list.unshift({
    id: 900 + list.length,
    publish: "2026-11-15",
    created: "2026-11-15",
    views: 0,
    ...input,
  });
}

function deleteVideo(id: number) {
  const list = getVideos();
  const i = list.findIndex((x) => x.id === id);
  if (i >= 0) list.splice(i, 1);
}

export const contentRoutes = [
  route("GET /videos", () => listVideos()),
  route("GET /videos/metadata", ({ query }) => fetchVideoMetadata(query.get("url") ?? "")),
  route("POST /videos", ({ body }) => saveVideo(null, body)),
  route("PATCH /videos/:id", ({ params, body }) => saveVideo(+params.id, body)),
  route("DELETE /videos/:id", ({ params }) => deleteVideo(+params.id)),
];
