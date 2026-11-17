"use client";

import { useState } from "react";
import { Button, Field, Modal, Select } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useDays, useExportScoreHistory } from "../hooks";

export function ExportScoreModal({ eventId, onClose }: { eventId: string; onClose: () => void }) {
  const { data: days = [] } = useDays();
  const [day, setDay] = useState("1");
  const exp = useExportScoreHistory();
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Xuất file"
      title="Lịch sử điểm theo ngày"
      note="Tải file qua route xuất dữ liệu."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="dark" icon="download" loading={exp.isPending} loadingText="Đang tạo file…" onClick={() => exp.mutate({ eventId, day: +day }, { onSuccess: onClose })}>
            Tải lịch sử điểm
          </Button>
        </>
      }
    >
      <Field label="Ngày thi đấu" as="div">
        <Select value={day} onChange={(e) => setDay(e.target.value)} options={days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` }))} />
      </Field>
    </Modal>
  );
}
