import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WeighDayView } from "@/features/competition/weigh-in";

export const metadata: Metadata = { title: "Cân theo ngày · Ban tổ chức" };

export default async function Page({ params }: { params: Promise<{ day: string }> }) {
  const day = Number((await params).day);
  if (!Number.isInteger(day) || day < 1) notFound();
  return <WeighDayView day={day} />;
}
