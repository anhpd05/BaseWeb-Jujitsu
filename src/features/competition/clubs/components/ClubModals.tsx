"use client";

import { useState } from "react";
import { Alert, Button, Field, FormGrid, Input, Modal } from "@/components/ui";
import type { Club } from "@/api/competition/clubs";
import { isVnPhone } from "@/lib/validate";
import { useSaveClub } from "../hooks";

/** Create (club undefined) or edit a club record. */
export function ClubFormModal({ club, onClose }: { club?: Club; onClose: () => void }) {
  const [f, setF] = useState({ name: club?.name ?? "", shortName: club?.shortName ?? "", email: club?.email ?? "", city: club?.city ?? "", contactPhone: club?.contactPhone ?? "", contactName: club?.contactName ?? "" });
  const [tried, setTried] = useState(false);
  const save = useSaveClub();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const errs: string[] = [];
  if (!f.name.trim()) errs.push("Nhập tên CLB.");
  if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) errs.push("Email liên hệ chưa đúng định dạng.");
  if (f.shortName.length > 32) errs.push("Tên viết tắt tối đa 32 ký tự.");
  if (f.contactPhone.trim() && !isVnPhone(f.contactPhone)) errs.push("Số điện thoại cần 10 số, bắt đầu bằng 0 (hoặc +84).");

  const submit = () => {
    if (errs.length) return setTried(true);
    // Bỏ khoảng trắng đầu/cuối trước khi lưu, để tìm kiếm và so trùng tên CLB không lệch vì dấu cách.
    const input = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])) as typeof f;
    save.mutate({ id: club?.id ?? null, input }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={club ? `ID ${club.id}` : "CLB"}
      title={club ? "Sửa CLB" : "Tạo CLB"}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            {club ? "Lưu thay đổi" : "Tạo CLB"}
          </Button>
        </>
      }
    >
      {tried && errs.length > 0 && (
        <Alert tone="err" icon={null}>
          {errs.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}
      <FormGrid>
        <Field label="Tên CLB" required full>
          <Input value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Tên viết tắt" hint={`${f.shortName.length}/32`}>
          <Input maxLength={32} value={f.shortName} onChange={set("shortName")} />
        </Field>
        <Field label="Thành phố">
          <Input value={f.city} onChange={set("city")} />
        </Field>
        <Field label="Số điện thoại">
          <Input type="tel" inputMode="tel" value={f.contactPhone} onChange={set("contactPhone")} placeholder="0912345678" />
        </Field>
        <Field label="Email liên hệ" hint="không bắt buộc">
          <Input type="email" value={f.email} onChange={set("email")} placeholder="ten.clb@example.vn" />
        </Field>
        <Field label="Người đại diện / liên hệ" full>
          <Input value={f.contactName} onChange={set("contactName")} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
