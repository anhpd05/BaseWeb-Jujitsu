// competition · giải đấu.
import { competition } from "@/api/gateway";
import type { EventStatus } from "@/types/domain";

export type EventSummary = {
  id: string;
  name: string;
  startTime: string;
  locationName: string;
  locationAddress: string;
  status: EventStatus;
  posterUrl: string | null;
  /** Big vertical word on the poster. */
  posterWord: string;
  hiddenFromPublic: boolean;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  schedulePublishedAt: string | null;
  categoryCount: number;
  /** Categories that already have a bracket (draft or published). */
  bracketCount: number;
};

export type EventInput = {
  name: string;
  status: EventStatus;
  startTime: string;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  locationName: string;
  locationAddress: string;
  posterUrl: string | null;
};

export const listEvents = () => competition.get<EventSummary[]>("/events");

/** Returns the event id. */
export const saveEvent = (id: string | null, input: EventInput) => (id ? competition.put<string>(`/events/${id}`, input) : competition.post<string>("/events", input));

/** Hidden events stay intact; the public pages just don't show them. */
export const setHiddenFromPublic = (id: string, hidden: boolean) => competition.patch(`/events/${id}`, { hiddenFromPublic: hidden });

/** Results and snapshots are kept, event operations close. */
export const endEvent = (id: string) => competition.post(`/events/${id}/end`);

export const deleteEvent = (id: string) => competition.del(`/events/${id}`);

/** Categories that have a bracket, for the export picker. */
export const listBracketCategories = (eventId: string) => competition.get<{ id: string; name: string; draft: boolean }[]>(`/events/${eventId}/brackets`);

/** One Excel file, one sheet per category; returns the number of sheets. (Mock: nothing is downloaded.) */
export const exportBrackets = (eventId: string, categoryIds: string[]) =>
  competition.post<number>(`/events/${eventId}/brackets/export`, {
    categoryIds,
  });
