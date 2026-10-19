"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState, KpiStrip, LinkButton, PageHeader } from "@/components/ui";
import { AnnouncementDetailModal, ANNOUNCEMENT_TYPES, useAnnouncements, type Announcement } from "@/features/announcements";
import { useClubs } from "@/features/clubs";
import { registrationWindow, useCurrentEvent } from "@/features/events";
import { ClubRegistrationRing, EntryBadge, registrationView, useClubEntries } from "@/features/registration";
import { formatDate, formatDateTime } from "@/lib/format";
import { ClubEventChips } from "./ClubEventChips";

/** CLB-01 · Dashboard */
export function ClubDashboardView({ unitId }: { unitId: number }) {
  const router = useRouter();
  const { event, eventId } = useCurrentEvent({ forClub: true });
  const { data: clubs = [] } = useClubs();
  const { data: entries = [] } = useClubEntries(eventId, unitId);
  const { data: announcements = [] } = useAnnouncements(eventId);
  const [open, setOpen] = useState<Announcement | null>(null);
  const unit = clubs.find((c) => c.id === unitId);
  if (!event || !unit) return null;

  const rw = registrationWindow(event);
  const canReg = rw.kind === "open" || rw.kind === "nolimit";
  const live = entries.filter((r) => !r.removed);
  const n = (s: string) => live.filter((r) => r.status === s).length;
  const pct = (v: number) => (live.length ? `${Math.round((v / live.length) * 100)}% tổng đăng ký` : "—");
  const out = n("DISQUALIFIED") + entries.filter((r) => r.removed).length;
  const visible = announcements.filter((a) => a.isVisible).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <>
      <ClubEventChips />
      <PageHeader
        tag="CLB"
        eyebrow={`Câu lạc bộ · ${unit.city}`}
        title={unit.name}
        subtitle={
          <>
            {event.name}
            {" · "}
            <Badge tone={rw.tone}>{`ĐK ${rw.label}`}</Badge> {rw.text}
          </>
        }
        actions={
          canReg ? (
            <Button variant="primary" size="lg" icon="trophySm" onClick={() => router.push("/clb/register")}>
              {" Đăng ký VĐV vào giải"}
            </Button>
          ) : (
            <Button variant="ghost" size="lg" icon="eye" onClick={() => router.push("/clb/register")}>
              {" Xem hồ sơ đăng ký"}
            </Button>
          )
        }
      />
      <ClubRegistrationRing entries={entries} />
      <KpiStrip
        items={[
          { label: "Tổng đăng ký", value: live.length, sub: "Đội tính 1 đăng ký, không đếm từng người" },
          { label: "Đã duyệt", value: n("CONFIRMED"), tone: "green", sub: pct(n("CONFIRMED")) },
          { label: "Chờ duyệt", value: n("PENDING"), tone: "amber", sub: pct(n("PENDING")) },
          { label: "Đã rút / loại", value: out, tone: "red", sub: "Bị loại hoặc BTC gỡ — hồ sơ VĐV gốc vẫn còn" },
        ]}
      />
      <div className="split">
        <Card>
          <CardHeader title="Đăng ký gần đây" actions={<LinkButton onClick={() => router.push("/clb/roster")}>VĐV của tôi →</LinkButton>} />
          {entries.length === 0 && <EmptyState title="Chưa có đăng ký">Đơn vị chưa đăng ký VĐV nào vào giải này.</EmptyState>}
          {entries.slice(0, 6).map((r) => {
            const v = registrationView(r);
            return (
              <div key={r.id} className="lrow">
                <div className="av" style={{ background: "var(--ink)" }}>
                  {v.initials}
                </div>
                <div className="grow">
                  <div style={{ fontWeight: 600 }}>{v.name}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>
                    {v.year} · {v.gender} · nộp {formatDate(r.registeredAt)}
                  </div>
                </div>
                <div className="cat" style={{ maxWidth: "46%" }}>
                  <span className="tagk">{v.categoryTag}</span>
                  <span style={{ fontSize: 12, color: "var(--ink2)" }}>{v.category}</span>
                </div>
                <EntryBadge status={r.status} removed={r.removed} />
              </div>
            );
          })}
        </Card>
        <Card>
          <CardHeader title="Thông báo BTC" actions={<LinkButton onClick={() => router.push("/clb/annClb")}>Tất cả →</LinkButton>} />
          {visible.length === 0 && <EmptyState>Chưa có thông báo cho giải này.</EmptyState>}
          {visible.slice(0, 4).map((a, i) => {
            const t = ANNOUNCEMENT_TYPES[a.type];
            return (
              <button
                key={a.id}
                type="button"
                className="lrow"
                style={{ width: "100%", border: 0, borderTop: "1px solid var(--line2)", background: "none", textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit" }}
                onClick={() => setOpen(a)}
              >
                <div className="datebox">
                  <b>{a.createdAt.slice(8, 10)}</b>
                  <span>{`TH${a.createdAt.slice(5, 7)}`}</span>
                </div>
                <div className="grow">
                  <span className="typel" style={{ color: t.color }}>
                    <i style={{ background: t.color }} />
                    <span>{t.label}</span>
                  </span>
                  <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.35, marginTop: 3 }}>{a.title}</div>
                  <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{formatDateTime(a.createdAt)}</div>
                </div>
                {i === 0 && <Badge tone="live">Mới</Badge>}
              </button>
            );
          })}
        </Card>
      </div>
      {open && <AnnouncementDetailModal announcement={open} onClose={() => setOpen(null)} />}
    </>
  );
}
