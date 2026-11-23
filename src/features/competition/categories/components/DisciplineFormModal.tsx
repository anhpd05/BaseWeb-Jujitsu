"use client";

import { useState } from "react";
import { Button, Field, FormGrid, Input, Modal, Switch, Textarea } from "@/components/ui";
import { useToast } from "@/store/toast";
import type { DisciplineSummary } from "@/api/competition/categories";
import { useSaveDiscipline } from "../hooks";

export function DisciplineFormModal({ discipline: d, nextOrder, onClose }: { discipline?: DisciplineSummary; nextOrder: number; onClose: () => void }) {
  const toast = useToast();
  const save = useSaveDiscipline();
  const [f, setF] = useState({
    code: d?.code ?? "",
    name: d?.name ?? "",
    shortCode: d?.shortCode ?? "",
    description: d?.description ?? "",
    order: String(d?.displayOrder ?? nextOrder),
    isActive: d?.isActive ?? true,
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = () => {
    if (!f.code.trim() || !f.name.trim()) return toast("Cần nhập Code và Tên tiếng Việt.", "err");
    save.mutate(
      { id: d?.id ?? null, input: { code: f.code, name: f.name, shortCode: f.shortCode, description: f.description, displayOrder: +f.order, isActive: f.isActive } },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Loại hình thi đấu"
      title={d ? "Sửa loại hình" : "Thêm loại hình"}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            {d ? "Lưu loại hình" : "Thêm loại hình"}
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Code" required>
          <Input className="mono" value={f.code} onChange={set("code")} placeholder="NE_WAZA" />
        </Field>
        <Field label="Tên tiếng Việt" required>
          <Input value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Tên viết tắt (short code)">
          <Input value={f.shortCode} onChange={set("shortCode")} placeholder="NW" />
        </Field>
        <Field label="Thứ tự hiển thị">
          <Input type="number" value={f.order} onChange={set("order")} />
        </Field>
        <Field label="Mô tả" full>
          <Textarea style={{ minHeight: 80 }} value={f.description} onChange={set("description")} />
        </Field>
        <Field label="Trạng thái" as="div">
          <Switch on={f.isActive} label={f.isActive ? "Đang bật" : "Đang tắt"} onToggle={() => setF((x) => ({ ...x, isActive: !x.isActive }))} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
