import type { Metadata } from "next";
import { PublicHydrate } from "@/components/layout/PublicHydrate";
import { PublicBracketView } from "@/features/competition/public-site";
import { publicPageMetadata } from "@/lib/seo";
import { prefetchPublicPage } from "@/lib/server/public-prefetch";

export const metadata: Metadata = publicPageMetadata("/bang-dau");

// Render ở server theo ?eventId: HTML đầu đã có dữ liệu giải, client tiếp tục làm mới mỗi 5 giây.
export default async function PublicBracketPage({ searchParams }: { searchParams: Promise<{ eventId?: string }> }) {
  const { eventId } = await searchParams;
  return (
    <PublicHydrate state={await prefetchPublicPage("bd", eventId ?? null)}>
      <PublicBracketView />
    </PublicHydrate>
  );
}
