"use client";

import { Badge } from "@/components/ui";
import { useVenueContext, useVenueSocket } from "../hooks";
import { useVenueStatus } from "../socket";

/**
 * Topbar khu trọng tài chính ở chế độ venue: giải và ngày của gói ngày trên laptop, trạng thái nối laptop, số lệnh chờ
 * lên cloud. Giữ socket vai desk cho các màn trong khung (Chọn sàn, Giám sát…).
 */
export function VenueDeskStatus() {
  const { data: context } = useVenueContext();
  const { link, outbox } = useVenueStatus();
  useVenueSocket("desk");

  return (
    <>
      <span className="evpick" title="Giải và ngày của gói ngày trên laptop">
        <span className="nm">{context ? `${context.eventName} · Ngày ${context.day}` : "Laptop chưa có gói ngày"}</span>
      </span>
      <Badge tone={link === "online" ? "ok" : "red"}>{link === "online" ? "Đã nối laptop" : "Mất nối laptop"}</Badge>
      <Badge tone={outbox.error ? "red" : outbox.pending > 0 ? "pending" : "outline"}>
        {outbox.error ? "Lệnh lên cloud bị dừng" : `Chờ lên cloud: ${outbox.pending}`}
      </Badge>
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
