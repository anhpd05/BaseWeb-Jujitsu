import { SignatureBand } from "@/components/ui";
import type { Announcement } from "@/api/competition/announcements";

/** Signature band: announcement counts. */
export function AnnouncementBelt({ list }: { list: Announcement[] }) {
  return (
    <SignatureBand
      kind="belt"
      stats={[
        ["Thông báo", list.length],
        ["Đang ẩn", list.filter((n) => !n.isVisible).length],
      ]}
      caption="Cơ cấu loại thông báo"
    />
  );
}
