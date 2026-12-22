"use client";

import { Badge, Button, Card, CardBody, CardHeader, type IconName } from "@/components/ui";
import type { PublicAnnouncement, PublicVideo } from "@/api/competition/public-content";
import { formatDateTime } from "@/lib/format";
import { EventAnnouncements } from "./EventAnnouncements";
import { EventVideos } from "./EventVideos";
import { PUBLIC_PAGES, PublicHero, PublicPage, withEvent, type PublicPageKey } from "./PublicFrame";

const PAGE_ICON: Record<PublicPageKey, IconName> = { lich: "calendar", bd: "bracket", kq: "trophySm" };

/** Giải hiển thị ở trang giới thiệu: dữ liệu công khai đã lấy ở server. */
export interface IPublicEventHome {
  id: string;
  name: string;
  startTime: string;
  locationName: string;
}

/** /giai/[eventId] · trang giới thiệu một giải: dẫn sang lịch, bảng đấu, kết quả của giải; thông báo và video nhập ở CMS
 * (chưa có thì không hiện khối đó). */
export function PublicEventHome({ event, announcements, videos }: { event: IPublicEventHome; announcements: PublicAnnouncement[]; videos: PublicVideo[] }) {
  return (
    <PublicPage eventId={event.id}>
      <PublicHero title={event.name} subtitle={`${formatDateTime(event.startTime)} · ${event.locationName}`} status={<Badge tone="outline">Giải đấu</Badge>} />
      <div className="pub-wrap stack pb-body">
        <Card>
          <CardHeader title="Xem trực tiếp" />
          <CardBody>
            <nav aria-label="Trang công khai của giải" className="row">
              {(Object.keys(PUBLIC_PAGES) as PublicPageKey[]).map((p) => (
                <Button key={p} variant={p === "lich" ? "primary" : "default"} icon={PAGE_ICON[p]} href={withEvent(PUBLIC_PAGES[p].path, event.id)}>
                  {`Xem ${PUBLIC_PAGES[p].label.toLowerCase()}`}
                </Button>
              ))}
            </nav>
          </CardBody>
        </Card>
        {announcements.length > 0 && <EventAnnouncements items={announcements} />}
        {videos.length > 0 && <EventVideos items={videos} />}
      </div>
    </PublicPage>
  );
}
