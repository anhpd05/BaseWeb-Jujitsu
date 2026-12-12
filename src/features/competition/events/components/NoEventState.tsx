"use client";

import { Access } from "@/components/layout/Access";
import { StateFrame } from "@/components/layout/PageStates";
import { Button } from "@/components/ui";
import { PERMS } from "@/lib/permissions";

// Màn BTC khi hệ thống chưa có giải nào: báo rõ thay vì trang trắng hay bảng rỗng; nút Tạo giải chỉ hiện cho người có quyền.
export function NoEventState() {
  return (
    <StateFrame title="Chưa có giải đấu nào">
      <span>Màn này làm việc theo giải đang chọn. Tạo giải đầu tiên rồi quay lại.</span>
      <div className="st-acts">
        <Access perm={PERMS.EVENTS_CREATE} hide>
          <Button variant="primary" icon="plus" href="/btc/events/new">
            Tạo giải
          </Button>
        </Access>
        <Button href="/btc/events">Danh sách giải</Button>
      </div>
    </StateFrame>
  );
}
