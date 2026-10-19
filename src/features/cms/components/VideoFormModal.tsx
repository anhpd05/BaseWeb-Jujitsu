"use client";

import { useState } from "react";
import { Badge, Button, Field, FormGrid, Input, Modal, Select, Switch, useToast } from "@/components/ui";
import { isYoutubeUrl, type CmsVideo } from "../api";
import { useFetchVideoMetadata, useSaveVideo } from "../hooks";

const CATS = ["Full fight", "Highlight", "Hướng dẫn", "Phỏng vấn", "Faceoff"];
type Meta = { channel: string; duration: string; views: number };

/** Add / edit a CMS video: YouTube link, optional metadata fetch, category, order, flags. */
export function VideoFormModal({ video, count, onClose }: { video: CmsVideo | null; count: number; onClose: () => void }) {
  const toast = useToast();
  const save = useSaveVideo();
  const fetchMeta = useFetchVideoMetadata();
  const [url, setUrl] = useState(video?.url ?? "");
  const [title, setTitle] = useState(video?.title ?? "");
  const [cat, setCat] = useState(video?.cat ?? "Highlight");
  const [order, setOrder] = useState(String(video?.order ?? count + 1));
  const [featured, setFeatured] = useState(video?.featured ?? false);
  const [active, setActive] = useState(video?.active ?? true);
  const [meta, setMeta] = useState<Meta | null>(video ? { channel: "Kênh minh họa", duration: `12:4${video.order}`, views: video.views } : null);
  const valid = isYoutubeUrl(url);

  const load = () => {
    if (!valid) return toast("Nhập link YouTube hợp lệ trước khi tải metadata.", "err");
    fetchMeta.mutate(url, {
      onSuccess: (m) => {
        setTitle((t) => t || m.title);
        setMeta({ channel: m.channel, duration: m.duration, views: m.views });
      },
    });
  };
  const submit = () => {
    if (!valid || !title.trim()) return toast("Cần link hợp lệ và tiêu đề.", "err");
    save.mutate({ id: video?.id ?? null, input: { url, title, cat, order: +order || 1, featured, active } }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="CMS · Video"
      title={video ? "Sửa video" : "Thêm video"}
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            Lưu video
          </Button>
        </>
      }
    >
      <Field label="Link YouTube" required as="div" error={url && !valid ? "Link YouTube không hợp lệ." : undefined}>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <Input className="grow" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
          <Button variant="ghost" icon="refresh" disabled={fetchMeta.isPending} onClick={load}>
            Tải metadata
          </Button>
        </div>
      </Field>
      {fetchMeta.isPending && <Badge tone="pending" className="live">Đang tải metadata…</Badge>}
      {meta && (
        <div className="tray row">
          <span className="thumb" />
          <div>
            <b>{meta.channel}</b>
            <div className="m">
              {meta.duration} · {meta.views} lượt xem
            </div>
          </div>
        </div>
      )}
      <FormGrid>
        <Field label="Tiêu đề" required full>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Danh mục" as="div">
          <Select value={cat} onChange={(e) => setCat(e.target.value)} options={CATS.map((c) => ({ value: c, label: c }))} />
        </Field>
        <Field label="Thứ tự">
          <Input type="number" value={order} onChange={(e) => setOrder(e.target.value)} />
        </Field>
        <Field label="Nổi bật" as="div">
          <Switch on={featured} label="" onToggle={() => setFeatured(!featured)} />
        </Field>
        <Field label="Hiển thị" as="div">
          <Switch on={active} label="" onToggle={() => setActive(!active)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
