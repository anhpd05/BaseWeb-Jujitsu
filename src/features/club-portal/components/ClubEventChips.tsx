"use client";

import { Chips } from "@/components/ui";
import { useCurrentEvent, useEvents, useWorkspace } from "@/features/events";

/** Event switcher at the top of the club dashboard / announcements: only events BTC shows to clubs. */
export function ClubEventChips() {
  const { data: events = [] } = useEvents();
  const { eventId } = useCurrentEvent({ forClub: true });
  const setEventId = useWorkspace((s) => s.setEventId);
  return (
    <Chips
      tone="red"
      value={eventId}
      onChange={setEventId}
      options={events.filter((e) => !e.hiddenForClb).map((e) => ({ value: e.id, label: e.name }))}
    />
  );
}
