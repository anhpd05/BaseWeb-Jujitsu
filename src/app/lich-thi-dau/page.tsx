import type { Metadata } from "next";
import { PublicHydrate } from "@/components/layout/PublicHydrate";
import { ScheduleViewerClient } from "@/features/competition/public-site";
import { publicPageMetadata } from "@/lib/seo";
import { prefetchPublicPage } from "@/lib/server/public-prefetch";

export const metadata: Metadata = publicPageMetadata("/lich-thi-dau");

// Render ở server theo ?eventId: HTML đầu đã có lịch (màn Viewer), client tiếp tục làm mới mỗi 5 giây.
export default async function PublicSchedulePage({ searchParams }: { searchParams: Promise<{ eventId?: string }> }) {
  const { eventId } = await searchParams;
  return (
    <PublicHydrate state={await prefetchPublicPage("lich", eventId ?? null)}>
      <ScheduleViewerClient />
    </PublicHydrate>
  );
}
