import type { Metadata } from "next";
import { EventFormView } from "@/features/competition/events";

export const metadata: Metadata = { title: "Sửa giải đấu · Ban tổ chức" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventFormView eventId={id} />;
}
