import { Belt, SignatureBand } from "@/components/ui";
import type { AnnouncementType } from "@/types/domain";
import type { Announcement } from "@/api/competition/announcements";
import { ANNOUNCEMENT_TYPES } from "../model";

/** Signature band: share of each announcement type. */
export function AnnouncementBelt({ list }: { list: Announcement[] }) {
  const types = Object.keys(ANNOUNCEMENT_TYPES) as AnnouncementType[];
  return (
    <SignatureBand
      kind="belt"
      visual={
        <Belt
          segments={types
            .map((k) => ({ weight: list.filter((n) => n.type === k).length, color: ANNOUNCEMENT_TYPES[k].beltColor, title: ANNOUNCEMENT_TYPES[k].label, label: ANNOUNCEMENT_TYPES[k].label }))
            .filter((s) => s.weight)}
        />
      }
      stats={[
        ["Thông báo", list.length],
        ["Đang ẩn", list.filter((n) => !n.isVisible).length],
      ]}
      caption="Cơ cấu loại thông báo"
    />
  );
}
