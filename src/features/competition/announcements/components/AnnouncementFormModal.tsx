"use client";

import { useState } from "react";
import { Button, Field, FormGrid, ImageUpload, Input, Label, Modal, Select, Switch, Textarea } from "@/components/ui";
import { MatchAthleteFields } from "@/features/competition/content";
import type { AnnouncementType } from "@/types/domain";
import type { Announcement } from "@/api/competition/announcements";
import { useSaveAnnouncement } from "../hooks";
import { ANNOUNCEMENT_TYPES } from "../model";

// Hộp thoại tạo / sửa thông báo của giải; lỗi nhập hiện ngay dưới từng ô sau lần bấm lưu đầu tiên.
export function AnnouncementFormModal({ eventId, announcement: n, position, onClose }: {
  eventId: string;
  announcement?: Announcement;
  /** Current 1-based position (or the next free one for a new item). */
  position: number;
  onClose: () => void;
}) {
  const save = useSaveAnnouncement();
  const [f, setF] = useState({
    type: n?.type ?? ("GENERAL" as AnnouncementType),
    order: String(position),
    title: n?.title ?? "",
    visible: n?.isVisible ?? true,
    body: n?.body ?? "",
    image: n?.image ?? null,
    matchId: n?.matchId ?? "",
    athleteId: n?.athleteId ? String(n.athleteId) : "",
    // Chỉ khi tạo mới; sửa thông báo không gửi đẩy lại (dùng nút Gửi đẩy ở danh sách).
    sendPush: false,
  });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const titleErr = f.title.trim() ? undefined : "Nhập tiêu đề.";
  const bodyErr = f.body.trim() || f.image ? undefined : "Cần ít nhất nội dung chữ hoặc một ảnh.";
  const pushErr = f.sendPush && !f.visible ? "Thông báo đang lưu ẩn thì không gửi đẩy được. Bật Hiển thị hoặc bỏ chọn gửi đẩy." : undefined;
  const show = (e?: string) => (tried ? e : undefined);

  const submit = () => {
    if (titleErr || bodyErr || pushErr) return setTried(true);
    save.mutate(
      {
        eventId,
        id: n?.id ?? null,
        input: {
          type: f.type,
          title: f.title,
          body: f.body,
          image: f.image,
          matchId: f.matchId || null,
          athleteId: f.athleteId ? +f.athleteId : null,
          isVisible: f.visible,
          position: +f.order || 1,
          sendPush: !n && f.sendPush,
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
      eyebrow={n ? n.title : "Thông báo"}
      title={n ? "Sửa thông báo" : "Tạo thông báo"}
      note="Cần ít nhất nội dung chữ hoặc ảnh."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            {n ? "Lưu thông báo" : "Đăng thông báo"}
          </Button>
        </>
      }
    >
      <div className="split an-form">
        <div className="field">
          <Label>Ảnh minh họa</Label>
          <ImageUpload kind="announcement" value={f.image} onChange={(v) => set("image", v)} placeholder="ẢNH HIỆN CÓ" />
        </div>
        <FormGrid>
          <Field label="Loại" as="div">
            <Select
              aria-label="Loại thông báo"
              value={f.type}
              onChange={(e) => set("type", e.target.value as AnnouncementType)}
              options={(Object.keys(ANNOUNCEMENT_TYPES) as AnnouncementType[]).map((k) => ({ value: k, label: ANNOUNCEMENT_TYPES[k].label }))}
            />
          </Field>
          <Field label="Thứ tự">
            <Input type="number" min={1} value={f.order} onChange={(e) => set("order", e.target.value)} />
          </Field>
          <Field label="Tiêu đề" required full error={show(titleErr)}>
            <Input value={f.title} invalid={!!show(titleErr)} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <MatchAthleteFields eventId={eventId} matchId={f.matchId} athleteId={f.athleteId} onChange={(links) => setF((x) => ({ ...x, ...links }))} />
          <Field label="Hiển thị" full as="div">
            <Switch on={f.visible} label={f.visible ? "Hiển thị ngay" : "Lưu ẩn"} onToggle={() => set("visible", !f.visible)} />
          </Field>
          {!n && (
            <Field label="Thông báo đẩy" full as="div" error={show(pushErr)}>
              <Switch
                on={f.sendPush}
                label={f.sendPush ? "Gửi tới máy của fan đang theo dõi giải" : "Không gửi"}
                onToggle={() => set("sendPush", !f.sendPush)}
              />
            </Field>
          )}
        </FormGrid>
      </div>
      <Field label="Nội dung" hint="không bắt buộc nếu có ảnh" error={show(bodyErr)}>
        <Textarea className="an-text" value={f.body} aria-invalid={!!show(bodyErr)} onChange={(e) => set("body", e.target.value)} />
      </Field>
    </Modal>
  );
}
