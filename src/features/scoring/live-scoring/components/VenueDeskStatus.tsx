"use client";

import { Badge } from "@/components/ui";
import { useRetryOutbox, useVenueContext, useVenueSocket } from "../hooks";
import { useVenueStatus } from "../socket";

/**
 * Topbar khu trọng tài chính ở chế độ venue: giải và ngày của gói ngày trên laptop, trạng thái nối laptop, số lệnh chờ
 * lên cloud. Giữ socket vai desk cho các màn trong khung (Chọn sàn, Giám sát…).
 */
export function VenueDeskStatus() {
  const { data: context } = useVenueContext();
  const { link } = useVenueStatus();
  useVenueSocket("desk");

  return (
    <>
      <span className="evpick" title="Giải và ngày của gói ngày trên laptop">
        <span className="nm">{context ? `${context.eventName} · Ngày ${context.day}` : "Laptop chưa có gói ngày"}</span>
      </span>
      <Badge tone={link === "online" ? "ok" : "red"}>{link === "online" ? "Đã nối laptop" : "Mất nối laptop"}</Badge>
      <OutboxBadge />
    </>
  );
}

/**
 * Số lệnh chờ lên cloud. Cloud từ chối một lệnh thì hàng dừng: badge đỏ kèm lý do (di chuột để xem) và nút "Gửi lại"
 * để venue gửi lại lệnh đầu hàng sau khi đã xử lý phía cloud. Chưa nhận trạng thái từ laptop hoặc mất nối thì không
 * biết hàng lệnh: badge ghi "chưa rõ", không báo đã đồng bộ. `buttonClass`: kiểu nút của màn đặt badge.
 */
export function OutboxBadge({ buttonClass = "btn sm" }: { buttonClass?: string }) {
  const { outbox } = useVenueStatus();
  const retry = useRetryOutbox();
  if (!outbox) return <Badge tone="neutral">Chưa rõ đồng bộ cloud</Badge>;
  return (
    <>
      <span title={outbox.error ?? undefined}>
        <Badge tone={outbox.error ? "red" : outbox.pending > 0 ? "pending" : "outline"}>
          {outbox.error ? `Lệnh lên cloud bị dừng · ${outbox.pending} lệnh chờ` : outbox.pending > 0 ? `Chờ lên cloud: ${outbox.pending}` : "Đã đồng bộ cloud"}
        </Badge>
      </span>
      {outbox.error && (
        <button type="button" className={buttonClass} disabled={retry.isPending} title={outbox.error} onClick={() => retry.mutate()}>
          Gửi lại
        </button>
      )}
    </>
  );
}

/** Thẻ giải ở chân Sidebar khi chạy trên laptop sân: giải của gói ngày thay cho giải trên cloud. */
export function VenueEventCard() {
  const { data: context } = useVenueContext();
  if (!context) return null;
  return (
    <div className="livecard" title={context.eventName}>
      <span className="lv">{`Laptop sân · Ngày ${context.day}`}</span>
      <b>{context.eventName}</b>
    </div>
  );
}
