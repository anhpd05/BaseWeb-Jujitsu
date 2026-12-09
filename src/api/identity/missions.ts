// identity · nhiệm vụ & Xu cho CMS: BTC cấu hình nhiệm vụ ngày/tuần mà app fan hiển thị. Xu chỉ để hiển thị, không đổi
// được gì. BE: /api/identity/admin/missions (quyền MISSIONS_*).
import { identity } from "@/lib/http";

export type MissionPeriod = "DAILY" | "WEEKLY";
export type MissionAction = "LOGIN" | "WATCH_VIDEO" | "WATCH_LIVE" | "READ_RULES" | "VIEW_ATHLETE" | "BUY_PRODUCT";
export type MissionTracking = "CLIENT" | "SYSTEM";

/** Một nhiệm vụ như BE trả (snake_case giữ nguyên: màn CMS dùng thẳng). */
export interface IMission {
  id: number;
  code: string;
  title: string;
  icon: string;
  reward: number;
  target: number;
  period: MissionPeriod;
  action: MissionAction;
  tracking: MissionTracking;
  display_order: number;
  is_active: boolean;
}
export type MissionInput = Omit<IMission, "id">;

// Danh sách nhiệm vụ theo thứ tự hiển thị.
export const listMissions = () => identity.get<IMission[]>("/admin/missions");
// Thêm (id = null) hoặc sửa nhiệm vụ; sửa không đổi được mã. Mã trùng → 409 MISSION_CODE_EXISTS.
export const saveMission = (id: number | null, input: MissionInput) => (id ? identity.patch<IMission>(`/admin/missions/${id}`, input) : identity.post<IMission>("/admin/missions", input));
// Xóa nhiệm vụ; đã có fan nhận thưởng → 409 MISSION_IN_USE (tắt thay vì xóa).
export const deleteMission = (id: number) => identity.del(`/admin/missions/${id}`);
