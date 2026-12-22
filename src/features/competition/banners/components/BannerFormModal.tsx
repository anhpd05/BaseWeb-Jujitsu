"use client";

import { useState } from "react";
import { Button, Field, FormGrid, ImageUpload, Input, Modal, Switch } from "@/components/ui";
import { BANNER_LINK, type Banner } from "@/api/competition/banners";
import { useSaveBanner } from "../hooks";

/** Thêm / sửa banner: ảnh, tiêu đề, link khi bấm, bật/tắt, khoảng thời gian hiện. Banner mới xếp cuối danh sách. */
export function BannerFormModal({ banner, onClose }: { banner: Banner | null; onClose: () => void }) {
  const save = useSaveBanner();
  const [title, setTitle] = useState(banner?.title ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(banner?.imageUrl ?? null);
  const [linkUrl, setLinkUrl] = useState(banner?.linkUrl ?? "");
  const [active, setActive] = useState(banner?.active ?? true);
  const [startsAt, setStartsAt] = useState(banner?.startsAt ?? "");
  const [endsAt, setEndsAt] = useState(banner?.endsAt ?? "");
  const [tried, setTried] = useState(false);

  const link = linkUrl.trim();
  const titleError = tried && !title.trim() ? "Nhập tiêu đề banner." : undefined;
  const imageError = tried && !imageUrl ? "Tải ảnh banner lên." : undefined;
  const linkError = link && !BANNER_LINK.test(link) ? "Dùng link https://… hoặc /giai/<id>, /vdv/<id>, /cua-hang, /video." : undefined;
  const periodError = startsAt && endsAt && endsAt <= startsAt ? "Thời điểm kết thúc phải sau thời điểm bắt đầu." : undefined;

  const submit = () => {
    setTried(true);
    if (!title.trim() || !imageUrl || linkError || periodError) return;
    save.mutate(
      {
        id: banner?.id ?? null,
        input: { title: title.trim(), imageUrl, linkUrl: link || null, active, startsAt: startsAt || null, endsAt: endsAt || null },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={banner ? banner.title : "Banner"}
      title={banner ? "Sửa banner" : "Thêm banner"}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            Lưu banner
          </Button>
        </>
      }
    >
      <Field label="Ảnh banner (ngang 16:9)" required as="div" error={imageError}>
        <ImageUpload kind="banner" shape="sq" value={imageUrl} onChange={setImageUrl} />
      </Field>
      <FormGrid>
        <Field label="Tiêu đề" required full error={titleError}>
          <Input value={title} invalid={!!titleError} onChange={(e) => setTitle(e.target.value)} placeholder="Giải vô địch toàn quốc 2027" />
        </Field>
        <Field label="Link khi bấm" full error={linkError}>
          <Input value={linkUrl} invalid={!!linkError} onChange={(e) => setLinkUrl(e.target.value)} placeholder="/giai/9 hoặc https://…" />
        </Field>
        <Field label="Bắt đầu hiện">
          <Input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </Field>
        <Field label="Thôi hiện" error={periodError}>
          <Input type="datetime-local" value={endsAt} invalid={!!periodError} onChange={(e) => setEndsAt(e.target.value)} />
        </Field>
        <Field label="Hiển thị" as="div">
          <Switch on={active} label="" aria-label="Hiển thị banner" onToggle={() => setActive(!active)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
