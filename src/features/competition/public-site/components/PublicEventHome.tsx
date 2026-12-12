"use client";

import { Badge, Button, Card, CardBody, CardHeader, type IconName } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { PUBLIC_PAGES, PublicHero, PublicPage, withEvent, type PublicPageKey } from "./PublicFrame";

const PAGE_ICON: Record<PublicPageKey, IconName> = { lich: "calendar", bd: "bracket", kq: "trophySm" };

/** Giải hiển thị ở trang giới thiệu: dữ liệu công khai đã lấy ở server. */
export interface IPublicEventHome {
  id: string;
  name: string;
  startTime: string;
  locationName: string;
}

/** /giai/[eventId] · trang giới thiệu một giải trong khung công khai chung, dẫn sang lịch, bảng đấu và kết quả của giải đó. */
export function PublicEventHome({ event }: { event: IPublicEventHome }) {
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
      </div>
    </PublicPage>
  );
}
