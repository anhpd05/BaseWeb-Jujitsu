import type { IMission } from "@/api/identity/missions";
import { HttpError, route } from "../http";

// identity · nhiệm vụ (mock, cùng hợp đồng /admin/missions của BE). Seed sẵn 6 nhiệm vụ của app fan (bỏ "Dự đoán").
let missions: IMission[] | null = null;
let seq = 100;

const M = (id: number, code: string, title: string, icon: string, reward: number, target: number, period: IMission["period"], action: IMission["action"], tracking: IMission["tracking"], order: number, active = true): IMission => ({
  id,
  code,
  title,
  icon,
  reward,
  target,
  period,
  action,
  tracking,
  display_order: order,
  is_active: active,
});
const store = () =>
  (missions ??= [
    M(1, "DAILY_LOGIN", "Đăng nhập hôm nay", "log-in", 10, 1, "DAILY", "LOGIN", "SYSTEM", 1),
    M(2, "WATCH_VIDEO_3", "Xem 3 video", "play-circle", 20, 3, "DAILY", "WATCH_VIDEO", "CLIENT", 2),
    M(3, "WATCH_LIVE", "Xem một trận trực tiếp", "radio", 30, 1, "DAILY", "WATCH_LIVE", "CLIENT", 3),
    M(4, "VIEW_ATHLETE_5", "Xem hồ sơ 5 võ sĩ", "user", 15, 5, "DAILY", "VIEW_ATHLETE", "CLIENT", 4),
    M(5, "READ_RULES", "Đọc luật thi đấu", "book-open", 20, 1, "WEEKLY", "READ_RULES", "CLIENT", 5),
    M(6, "LOGIN_5_DAYS", "Đăng nhập 5 ngày trong tuần", "calendar", 100, 5, "WEEKLY", "LOGIN", "SYSTEM", 6),
  ]);

const text = (v: unknown, what: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) throw new HttpError(`Nhập ${what}.`);
  return s;
};
const positive = (v: unknown, what: string) => {
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n) || n < 1) throw new HttpError(`${what} phải từ 1 trở lên.`);
  return n;
};

// Kiểm body như DTO của BE; sửa thì giữ mã cũ.
function columns(body: Record<string, unknown>) {
  return {
    title: text(body.title, "tên nhiệm vụ"),
    icon: text(body.icon, "icon"),
    reward: positive(body.reward, "Xu thưởng"),
    target: positive(body.target, "Số lần"),
    period: body.period as IMission["period"],
    action: body.action as IMission["action"],
    tracking: body.tracking as IMission["tracking"],
    display_order: Math.max(0, Math.floor(Number(body.display_order) || 0)),
    is_active: !!body.is_active,
  };
}
function create(body: Record<string, unknown>) {
  const code = text(body.code, "mã").toUpperCase();
  if (!/^[A-Z0-9_]{2,50}$/.test(code)) throw new HttpError("Mã chỉ gồm chữ hoa, số, gạch dưới.");
  if (store().some((m) => m.code === code)) throw new HttpError("Mã nhiệm vụ đã có, chọn mã khác.", 409, "MISSION_CODE_EXISTS");
  const mission = { id: ++seq, code, ...columns(body) };
  store().push(mission);
  return mission;
}
const find = (id: string) => {
  const mission = store().find((m) => m.id === Number(id));
  if (!mission) throw new HttpError("Không tìm thấy nhiệm vụ.", 404, "MISSION_NOT_FOUND");
  return mission;
};

export const missionRoutes = [
  route("GET /admin/missions", () => [...store()].sort((a, b) => a.display_order - b.display_order || a.id - b.id)),
  route("POST /admin/missions", ({ body }) => create(body)),
  route("PATCH /admin/missions/:id", ({ params, body }) => Object.assign(find(params.id), columns(body))),
  route("DELETE /admin/missions/:id", ({ params }) => {
    const mission = find(params.id);
    // Mock coi nhiệm vụ đăng nhập hằng ngày là đã có fan nhận thưởng, để demo được lỗi MISSION_IN_USE.
    if (mission.code === "DAILY_LOGIN") throw new HttpError("Đã có fan nhận thưởng nhiệm vụ này — tắt nhiệm vụ thay vì xóa.", 409, "MISSION_IN_USE");
    missions = store().filter((m) => m !== mission);
  }),
];
