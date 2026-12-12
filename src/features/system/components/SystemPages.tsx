"use client";

import { useState } from "react";
import { Card, CardHeader, PageHeader, Tabs } from "@/components/ui";

const ERRORS = {
  "403": {
    label: "403 · Không có quyền",
    code: "403",
    title: "Bạn không có quyền xem trang này",
    desc: "Tài khoản hiện tại thiếu quyền cho chức năng. Liên hệ quản trị để được cấp vai phù hợp.",
    action: "Về trang chủ",
  },
  "401": {
    label: "401 · Hết phiên",
    code: "401",
    title: "Phiên đăng nhập đã hết hạn",
    desc: "Đăng nhập lại để tiếp tục — dữ liệu chưa lưu trên trang có thể mất.",
    action: "Đăng nhập lại",
  },
  "500": {
    label: "500 · Lỗi máy chủ",
    code: "500",
    title: "Máy chủ đang gặp sự cố",
    desc: "Yêu cầu chưa xử lý được. Thử lại sau ít phút; nếu lặp lại, báo kỹ thuật kèm thời điểm.",
    action: "Thử lại",
  },
  generic: {
    label: "Lỗi khác",
    code: "!",
    title: "Đã có lỗi xảy ra",
    desc: "Trang gặp lỗi không xác định. Thử tải lại.",
    action: "Thử lại",
  },
} as const;

/** Hệ thống · Trang lỗi: thông báo và cách xử lý cho từng tình huống người dùng có thể gặp. */
export function ErrorPagesView() {
  const [kind, setKind] = useState<keyof typeof ERRORS>("403");
  const e = ERRORS[kind];
  return (
    <>
      <PageHeader
        eyebrow="Hệ thống"
        title="Trang lỗi"
        subtitle="Xem cách xử lý khi không có quyền, hết phiên đăng nhập hoặc máy chủ gặp sự cố."
      />
      <Tabs
        value={kind}
        onChange={setKind}
        items={(Object.keys(ERRORS) as (keyof typeof ERRORS)[]).map((k) => ({
          value: k,
          label: ERRORS[k].label,
        }))}
      />
      <Card role="tabpanel" aria-label={`Cách xử lý: ${e.label}`}>
        <CardHeader title={e.title} />
        <div className="as-err">
          <div className="as-err-code" aria-hidden="true">
            {e.code}
          </div>
          <p className="as-err-desc">{e.desc}</p>
          <p className="as-err-desc">Việc cần làm: <b>{e.action}</b></p>
        </div>
      </Card>
    </>
  );
}
