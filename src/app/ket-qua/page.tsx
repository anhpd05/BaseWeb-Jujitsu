import type { Metadata } from "next";
import { PublicHydrate } from "@/components/layout/PublicHydrate";
import { PublicResultsView } from "@/features/competition/public-site";
import { publicPageMetadata } from "@/lib/seo";
import { prefetchPublicPage } from "@/lib/server/public-prefetch";

export const metadata: Metadata = publicPageMetadata("/ket-qua");

// Render ở server theo ?eventId: HTML đầu đã có dữ liệu giải, client tiếp tục làm mới mỗi 5 giây.
export default async function PublicResultsPage({ searchParams }: { searchParams: Promise<{ eventId?: string }> }) {
  const { eventId } = await searchParams;
  return (
    <PublicHydrate state={await prefetchPublicPage("kq", eventId ?? null)}>
      <PublicResultsView />
    </PublicHydrate>
  );
}
