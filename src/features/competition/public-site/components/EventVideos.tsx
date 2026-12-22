"use client";

import { useState } from "react";
import { addVideoView } from "@/api/competition/public";
import type { PublicVideo } from "@/api/competition/public-content";
import { Card, CardBody, CardHeader, Icon, Modal } from "@/components/ui";

/** Khối Video của giải: bấm một video thì mở player YouTube nhúng và cộng một lượt xem. */
export function EventVideos({ items }: { items: PublicVideo[] }) {
  const [playing, setPlaying] = useState<PublicVideo | null>(null);
  const open = (video: PublicVideo) => {
    setPlaying(video);
    addVideoView(video.id).catch(() => {}); // không đếm được lượt xem thì vẫn cho xem, không báo lỗi
  };
  return (
    <Card>
      <CardHeader title="Video" />
      <CardBody>
        <ul className="pb-vid">
          {items.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => open(v)}>
                <span className="pb-vid-img">
                  {/* eslint-disable-next-line @next/next/no-img-element -- ảnh bìa từ máy chủ ảnh của YouTube */}
                  {v.thumbnailUrl && <img src={v.thumbnailUrl} alt="" loading="lazy" />}
                  <Icon name="play" />
                </span>
                <b>{v.title}</b>
                <span className="pb-vid-meta">{[v.category, v.matchLabel && `Trận ${v.matchLabel}`].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
        </ul>
      </CardBody>
      {playing && (
        <Modal open size="lg" eyebrow={playing.category} title={playing.title} onClose={() => setPlaying(null)}>
          <iframe
            className="pb-vid-player"
            title={playing.title}
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(playing.youtubeId)}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </Modal>
      )}
    </Card>
  );
}
