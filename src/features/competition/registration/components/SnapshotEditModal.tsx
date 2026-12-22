"use client";

import { useState } from "react";
import { Alert, Button, Field, FormGrid, ImageUpload, Input, Modal, Segmented } from "@/components/ui";
import type { Gender } from "@/types/domain";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";

/** Sửa bản chụp dữ liệu VĐV của hồ sơ trong giải này; hồ sơ gốc ở CLB không đổi. */
export function SnapshotEditModal({ registration: r, actions, onClose }: { registration: RegistrationDTO; actions: RegistrationActions; onClose: () => void }) {
  const a = r.athlete;
  const [form, setForm] = useState({ full_name: a.fullName, dob: a.dob ?? "", gender: a.gender, cccd: a.cccd, front: a.cccdFront, back: a.cccdBack, avatar: a.avatar });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const [tried, setTried] = useState(false);
  const save = actions.updateSnapshot;
  const nameError = tried && !form.full_name.trim() ? "Họ tên không được để trống." : undefined;

  const submit = () => {
    setTried(true);
    if (!form.full_name.trim()) return;
    save.mutate(
      {
        id: r.id,
        snapshot: {
          full_name: form.full_name,
          dob: form.dob || null,
          gender: form.gender,
          cccd: form.cccd,
          cccd_front_url: form.front,
          cccd_back_url: form.back,
          avatar_url: form.avatar,
        },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`${a.fullName} · ${r.category.name}`}
      title="Sửa bản chụp đăng ký"
      note="Hồ sơ gốc giữ nguyên."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="dark" loading={save.isPending} onClick={submit}>
            Lưu bản chụp
          </Button>
        </>
      }
    >
      <Alert tone="info">
        Thay đổi chỉ áp dụng cho <b>bản chụp đăng ký của giải này</b>. Sơ đồ, lịch, cân và huy chương dùng dữ liệu mới; hồ sơ gốc của VĐV ở đơn vị giữ nguyên.
        Không đổi được đơn vị.
      </Alert>
      <FormGrid>
        <Field label="Họ tên" required full error={nameError}>
          <Input invalid={!!nameError} value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
        </Field>
        <Field label="Ngày sinh">
          <Input type="date" value={form.dob} onChange={(e) => set("dob", e.target.value)} />
        </Field>
        <Field label="Giới tính" as="div">
          <Segmented<Gender>
            label="Giới tính"
            value={form.gender}
            onChange={(g) => set("gender", g)}
            options={[
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
            ]}
          />
        </Field>
        <Field label="CCCD">
          <Input value={form.cccd} onChange={(e) => set("cccd", e.target.value)} />
        </Field>
        <Field label="Đơn vị (không đổi)" as="div">
          <Input value={r.unit.name} readOnly style={{ background: "var(--greyBg)" }} />
        </Field>
      </FormGrid>
      <div className="doc-grid">
        <Field label="CCCD mặt trước" as="div">
          <ImageUpload kind="athlete_cccd" value={form.front} previewUrl={form.front === a.cccdFront ? a.cccdFrontView : undefined} onChange={(v) => set("front", v)} />
        </Field>
        <Field label="CCCD mặt sau" as="div">
          <ImageUpload kind="athlete_cccd" value={form.back} previewUrl={form.back === a.cccdBack ? a.cccdBackView : undefined} onChange={(v) => set("back", v)} />
        </Field>
        <Field label="Ảnh 3×4" as="div">
          <ImageUpload kind="athlete_avatar" shape="r34" value={form.avatar} onChange={(v) => set("avatar", v)} />
        </Field>
      </div>
    </Modal>
  );
}
