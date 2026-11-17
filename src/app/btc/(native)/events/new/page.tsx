import type { Metadata } from "next";
import { EventFormView } from "@/features/competition/events";

export const metadata: Metadata = { title: "Tạo giải đấu · Ban tổ chức" };

export default function NewEventPage() {
  return <EventFormView />;
}
