"use client";

import Link from "next/link";
import { Badge, Button, WarnChip } from "@/components/ui";
import { useClearOutboxWarning, useRetryOutbox, useVenueContext, useVenueSocket } from "../hooks";
import { useVenueStatus } from "../socket";

/**
 * Topbar khu trọng tài chính ở chế độ venue: giải và số ngày lịch venue đang giữ, trạng thái nối laptop, số lệnh chờ
 * lên cloud. Giữ socket vai desk cho các màn trong khung (Chọn sàn, Giám sát…).
 */
export function VenueDeskStatus() {
  const { data: context, isPending, isError } = useVenueContext();
  const link = useVenueStatus((s) => s.link);
  useVenueSocket("desk");
  const label = isError ? "Không tải được lịch thi đấu" : isPending ? "Đang tải lịch thi đấu…" : context ? `${context.eventName} · ${context.days.length} ngày` : "Chưa chọn giải";

  return (
    <>
      {/* Đổi giải ở màn Chọn sàn, như ô giải trên cloud mở hộp đổi giải */}
      <Link className="evpick" href="/headjudge/tournaments" title="Đổi giải ở màn Chọn sàn">
        <span className="nm">{label}</span>
      </Link>
      <Badge tone={link === "online" ? "ok" : link === "connecting" ? "pending" : "red"}>
        {link === "online" ? "Đã nối laptop" : link === "connecting" ? "Đang nối laptop…" : "Mất kết nối laptop"}
      </Badge>
      <OutboxBadge />
    </>
  );
}

/**
 * Số lệnh chờ lên cloud. Cloud từ chối một lệnh thì hàng dừng: badge đỏ kèm lý do (di chuột để xem) và nút "Gửi lại"
 * để venue gửi lại lệnh đầu hàng sau khi đã xử lý phía cloud. Chưa nhận trạng thái từ laptop hoặc mất nối thì không
 * biết hàng lệnh: badge ghi "chưa rõ", không báo đã đồng bộ. Venue bỏ một lệnh cloud không nhận (rời trận mà trận đang
 * do venue khác giữ) thì hàng không dừng: chip vàng nêu lệnh đó tới khi bàn bấm "Đã xem".
 */
export function OutboxBadge() {
  const { outbox } = useVenueStatus();
  const retry = useRetryOutbox();
  const clearWarning = useClearOutboxWarning();
  if (!outbox) return <Badge tone="neutral">Chưa rõ trạng thái đồng bộ</Badge>;
  return (
    <>
      <span title={outbox.error ?? undefined}>
        <Badge tone={outbox.error ? "red" : outbox.pending > 0 ? "pending" : "outline"}>
          {outbox.error ? `Đồng bộ bị gián đoạn · ${outbox.pending} thao tác chờ` : outbox.pending > 0 ? `Chờ đồng bộ: ${outbox.pending}` : "Đã đồng bộ"}
        </Badge>
      </span>
      {outbox.error && (
        <Button size="sm" icon="refresh" loading={retry.isPending} title={outbox.error} onClick={() => retry.mutate()}>
          Gửi lại
        </Button>
      )}
      {outbox.warning && (
        <>
          <WarnChip>{outbox.warning}</WarnChip>
          <Button size="sm" loading={clearWarning.isPending} onClick={() => clearWarning.mutate()}>
            Đã xem
          </Button>
        </>
      )}
    </>
  );
}

/** Thẻ giải ở chân Sidebar khi chạy trên laptop sân: giải venue đang giữ thay cho giải trên cloud. */
export function VenueEventCard() {
  const { data: context } = useVenueContext();
  if (!context) return null;
  return (
    <div className="livecard" title={context.eventName}>
      <span className="lv">{`Venue · ${context.days.length} ngày`}</span>
      <b>{context.eventName}</b>
    </div>
  );
}
