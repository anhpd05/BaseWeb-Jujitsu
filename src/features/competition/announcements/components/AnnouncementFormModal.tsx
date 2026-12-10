"use client";

import { useState } from "react";
import { Alert, Button, Field, FormGrid, Icon, Input, Label, LinkButton, Modal, Select, Switch, Textarea } from "@/components/ui";
import { IMAGE_ACCEPT } from "@/api/competition/uploads";
import { useImageUpload } from "@/lib/use-image-upload";
import type { AnnouncementType } from "@/types/domain";
import type { Announcement } from "@/api/competition/announcements";
import { useSaveAnnouncement } from "../hooks";
import { ANNOUNCEMENT_TYPES, isImageUrl } from "../model";

export function AnnouncementFormModal({ eventId, announcement: n, position, onClose }: {
  eventId: string;
  announcement?: Announcement;
  /** Current 1-based position (or the next free one for a new item). */
  position: number;
  onClose: () => void;
}) {
  const imageUpload = useImageUpload("announcement");
  const save = useSaveAnnouncement();
  const [f, setF] = useState({
    type: n?.type ?? ("GENERAL" as AnnouncementType),
    order: String(position),
    title: n?.title ?? "",
    visible: n?.isVisible ?? true,
    body: n?.body ?? "",
    image: n?.image ?? null,
    // Chỉ khi tạo mới; sửa thông báo không gửi đẩy lại (dùng nút Gửi đẩy ở danh sách).
    sendPush: false,
  });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const errs: string[] = [];
  if (!f.title.trim()) errs.push("Nhập tiêu đề.");
  if (!f.body.trim() && !f.image) errs.push("Cần ít nhất nội dung chữ hoặc một ảnh.");
  if (f.sendPush && !f.visible) errs.push("Thông báo đang lưu ẩn thì không gửi đẩy được. Bật Hiển thị hoặc bỏ chọn gửi đẩy.");

  const submit = () => {
    if (errs.length) return setTried(true);
    save.mutate(
      {
        eventId,
        id: n?.id ?? null,
        input: { type: f.type, title: f.title, body: f.body, image: f.image, isVisible: f.visible, position: +f.order || 1, sendPush: !n && f.sendPush },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Thông báo"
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
      {tried && errs.length > 0 && (
        <Alert tone="err" icon={null}>
          {errs.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}
      <div className="split an-form">
        <div className="field">
          <Label>Ảnh minh họa</Label>
          <label className="upload an-upload" aria-busy={imageUpload.busy}>
            <input
              aria-label="Chọn ảnh minh họa"
              type="file"
              accept={IMAGE_ACCEPT}
              disabled={imageUpload.busy}
              onChange={async (e) => {
                const input = e.currentTarget;
                const file = input.files?.[0];
                if (!file) return;
                const url = await imageUpload.pick(file);
                input.value = ""; // chọn lại đúng file cũ (sau khi gỡ) vẫn kích hoạt onChange
                if (url) set("image", url);
              }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cloudinary, không qua next/image */}
            {isImageUrl(f.image) && <img src={f.image!} alt="" />}
            {f.image && !isImageUrl(f.image) && <div className="ph-doc">ẢNH HIỆN CÓ</div>}
            <Icon name="image" />
            <span>{imageUpload.busy ? "Đang tải lên…" : "PNG/JPG/WebP · tối đa 4 MB"}</span>
          </label>
          {f.image && <LinkButton onClick={() => set("image", null)}>Gỡ ảnh</LinkButton>}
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
          <Field label="Tiêu đề" required full>
            <Input value={f.title} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label="Hiển thị" full as="div">
            <Switch on={f.visible} label={f.visible ? "Hiển thị ngay" : "Lưu ẩn"} onToggle={() => set("visible", !f.visible)} />
          </Field>
          {!n && (
            <Field label="Thông báo đẩy" full as="div">
              <Switch
                on={f.sendPush}
                label={f.sendPush ? "Gửi tới máy của fan đang theo dõi giải" : "Không gửi"}
                onToggle={() => set("sendPush", !f.sendPush)}
              />
            </Field>
          )}
        </FormGrid>
      </div>
      <div className="field">
        <Label hint="không bắt buộc nếu có ảnh">Nội dung</Label>
        <Textarea className="an-text" aria-label="Nội dung thông báo" value={f.body} onChange={(e) => set("body", e.target.value)} />
      </div>
    </Modal>
  );
}
