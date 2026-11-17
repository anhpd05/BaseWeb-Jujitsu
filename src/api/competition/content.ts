// competition · nội dung (competition_content_db): video gắn tuỳ chọn với giải / trận / VĐV. Video phát bằng player
// YouTube nhúng, không đi qua hệ thống.
import { competition } from "@/api/gateway";

/** `eventId` / `athleteId` / `matchId`: optional links to the tournament data. */
export type Video = {
  id: number;
  title: string;
  cat: string;
  active: boolean;
  featured: boolean;
  order: number;
  publish: string;
  created: string;
  views: number;
  url: string;
  eventId: string | null;
  athleteId: number | null;
  matchId: string | null;
};

export type VideoInput = {
  url: string;
  title: string;
  cat: string;
  order: number;
  featured: boolean;
  active: boolean;
  eventId: string | null;
  athleteId: number | null;
  matchId: string | null;
};

/** A video as the list shows it: the linked match is resolved to "#bout · category". */
export type VideoDTO = Video & { matchLabel: string | null };

const YOUTUBE = /^https:\/\/(www\.)?youtube\.com\/watch\?v=|^https:\/\/youtu\.be\//;
export const isYoutubeUrl = (u: string) => YOUTUBE.test(u);

export const listVideos = () => competition.get<VideoDTO[]>("/videos");

/** Title / channel / duration from YouTube (simulated in the mock). */
export const fetchVideoMetadata = (url: string) =>
  competition.get<{
    title: string;
    channel: string;
    duration: string;
    views: number;
  }>("/videos/metadata", { url });

export const saveVideo = (id: number | null, input: VideoInput) => (id ? competition.patch(`/videos/${id}`, input) : competition.post("/videos", input));

export const deleteVideo = (id: number) => competition.del(`/videos/${id}`);
