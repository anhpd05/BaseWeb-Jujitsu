"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { KpiStrip, PageHeader } from "@/components/ui";
import { useCategories } from "@/features/competition/categories";
import { EventStatusBadge, useCurrentEvent } from "@/features/competition/events";
import { PendingRegistrationsCard } from "@/features/competition/registration";
import { formatDateTime, percent } from "@/lib/format";
import { getDashboardSummary } from "@/api/competition/dashboard";
import { ProgressBelt } from "./ProgressBelt";

/** BTC-01 · Dashboard */
export function DashboardView() {
  const router = useRouter();
  const { event, eventId } = useCurrentEvent();
  const { data: categories = [] } = useCategories(eventId);
  const { data: s } = useQuery({ queryKey: ["dashboard", eventId], queryFn: () => getDashboardSummary(eventId) });

  if (!event || !s) return null;
  const finished = categories.filter((c) => c.progress === "finished").length;

  return (
    <>
      <PageHeader
        tag="TỔNG QUAN"
        eyebrow="Tổng quan giải đấu"
        title={event.name}
        subtitle={`Bắt đầu ${formatDateTime(event.startTime)} · ${event.locationName} — ${event.locationAddress}`}
        actions={<EventStatusBadge status={event.status} />}
      />
      <ProgressBelt categories={categories} />
      <KpiStrip
        items={[
          {
            label: "VĐV đã duyệt",
            value: s.approvedAthletes,
            of: ` / ${s.athletes}`,
            sub: `${s.clubs} CLB có VĐV · đếm theo người (gồm thành viên đội)`,
            percent: percent(s.approvedAthletes, s.athletes),
            onClick: () => router.push("/btc/approval"),
          },
          {
            label: "Hồ sơ chờ duyệt",
            value: s.pendingEntries,
            of: "",
            sub: s.pendingPeople !== s.pendingEntries ? `Gồm ${s.pendingPeople} người — hồ sơ đội tính 1 dòng` : "Mỗi hồ sơ là một nội dung",
            percent: percent(s.pendingEntries, s.totalRegistrations),
            tone: "amber",
            onClick: () => router.push("/btc/approval"),
          },
          {
            label: "Nội dung hoàn thành",
            value: finished,
            of: ` / ${categories.length}`,
            sub: `${percent(finished, categories.length)}% nội dung đã có vô địch`,
            percent: percent(finished, categories.length),
            onClick: () => router.push("/btc/draw"),
          },
        ]}
      />
      <PendingRegistrationsCard eventId={eventId} />
    </>
  );
}
