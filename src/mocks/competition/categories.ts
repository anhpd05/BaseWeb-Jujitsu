import type { ApprovedPerson } from "@/api/competition/categories";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";

// Hạng mục và loại hình đã chạy trên BE thật (/admin/..., xem src/api/competition/categories.ts); ở đây chỉ còn
// danh sách người đã duyệt của hạng mục, phần BE chưa có (chờ đăng ký).

// GET /categories/:id/approved — mọi người đã duyệt (thành viên đội nằm dưới trưởng nhóm).
async function listApproved(categoryId: string): Promise<ApprovedPerson[]> {
  const db = getCompetitionDb();
  const c = db.cats.find((x) => x.id === categoryId && !x.hidden);
  if (!c) throw new HttpError("Không tìm thấy nội dung.", 404, "CATEGORY_NOT_FOUND");
  return db.regs
    .filter((r) => r.category_id === c.id && r.status === "CONFIRMED" && !r.isDeleted)
    .map((r) => {
      const a = {
        ...db.athletes.find((x) => x.id === r.tttc_athlete_id)!,
        ...(r.snapshot ?? {}),
      };
      const u = db.units.find((x) => x.id === a.unit_id)!;
      return {
        name: a.full_name,
        dob: a.dob,
        gender: a.gender,
        unit: u.name,
        color: u.color,
        role: c.type === "TEAM" ? (r.is_lead === false ? "Thành viên" : "Trưởng nhóm") : "Cá nhân",
      };
    });
}

export const categoryRoutes = [route("GET /categories/:id/approved", ({ params }) => listApproved(params.id))];
