"use client";

import { useState } from "react";
import { Alert, Button, Field, FormGrid, Icon, Input, Label, LinkButton, Modal, Select, Switch, Textarea, useToast } from "@/components/ui";
import type { AnnouncementType } from "@/types/domain";
import type { Announcement } from "@/api/competition/announcements";
import { useSaveAnnouncement } from "../hooks";
import { ANNOUNCEMENT_TYPES, isImageUrl } from "../model";

const toolBtn = { width: 28, height: 28 };

export function AnnouncementFormModal({ eventId, announcement: n, position, onClose }: {
  eventId: string;
  announcement?: Announcement;
  /** Current 1-based position (or the next free one for a new item). */
  position: number;
  onClose: () => void;
}) {
  const toast = useToast();
  const save = useSaveAnnouncement();
  const [f, setF] = useState({ type: n?.type ?? ("GENERAL" as AnnouncementType), order: String(position), title: n?.title ?? "", visible: n?.isVisible ?? true, body: n?.body ?? "", image: n?.image ?? null });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const errs: string[] = [];
  if (!f.title.trim()) errs.push("Nhập tiêu đề.");
  if (!f.body.trim() && !f.image) errs.push("Cần ít nhất nội dung chữ hoặc một ảnh.");

  const submit = () => {
    if (errs.length) return setTried(true);
    save.mutate(
      { eventId, id: n?.id ?? null, input: { type: f.type, title: f.title, body: f.body, image: f.image, isVisible: f.visible, position: +f.order || 1 } },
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
      <div className="split" style={{ gridTemplateColumns: "200px minmax(0,1fr)" }}>
        <div className="field">
          <Label>Ảnh minh họa</Label>
          <label className="upload" style={{ minHeight: 150 }}>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 4 * 1024 * 1024) return toast("Ảnh vượt quá 4 MB. Chọn ảnh PNG/JPG nhỏ hơn.", "err");
                set("image", URL.createObjectURL(file));
              }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
            {isImageUrl(f.image) && <img src={f.image!} alt="" />}
            {f.image && !isImageUrl(f.image) && <div className="ph-doc">ẢNH HIỆN CÓ</div>}
            <Icon name="image" />
            <span>PNG/JPG/JPEG · tối đa 4 MB</span>
          </label>
          {f.image && <LinkButton onClick={() => set("image", null)}>Gỡ ảnh</LinkButton>}
        </div>
        <FormGrid>
          <Field label="Loại" as="div">
            <Select
              value={f.type}
              onChange={(e) => set("type", e.target.value as AnnouncementType)}
              options={(Object.keys(ANNOUNCEMENT_TYPES) as AnnouncementType[]).map((k) => ({ value: k, label: `${ANNOUNCEMENT_TYPES[k].label} (${k})` }))}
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
        </FormGrid>
      </div>
      <div className="field">
        <Label hint="không bắt buộc nếu có ảnh">Nội dung</Label>
        <div className="row" style={{ gap: 4, border: "1px solid var(--line)", borderBottom: 0, padding: 4, borderRadius: "3px 3px 0 0", background: "var(--white)" }}>
          <button type="button" className="ibtn" style={{ ...toolBtn, fontWeight: 800 }} title="Đậm" onClick={() => set("body", `${f.body}**văn bản**`)}>
            B
          </button>
          <button type="button" className="ibtn" style={{ ...toolBtn, fontStyle: "italic" }} title="Nghiêng" onClick={() => set("body", `${f.body}_văn bản_`)}>
            I
          </button>
          <button type="button" className="ibtn" style={toolBtn} title="Danh sách" onClick={() => set("body", `${f.body}\n• `)}>
            •
          </button>
        </div>
        <Textarea style={{ minHeight: 140, borderRadius: "0 0 3px 3px" }} value={f.body} onChange={(e) => set("body", e.target.value)} />
      </div>
    </Modal>
  );
}
