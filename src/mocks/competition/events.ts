import { route } from "../http";
import { getCompetitionDb } from "./store";

// Giải đấu, CLB, VĐV, loại hình, hạng mục đã chạy trên BE thật (/admin/..., xem src/api/competition); ở đây chỉ còn
// các route về sơ đồ của giải mà BE chưa có.

// GET /events/:id/brackets — nội dung đã có sơ đồ, cho hộp chọn xuất file.
async function listBracketCategories(eventId: string): Promise<{ id: string; name: string; draft: boolean }[]> {
  return getCompetitionDb()
    .cats.filter((c) => c.event_id === eventId && c.bracket !== "none")
    .map((c) => ({ id: c.id, name: c.name, draft: c.bracket === "draft" }));
}

// POST /events/:id/brackets/export — một file Excel, mỗi nội dung một sheet. (Mock không tải gì.)
async function exportBrackets(_eventId: string, categoryIds: string[]): Promise<number> {
  return categoryIds.length;
}

export const eventRoutes = [
  route("GET /events/:id/brackets", ({ params }) => listBracketCategories(params.id)),
  route("POST /events/:id/brackets/export", ({ params, body }) => exportBrackets(params.id, body.categoryIds)),
];
