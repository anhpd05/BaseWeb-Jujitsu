"use client";

import type { ReactNode } from "react";
import { Access } from "@/components/layout/Access";
import { Button, Card, EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { PERMS } from "@/lib/permissions";
import type { useCurrentEvent } from "../hooks";

/**
 * Cổng cho màn phụ thuộc "giải đang làm việc": đang tải danh sách giải thì hiện LoadingState, lỗi thì ErrorState có Thử lại,
 * chưa có giải nào thì EmptyState dẫn tới Tạo giải; có giải thì vẽ `children`. Đặt dưới PageHeader của màn.
 */
export function EventBoundary({ ev, children }: { ev: ReturnType<typeof useCurrentEvent>; children?: ReactNode }) {
  if (ev.isPending) return <Card><LoadingState label="Đang tải giải đấu…" /></Card>;
  if (ev.isError) return <ErrorState what="danh sách giải" onRetry={() => ev.refetch()} />;
  if (!ev.event) {
    return (
      <Card>
        <EmptyState title="Chưa có giải đấu">
          Tạo giải đầu tiên để bắt đầu quản lý nội dung, sơ đồ và lịch thi đấu.
          <Access perm={PERMS.EVENTS_CREATE}>
            {(canCreate) => canCreate ? (
              <Button variant="primary" icon="plus" href="/btc/events/new">Tạo giải</Button>
            ) : (
              <Access perm={PERMS.EVENTS_LIST} hide>
                <Button href="/btc/events">Mở danh sách giải</Button>
              </Access>
            )}
          </Access>
        </EmptyState>
      </Card>
    );
  }
  return <>{children}</>;
}
