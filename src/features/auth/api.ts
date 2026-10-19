import { ApiError } from "@/lib/http";
import { latency } from "@/lib/mock-db";

// POST /auth/change-password — the signed-in account changes its own password.
export async function changePassword(current: string, next: string) {
  await latency();
  if (!current) throw new ApiError("Nhập mật khẩu hiện tại.");
  if (next.length < 8) throw new ApiError("Mật khẩu mới tối thiểu 8 ký tự.");
}
