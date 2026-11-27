"use client";

import { useState } from "react";
import { Badge, Button, Card, CardHeader, PageHeader, Tabs } from "@/components/ui";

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

/** Hệ thống · Trang lỗi: bản xem trước các trang lỗi người dùng gặp, mỗi loại một tab. Khung xem trước không bấm được. */
export function ErrorPagesView() {
  const [kind, setKind] = useState<keyof typeof ERRORS>("403");
  const e = ERRORS[kind];
  return (
    <>
      <PageHeader
        eyebrow="Hệ thống"
        title="Trang lỗi"
        subtitle="Các trang người dùng thấy khi bị từ chối quyền, hết phiên đăng nhập hoặc máy chủ gặp sự cố. Chọn một loại để xem trước nội dung."
      />
      <Tabs
        value={kind}
        onChange={setKind}
        items={(Object.keys(ERRORS) as (keyof typeof ERRORS)[]).map((k) => ({
          value: k,
          label: ERRORS[k].label,
        }))}
      />
      <Card role="tabpanel" aria-label={`Bản xem trước: ${e.label}`}>
        <CardHeader title="Bản xem trước" actions={<Badge tone="outline">Chỉ xem, nút không bấm được</Badge>} />
        <div className="as-err">
          <div className="as-err-code" aria-hidden="true">
            {e.code}
          </div>
          <p className="as-err-title">{e.title}</p>
          <p className="as-err-desc">{e.desc}</p>
          <Button variant="primary" size="lg" disabled>
            {e.action}
          </Button>
        </div>
      </Card>
    </>
  );
}
