import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button, Card, PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { DEFAULT_OPEN_GRAPH, publicPageList } from "@/lib/seo";
import { fetchPublicEvent, fetchPublicEvents } from "@/lib/server/public-events";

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
  const description = `${event.name} · ${formatDateTime(event.start_time)} · ${event.location_name}`;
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
  return (
    <div className="theme-dai-hoi">
      <main className="wrap">
        <PageHeader eyebrow="Giải đấu" title={event.name} subtitle={`${formatDateTime(event.start_time)} · ${event.location_name}`} />
        <Card>
          <Card.Header title="Xem trực tiếp" />
          <Card.Body>
            <nav aria-label="Trang công khai của giải" className="row">
              {publicPageList().map((p) => (
                <Button key={p.path} href={`${p.path}?eventId=${event.id}`}>
                  {p.title.replace(" · ViMMA", "")}
                </Button>
              ))}
            </nav>
          </Card.Body>
        </Card>
      </main>
    </div>
  );
}
