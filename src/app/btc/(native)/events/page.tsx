import type { Metadata } from "next";
import { EventsView } from "@/features/competition/events";

export const metadata: Metadata = { title: "Giải đấu · Ban tổ chức" };

export default function EventsPage() {
  return <EventsView />;
}
