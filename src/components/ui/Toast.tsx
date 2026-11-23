"use client";

import { useEffect } from "react";
import { cn } from "@/lib/cn";
import { dismissToast, restoreToast, useCurrentToast } from "@/store/toast";
import { Icon } from "./Icon";

// Vùng hiện toast, đặt một lần ở providers; thả xuống ở giữa đầu trang. Dữ liệu toast nằm ở src/store/toast.ts.
export function Toaster() {
  const toast = useCurrentToast();
  // Khôi phục sau khi hydrate để HTML server (không có toast) khớp lần render đầu ở trình duyệt.
  useEffect(restoreToast, []);
  if (!toast) return null;
  return (
    // Lỗi dùng role="alert" để trình đọc màn hình báo ngay; xác nhận dùng role="status" (không ngắt lời).
    <div key={toast.id} className={cn("toast", toast.kind === "err" && "err")} role={toast.kind === "err" ? "alert" : "status"}>
      <Icon name={toast.kind === "err" ? "alert" : "ok"} size={18} className="ic" />
      <span className="msg">{toast.msg}</span>
      <button type="button" className="cl" aria-label="Đóng thông báo" onClick={dismissToast}>
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}
