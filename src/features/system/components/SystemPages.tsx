"use client";

import { useState } from "react";
import { Button, Card, KpiStrip, PageHeader, Tabs } from "@/components/ui";
import { useToast } from "@/store/toast";
import { LegacyBand } from "@/components/patterns";

/** Dashboard cũ: hard-coded numbers in the source, stamped MOCK. */
export function DemoDashboardView() {
  return (
    <>
      <PageHeader tag="CMS" eyebrow="/dashboard" title="Dashboard cũ" subtitle="Số liệu cứng trong source — không phải dữ liệu thật." />
      <LegacyBand />
      <div className="mock-wrap">
        <div className="mock-stamp">MOCK</div>
        <KpiStrip
          items={[
            { label: "VĐV", value: "1.248" },
            { label: "Trận", value: "326" },
            { label: "Giải", value: "12" },
            { label: "Huy chương", value: "214" },
          ]}
        />
        <Card>
          <div className="card-b">
            <div className="mock-bars">
              {[40, 65, 52, 80, 58, 90, 70].map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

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
    label: "Lỗi máy chủ",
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

/** The error boundary pages the system shows, one tab each. */
export function ErrorPagesView() {
  const toast = useToast();
  const [kind, setKind] = useState<keyof typeof ERRORS>("403");
  const e = ERRORS[kind];
  return (
    <>
      <Tabs
        value={kind}
        onChange={setKind}
        items={(Object.keys(ERRORS) as (keyof typeof ERRORS)[]).map((k) => ({
          value: k,
          label: ERRORS[k].label,
        }))}
      />
      <div className="errpage">
        <div className="code">{e.code}</div>
        <div className="h1" style={{ fontSize: 38 }}>
          {e.title}
        </div>
        <div className="sub" style={{ maxWidth: 460 }}>
          {e.desc}
        </div>
        <Button variant="primary" size="lg" onClick={() => toast("Thao tác minh họa của error boundary.")}>
          {e.action}
        </Button>
      </div>
    </>
  );
}
