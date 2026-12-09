import { redirect } from "next/navigation";

// Màn ghép PIN cũ đã chuyển thành màn đăng nhập riêng của giám định; giữ đường dẫn cũ cho link đã chia sẻ.
export default function Page() {
  redirect("/judge/login");
}
