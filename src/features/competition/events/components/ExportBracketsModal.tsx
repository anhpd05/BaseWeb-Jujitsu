"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Badge, Button, EmptyState, ErrorState, LinkButton, LoadingState, Modal } from "@/components/ui";
import { listBracketCategories, type EventSummary } from "@/api/competition/events";
import { useExportBrackets } from "../hooks";

/** Chọn nội dung đưa vào file Excel bảng đấu; mặc định chọn hết. */
export function ExportBracketsModal({ event: e, onClose }: { event: EventSummary; onClose: () => void }) {
  const catsQ = useQuery({ queryKey: ["events", e.id, "bracket-categories"], queryFn: () => listBracketCategories(e.id), enabled: !!e.id });
  const cats = catsQ.data ?? [];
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
      eyebrow={e.name}
      title="Xuất Excel bảng đấu"
      note={selected.size ? "Mỗi nội dung được xuất vào một trang tính." : catsQ.data?.length ? "Chọn ít nhất một nội dung để xuất." : undefined}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="dark"
            icon="download"
            disabled={catsQ.isError || !catsQ.data || !selected.size}
            loading={exp.isPending}
            loadingText="Đang tạo file…"
            onClick={() => exp.mutate({ eventId: e.id, categories: cats.filter((c) => selected.has(c.id)) }, { onSuccess: onClose })}
          >
            Xuất file Excel
          </Button>
        </>
      }
    >
      {catsQ.isError ? (
        <ErrorState what="danh sách nội dung" onRetry={() => catsQ.refetch()} />
      ) : catsQ.isPending ? (
        <LoadingState />
      ) : cats.length === 0 ? (
        <EmptyState title="Chưa có sơ đồ">Giải chưa có nội dung nào có sơ đồ để xuất.</EmptyState>
      ) : (
        <>
          <div className="row sb">
            <span>Đã chọn <b>{selected.size}</b> nội dung</span>
            <div className="row">
              <LinkButton onClick={() => setPicked(new Set(cats.map((c) => c.id)))}>Chọn tất cả</LinkButton>
              <LinkButton onClick={() => setPicked(new Set())}>Bỏ chọn</LinkButton>
            </div>
          </div>
          <div className="card">
            {cats.map((c) => (
              <label key={c.id} className="lrow check">
                <input type="checkbox" checked={selected.has(c.id)} onChange={() => toggle(c.id)} />
                <span className="grow">{c.name}</span>
                {c.draft && <Badge tone="pending">Bản nháp</Badge>}
              </label>
            ))}
          </div>
          {cats.some((c) => c.draft && selected.has(c.id)) && (
            <Alert tone="warn">File có sơ đồ <b>bản nháp</b> — chưa phải dữ liệu đã công khai.</Alert>
          )}
        </>
      )}
    </Modal>
  );
}
