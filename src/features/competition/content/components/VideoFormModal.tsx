"use client";

import { useState } from "react";
import { Badge, Button, Field, FormGrid, Input, Modal, Select, Switch } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useAthletes } from "@/features/competition/athletes";
import { useEvents } from "@/features/competition/events";
import { useMatches } from "@/features/competition/matches";
import { isYoutubeUrl, type Video } from "@/api/competition/content";
import { useFetchVideoMetadata, useSaveVideo } from "../hooks";

export const VIDEO_CATEGORIES = ["Full fight", "Highlight", "Hướng dẫn", "Phỏng vấn", "Faceoff"];
type Meta = { channel: string; duration: string; views: number };

/** Add / edit a CMS video: YouTube link, optional metadata fetch, category, order, flags, links to event / match / athlete. */
export function VideoFormModal({ video, count, onClose }: { video: Video | null; count: number; onClose: () => void }) {
  const toast = useToast();
  const save = useSaveVideo();
  const fetchMeta = useFetchVideoMetadata();
  const [url, setUrl] = useState(video?.url ?? "");
  const [title, setTitle] = useState(video?.title ?? "");
  const [cat, setCat] = useState(video?.cat ?? "Highlight");
  const [order, setOrder] = useState(String(video?.order ?? count + 1));
  const [featured, setFeatured] = useState(video?.featured ?? false);
  const [active, setActive] = useState(video?.active ?? true);
  const [eventId, setEventId] = useState(video?.eventId ?? "");
  const [matchId, setMatchId] = useState(video?.matchId ?? "");
  const [athleteId, setAthleteId] = useState(video?.athleteId ? String(video.athleteId) : "");
  const [meta, setMeta] = useState<Meta | null>(null);
  const [tried, setTried] = useState(false);
  const { data: events = [] } = useEvents();
  const { data: matches = [] } = useMatches(eventId);
  const { data: athletes = [] } = useAthletes();
  const match = matches.find((m) => m.id === matchId);
  // A chosen match narrows the athlete choice to its two corners.
  const athleteChoices = match ? athletes.filter((a) => a.id === match.redAthleteId || a.id === match.blueAthleteId) : athletes;
  const valid = isYoutubeUrl(url);

  const load = () => {
    if (!valid) return toast("Nhập link YouTube hợp lệ trước khi lấy thông tin video.", "err");
    fetchMeta.mutate(url, {
      onSuccess: (m) => {
        setTitle((t) => t || m.title);
        setMeta({ channel: m.channel, duration: m.duration, views: m.views });
      },
    });
  };
  const submit = () => {
    if (!valid || !title.trim()) return setTried(true);
    save.mutate(
      {
        id: video?.id ?? null,
        input: {
          url,
          title,
          cat,
          order: +order || 1,
          featured,
          active,
          eventId: eventId || null,
          matchId: matchId || null,
          athleteId: athleteId ? +athleteId : null,
        },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Nội dung · Video"
      title={video ? "Sửa video" : "Thêm video"}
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
      <Field label="Link YouTube" required as="div" error={url && !valid ? "Link YouTube không hợp lệ." : tried && !url ? "Nhập link YouTube." : undefined}>
        <div className="row">
          <Input className="grow" aria-label="Link YouTube" invalid={!!url && !valid} aria-invalid={(!!url && !valid) || (tried && !url)} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
          <Button variant="ghost" icon="refresh" disabled={fetchMeta.isPending} onClick={load}>
            Lấy thông tin
          </Button>
        </div>
      </Field>
      {fetchMeta.isPending && (
        <Badge tone="pending" className="live">
          Đang lấy thông tin video…
        </Badge>
      )}
      {meta && (
        <div className="tray">
          <b>{meta.channel}</b>
          <span className="m">
            {meta.duration} · {meta.views.toLocaleString("vi-VN")} lượt xem
          </span>
        </div>
      )}
      <FormGrid>
        <Field label="Tiêu đề" required full error={tried && !title.trim() ? "Nhập tiêu đề video." : undefined}>
          <Input value={title} invalid={tried && !title.trim()} aria-invalid={tried && !title.trim()} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Danh mục">
          <Select value={cat} onChange={(e) => setCat(e.target.value)} options={VIDEO_CATEGORIES.map((c) => ({ value: c, label: c }))} />
        </Field>
        <Field label="Thứ tự">
          <Input type="number" value={order} onChange={(e) => setOrder(e.target.value)} />
        </Field>
        <Field label="Nổi bật" as="div">
          <Switch on={featured} label="" aria-label="Video nổi bật" onToggle={() => setFeatured(!featured)} />
        </Field>
        <Field label="Hiển thị" as="div">
          <Switch on={active} label="" aria-label="Hiển thị video" onToggle={() => setActive(!active)} />
        </Field>
        <Field label="Giải">
          <Select
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setMatchId("");
            }}
            options={[{ value: "", label: "Không gắn giải" }, ...events.map((e) => ({ value: e.id, label: e.name }))]}
          />
        </Field>
        <Field label="Trận">
          <Select
            value={matchId}
            disabled={!eventId}
            onChange={(e) => {
              setMatchId(e.target.value);
              setAthleteId("");
            }}
            options={[
              { value: "", label: "Không gắn trận" },
              ...matches
                .filter((m) => m.bout != null)
                .map((m) => ({
                  value: m.id,
                  label: `#${m.bout} · ${m.categoryName}`,
                })),
            ]}
          />
        </Field>
        <Field label="VĐV" full>
          <Select
            value={athleteId}
            onChange={(e) => setAthleteId(e.target.value)}
            options={[
              { value: "", label: "Không gắn VĐV" },
              ...athleteChoices.map((a) => ({
                value: String(a.id),
                label: `${a.fullName} · ${a.unitName}`,
              })),
            ]}
          />
        </Field>
      </FormGrid>
    </Modal>
  );
}
