"use client";

import { useState } from "react";
import { Button, Field, FormGrid, Input, Modal, Switch, Textarea } from "@/components/ui";
import type { DisciplineSummary } from "@/api/competition/categories";
import { useSaveDiscipline } from "../hooks";

/** Tạo hoặc sửa loại hình thi đấu trong danh mục, báo lỗi tại trường thiếu thông tin. */
export function DisciplineFormModal({ discipline: d, nextOrder, onClose }: { discipline?: DisciplineSummary; nextOrder: number; onClose: () => void }) {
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

  const [tried, setTried] = useState(false);
  const codeMissing = !f.code.trim();
  const nameMissing = !f.name.trim();
  const submit = () => {
    if (codeMissing || nameMissing) return setTried(true);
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
      eyebrow={d?.name ?? "Loại hình thi đấu"}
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
        <Field label="Mã loại hình" required error={tried && codeMissing ? "Nhập mã loại hình." : undefined}>
          <Input className="mono" invalid={tried && codeMissing} value={f.code} onChange={set("code")} placeholder="NE_WAZA" />
        </Field>
        <Field label="Tên tiếng Việt" required error={tried && nameMissing ? "Nhập tên loại hình." : undefined}>
          <Input invalid={tried && nameMissing} value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Tên viết tắt">
          <Input value={f.shortCode} onChange={set("shortCode")} placeholder="NW" />
        </Field>
        <Field label="Thứ tự hiển thị">
          <Input type="number" value={f.order} onChange={set("order")} />
        </Field>
        <Field label="Mô tả" full>
          <Textarea rows={3} value={f.description} onChange={set("description")} />
        </Field>
        <Field label="Trạng thái" as="div">
          <Switch on={f.isActive} label={f.isActive ? "Đang bật" : "Đang tắt"} onToggle={() => setF((x) => ({ ...x, isActive: !x.isActive }))} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
