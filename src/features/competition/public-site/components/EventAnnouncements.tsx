import type { PublicAnnouncement } from "@/api/competition/public-content";
import { Card, CardHeader } from "@/components/ui";
import { ANNOUNCEMENT_TYPES } from "@/features/competition/announcements/model";
import { formatDateTime } from "@/lib/format";

/** Khối Thông báo của giải: theo đúng thứ tự BTC sắp trên CMS, hiện nguyên nội dung. */
export function EventAnnouncements({ items }: { items: PublicAnnouncement[] }) {
  return (
    <Card>
      <CardHeader title="Thông báo" />
      <ul className="pb-an">
        {items.map((n) => {
          const type = ANNOUNCEMENT_TYPES[n.type];
          return (
            <li key={n.id}>
              <article>
                <p className="pb-an-meta">
                  <span style={{ color: type.color }}>{type.label}</span>
                  <time dateTime={n.createdAt}>{formatDateTime(n.createdAt)}</time>
                </p>
                <h3>{n.title}</h3>
                {n.body && <p className="pb-an-body">{n.body}</p>}
                {/* eslint-disable-next-line @next/next/no-img-element -- ảnh BTC tải lên Cloudinary, không biết trước kích thước */}
                {n.imageUrl && <img src={n.imageUrl} alt={`Ảnh kèm thông báo: ${n.title}`} loading="lazy" />}
              </article>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
