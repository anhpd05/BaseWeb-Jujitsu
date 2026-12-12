"use client";

import { useState } from "react";
import { Button, Field, FormGrid, Input, Modal } from "@/components/ui";
import type { Club } from "@/api/competition/clubs";
import { isVnPhone } from "@/lib/validate";
import { useSaveClub } from "../hooks";

/** Tạo hoặc sửa CLB; lỗi nhập hiện dưới từng ô, lỗi máy chủ hiện qua toast. */
export function ClubFormModal({ club, onClose }: { club?: Club; onClose: () => void }) {
  const [f, setF] = useState({ name: club?.name ?? "", shortName: club?.shortName ?? "", email: club?.email ?? "", city: club?.city ?? "", contactPhone: club?.contactPhone ?? "", contactName: club?.contactName ?? "" });
  const [tried, setTried] = useState(false);
  const save = useSaveClub();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const nameError = !f.name.trim() ? "Nhập tên CLB." : undefined;
  const emailError = f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? "Email liên hệ chưa đúng định dạng." : undefined;
  const shortError = f.shortName.length > 32 ? "Tên viết tắt tối đa 32 ký tự." : undefined;
  const phoneError = f.contactPhone.trim() && !isVnPhone(f.contactPhone) ? "Số điện thoại cần 10 số, bắt đầu bằng 0 (hoặc +84)." : undefined;

  const submit = () => {
    setTried(true);
    if (nameError || emailError || shortError || phoneError) return;
    // Bỏ khoảng trắng đầu/cuối trước khi lưu, để tìm kiếm và so trùng tên CLB không lệch vì dấu cách.
    const input = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])) as typeof f;
    save.mutate({ id: club?.id ?? null, input }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={club ? `${club.name} · ID ${club.id}` : "CLB mới"}
      title={club ? "Sửa CLB" : "Tạo CLB"}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            {club ? "Lưu" : "Tạo CLB"}
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Tên CLB" required full error={tried ? nameError : undefined}>
          <Input invalid={tried && !!nameError} value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Tên viết tắt" hint={`${f.shortName.length}/32`} error={tried ? shortError : undefined}>
          <Input invalid={tried && !!shortError} maxLength={32} value={f.shortName} onChange={set("shortName")} />
        </Field>
        <Field label="Thành phố">
          <Input value={f.city} onChange={set("city")} />
        </Field>
        <Field label="Số điện thoại" error={tried ? phoneError : undefined}>
          <Input invalid={tried && !!phoneError} type="tel" inputMode="tel" value={f.contactPhone} onChange={set("contactPhone")} placeholder="0912345678" />
        </Field>
        <Field label="Email liên hệ" hint="không bắt buộc" error={tried ? emailError : undefined}>
          <Input invalid={tried && !!emailError} type="email" value={f.email} onChange={set("email")} placeholder="ten.clb@example.vn" />
        </Field>
        <Field label="Người đại diện / liên hệ" full>
          <Input value={f.contactName} onChange={set("contactName")} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
