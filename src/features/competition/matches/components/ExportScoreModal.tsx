"use client";

import { useState } from "react";
import { Button, EmptyState, ErrorState, Field, LoadingState, Modal, Select } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useDays, useExportScoreHistory } from "../hooks";

/** Xuất lịch sử điểm của ngày thi đấu thực tế trong giải đang chọn. */
export function ExportScoreModal({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const daysQ = useDays(eventId);
  const days = daysQ.data;
  const [picked, setPicked] = useState("");
  const day = days?.find((d) => String(d.day) === picked) ?? days?.[0];
  const exp = useExportScoreHistory();
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Điểm theo trận"
      title="Xuất lịch sử điểm"
      note={day && !daysQ.isError ? "Chọn ngày thi đấu để xuất toàn bộ điểm theo trận của ngày đó." : undefined}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          {day && !daysQ.isError && (
            <Button variant="dark" icon="download" loading={exp.isPending} loadingText="Đang gửi yêu cầu…" onClick={() => exp.mutate({ eventId, day: day.day }, { onSuccess: onClose })}>
              Xuất lịch sử điểm
            </Button>
          )}
        </>
      }
    >
      {daysQ.isError ? (
        <ErrorState what="danh sách ngày thi đấu" onRetry={() => daysQ.refetch()} />
      ) : !days ? (
        <LoadingState />
      ) : !day ? (
        <EmptyState title="Chưa có ngày thi đấu">Tạo sàn và lưu lịch thi đấu trước khi xuất lịch sử điểm.</EmptyState>
      ) : (
        <Field label="Ngày thi đấu">
          <Select value={String(day.day)} onChange={(e) => setPicked(e.target.value)} options={days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` }))} />
        </Field>
      )}
    </Modal>
  );
}
