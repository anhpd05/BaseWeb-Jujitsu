import Link from "next/link";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { publicPageList, SITE_SUMMARY } from "@/lib/seo";
import { fetchPublicEvents } from "@/lib/server/public-events";

// Trang chủ render ở server, dựng lại mỗi PUBLIC_REVALIDATE_SECONDS (ISR); trước đây chỉ chuyển hướng sang /login.
export const revalidate = 60; // phải là số cố định: Next không nhận hằng import cho cấu hình segment (khớp PUBLIC_REVALIDATE_SECONDS)

export default async function Home() {
  const events = await fetchPublicEvents();
  return (
    <div className="theme-dai-hoi">
      <main className="wrap">
        <PageHeader
          eyebrow="Đại hội Thể thao toàn quốc lần thứ X - 2026"
          title="Jujitsu · ViMMA"
          subtitle={SITE_SUMMARY}
          actions={
            <Button variant="primary" href="/login">
              Đăng nhập
            </Button>
          }
        />
        <Card>
          <Card.Header title="Theo dõi giải" />
          <Card.Body>
            <nav aria-label="Trang công khai" className="row">
              {publicPageList().map((p) => (
                <Button key={p.path} href={p.path}>
                  {p.title.replace(" · ViMMA", "")}
                </Button>
              ))}
            </nav>
          </Card.Body>
        </Card>
        <Card>
          <Card.Header title="Giải đang diễn ra" count={events.length} />
          <Card.Body>
            {events.length === 0 ? (
              <EmptyState title="Chưa có giải công khai">Lịch giải sẽ hiện ở đây khi Ban tổ chức công bố.</EmptyState>
            ) : (
              <ul>
                {events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/giai/${e.id}`}>{e.name}</Link> · {formatDate(e.start_time)} · {e.location_name}
                  </li>
                ))}
              </ul>
            )}
          </Card.Body>
        </Card>
      </main>
    </div>
  );
}
