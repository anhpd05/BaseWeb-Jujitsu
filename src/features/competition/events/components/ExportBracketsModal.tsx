"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Badge, Button, EmptyState, LinkButton, Modal } from "@/components/ui";
import { listBracketCategories, type EventSummary } from "@/api/competition/events";
import { useExportBrackets } from "../hooks";

/** Pick which brackets go into the Excel export. All are selected at first. */
export function ExportBracketsModal({ event: e, onClose }: { event: EventSummary; onClose: () => void }) {
  const { data: cats = [] } = useQuery({ queryKey: ["events", e.id, "bracket-categories"], queryFn: () => listBracketCategories(e.id) });
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const selected = picked ?? new Set(cats.map((c) => c.id));
  const exp = useExportBrackets();
  const toggle = (id: string) => {
    const n = new Set(selected);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    setPicked(n);
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Xuất Excel bảng đấu"
      title={e.name}
      note="Một file, mỗi nội dung một sheet."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="dark"
            icon="download"
            disabled={!selected.size}
            loading={exp.isPending}
            loadingText="Đang tạo file…"
            onClick={() => exp.mutate({ eventId: e.id, categoryIds: [...selected] }, { onSuccess: onClose })}
          >
            Xuất file Excel
          </Button>
        </>
      }
    >
      {cats.length === 0 && <EmptyState>Giải chưa có nội dung nào có sơ đồ.</EmptyState>}
      <div className="row sb">
        <span style={{ fontSize: 13 }}>
          Đã chọn <b>{selected.size}</b> nội dung
        </span>
        <div className="row">
          <LinkButton onClick={() => setPicked(new Set(cats.map((c) => c.id)))}>Chọn tất cả</LinkButton>
          <LinkButton onClick={() => setPicked(new Set())}>Bỏ chọn</LinkButton>
        </div>
      </div>
      <div className="card">
        {cats.map((c) => (
          <label key={c.id} className="lrow check" style={{ cursor: "pointer" }}>
            <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
            <span className="grow">{c.name}</span>
            {c.draft && <Badge tone="pending">Bản nháp</Badge>}
          </label>
        ))}
      </div>
      {cats.some((c) => c.draft && selected.has(c.id)) && (
        <Alert tone="warn">
          File có sơ đồ <b>bản nháp</b> — chưa phải dữ liệu đã công khai.
        </Alert>
      )}
    </Modal>
  );
}
