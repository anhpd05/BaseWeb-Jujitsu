// competition · thông báo của giải (content module).
import { competition } from "@/api/gateway";
import type { AnnouncementType } from "@/types/domain";

export type Announcement = {
  id: number;
  eventId: string;
  type: AnnouncementType;
  title: string;
  body: string;
  /** URL, or a non-URL marker when the server has an image without preview. */
  image: string | null;
  isVisible: boolean;
  createdAt: string;
};

export type AnnouncementInput = {
  type: AnnouncementType;
  title: string;
  body: string;
  image: string | null;
  isVisible: boolean;
  /** 1-based display position */ position: number;
};

/** In display order (the order the public sees them). */
export const listAnnouncements = (eventId: string) => competition.get<Announcement[]>(`/events/${eventId}/announcements`);

export const saveAnnouncement = (eventId: string, id: number | null, input: AnnouncementInput) =>
  id ? competition.put(`/announcements/${id}`, input) : competition.post(`/events/${eventId}/announcements`, input);

export const setAnnouncementVisible = (id: number, visible: boolean) => competition.patch(`/announcements/${id}`, { isVisible: visible });

/** Swaps with the neighbour above (-1) or below (+1). */
export const moveAnnouncement = (_eventId: string, id: number, dir: -1 | 1) => competition.post(`/announcements/${id}/move`, { dir });

export const deleteAnnouncement = (id: number) => competition.del(`/announcements/${id}`);
