import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicEventHome } from "@/features/competition/public-site";
import { formatDateTime, toVietnamDateTime } from "@/lib/format";
import { DEFAULT_OPEN_GRAPH } from "@/lib/seo";
import { fetchPublicAnnouncements, fetchPublicEvent, fetchPublicEvents, fetchPublicVideos } from "@/lib/server/public-events";

// Trang giới thiệu một giải: dựng sẵn lúc build cho các giải đang công khai, trang mới sinh khi có người mở, rồi làm mới theo revalidate.
export const revalidate = 60; // phải là số cố định: Next không nhận hằng import cho cấu hình segment (khớp PUBLIC_REVALIDATE_SECONDS)

type Params = { params: Promise<{ eventId: string }> };

/** Danh sách giải để dựng sẵn; rỗng khi BE chưa gọi được (trang sinh theo yêu cầu). */
export async function generateStaticParams() {
  return (await fetchPublicEvents()).map((e) => ({ eventId: String(e.id) }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const event = await fetchPublicEvent((await params).eventId);
  if (!event) return { title: "Không tìm thấy giải" };
  const description = `${event.name} · ${formatDateTime(toVietnamDateTime(event.start_time))} · ${event.location_name}`;
  return {
    title: `${event.name} · ViMMA`,
    description,
    alternates: { canonical: `/giai/${event.id}` },
    openGraph: { ...DEFAULT_OPEN_GRAPH, title: event.name, description, url: `/giai/${event.id}` },
  };
}

export default async function EventPage({ params }: Params) {
  const { eventId } = await params;
  const event = await fetchPublicEvent(eventId);
  if (!event) notFound();
  const [announcements, videos] = await Promise.all([fetchPublicAnnouncements(eventId), fetchPublicVideos(eventId)]);
  return (
    <PublicEventHome
      event={{ id: String(event.id), name: event.name, startTime: toVietnamDateTime(event.start_time), locationName: event.location_name }}
      announcements={announcements}
      videos={videos}
    />
  );
}
