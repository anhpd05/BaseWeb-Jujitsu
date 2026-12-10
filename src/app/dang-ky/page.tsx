import type { Metadata } from "next";
import { RegisterView } from "@/features/identity/auth";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản người hâm mộ · ViMMA",
  description: "Tạo tài khoản người hâm mộ để theo dõi giải Jujitsu tại Đại hội Thể thao toàn quốc lần thứ X - 2026 trên ứng dụng.",
};

// Trang tĩnh: form gửi POST /identity/auth/register từ trình duyệt, không cần dữ liệu server.
export default function RegisterPage() {
  return <RegisterView />;
}
