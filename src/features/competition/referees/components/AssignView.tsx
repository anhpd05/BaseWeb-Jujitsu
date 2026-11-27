"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Badge, Button, Card, EmptyState, PageHeader, Ring, Scope, SignatureBand, Tabs } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import type { SeatRole } from "@/types/domain";
import type { EventRefereeDTO } from "@/api/competition/referees";
import { computeProposal, SEAT_ROLES, sameClubWarning, type AssignMatch, type AssignSlot, type Proposal, type ProposalMode, type SeatDrafts } from "@/api/competition/assignments";
import { useAssignment } from "../assign-hooks";
import { OfficialApproveModal, SeatPickerModal } from "./AssignModals";
import { RosterTab } from "./AssignRosterTab";
import { SeatsTab } from "./AssignSeatsTab";

export type Job = { phase: "idle" | "queued" | "running" | "completed"; pct: number; elapsed: string };

/** Everything the two tabs share: drafts, proposal, dialogs. */
export type AssignState = {
  eventId: string;
  day: number;
  slots: AssignSlot[];
  slot: AssignSlot;
  refs: Map<string, EventRefereeDTO>;
  rosterDraft: Record<string, string[]>;
  setRosterDraft: (slotId: string, members: string[] | null) => void;
  seatDraft: SeatDrafts;
  setSeatDraft: (d: SeatDrafts) => void;
  proposal: Proposal | null;
  overrides: Record<string, string | null>;
  setProposal: (p: Proposal | null) => void;
  job: Job;
  runProposal: (slotIds: string[], mode: ProposalMode) => void;
  openSeat: (m: AssignMatch, k: SeatRole) => void;
  name: (id: string | null | undefined) => string;
};

export const rosterReady = (s: AssignSlot) => s.roster.approved && !s.roster.stale.length;

/** REF-02 · Phân công: roster per mat → fixed roles → seats (by hand or proposal) → official approval. */
export function AssignView() {
  const router = useRouter();
  const toast = useToast();
  const { event, eventId } = useCurrentEvent();
  const [day, setDay] = useState(2);
  const { data } = useAssignment(eventId, day);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [tab, setTab] = useState<"roster" | "seats">("roster");
  const [rosterDraft, setRD] = useState<Record<string, string[]>>({});
  const [seatDraft, setSeatDraft] = useState<SeatDrafts>({});
  const [proposal, setProposalState] = useState<Proposal | null>(null);
  const [overrides, setOverrides] = useState<Record<string, string | null>>({});
  const [job, setJob] = useState<Job>({ phase: "idle", pct: 0, elapsed: "" });
  const [seat, setSeat] = useState<{ m: AssignMatch; k: SeatRole } | null>(null);
  const [official, setOfficial] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const firstDay = data?.days[0]?.day;
  const dayMissing = !!data && !data.days.some((d) => d.day === day);
  useEffect(() => {
    if (dayMissing && firstDay != null) setDay(firstDay);
  }, [dayMissing, firstDay]);
  if (!data) return null;

  const header = (sub?: React.ReactNode, actions?: React.ReactNode, eyebrow: React.ReactNode = "Trọng tài") => <PageHeader tag="TRỌNG TÀI" eyebrow={eyebrow} title="Phân công" subtitle={sub} actions={actions} />;
  const ring = (
    <SignatureBand
      kind="ring"
      visual={<Ring outer={data.totals.seats ? data.totals.filled / data.totals.seats : 0} inner={data.totals.seats ? data.totals.approved / data.totals.seats : 0} />}
      stats={[
        ["Ghế đã có người", `${data.totals.filled}/${data.totals.seats}`],
        ["Duyệt chính thức", data.totals.approved],
        ["Ghế trống", data.totals.seats - data.totals.filled],
      ]}
      caption="Vòng ngoài: ghế đã điền · vòng trong: ghế đã duyệt chính thức"
    />
  );

  if (data.blocked)
    return (
      <>
        {header()}
        <Card>
          <EmptyState title="Chưa thể phân công">
            {data.blocked === "no-schedule" ? (
              <>
                Giải chưa chốt lịch thi đấu — phân công cần ngày/sàn đã chốt.
                <Button variant="primary" onClick={() => router.push("/btc/schedule")}>
                  Đi tới Lịch thi đấu
                </Button>
              </>
            ) : (
              <>
                Giải chưa có trọng tài.
                <Button variant="primary" onClick={() => router.push("/btc/referees")}>
                  Thêm trọng tài
                </Button>
              </>
            )}
          </EmptyState>
        </Card>
      </>
    );

  const slot = data.slots.find((s) => s.slotId === slotId) ?? data.slots[0];
  const refs = new Map(data.referees.map((r) => [r.id, r]));
  const name = (id: string | null | undefined) => (id ? (refs.get(id)?.name ?? "") : "");
  const seatOf = (m: AssignMatch, k: SeatRole) => (seatDraft[m.id] && k in seatDraft[m.id] ? seatDraft[m.id][k]! : m.seats[k].rid);

  const state: AssignState = {
    eventId,
    day,
    slots: data.slots,
    slot,
    refs,
    rosterDraft,
    setRosterDraft: (id, members) =>
      setRD((d) => {
        const n = { ...d };
        if (members) n[id] = members;
        else delete n[id];
        return n;
      }),
    seatDraft,
    setSeatDraft,
    proposal,
    overrides,
    setProposal: (p) => {
      setProposalState(p);
      setOverrides({});
      if (!p) setJob({ phase: "idle", pct: 0, elapsed: "" });
    },
    job,
    runProposal: (slotIds, mode) => {
      const t0 = Date.now();
      const elapsed = () => `${((Date.now() - t0) / 1000).toFixed(1)} giây`;
      setProposalState(null);
      setOverrides({});
      setJob({ phase: "queued", pct: 0, elapsed: "" });
      setTimeout(() => {
        let pct = 5;
        setJob({ phase: "running", pct, elapsed: elapsed() });
        timer.current = setInterval(() => {
          pct += 19;
          setJob({ phase: "running", pct: Math.min(pct, 100), elapsed: elapsed() });
          if (pct >= 95) {
            clearInterval(timer.current);
            computeProposal(eventId, day, slotIds, mode).then((p) => {
              setProposalState(p);
              setJob({ phase: "completed", pct: 100, elapsed: elapsed() });
              toast('Đề xuất đã xong — kiểm tra rồi bấm "Duyệt đề xuất".');
            });
          }
        }, 380);
      }, 700);
    },
    openSeat: (m, k) => (m.locked ? toast(`Trận #${m.bout} đã/đang chấm — ghế được bảo vệ, không sửa ở đây.`, "err") : setSeat({ m, k })),
    name,
  };

  return (
    <>
      {header(
        <>
          Duyệt danh sách → Lưu ghế → Duyệt đề xuất → <b>Duyệt chính thức</b>: bốn bước khác nhau.
        </>,
        <Button variant="primary" size="lg" icon="checkcheck" onClick={() => setOfficial(true)}>
          Duyệt chính thức
        </Button>,
        <>
          Trọng tài ·{" "}
          <Scope>
            <span>{event?.name}</span>
            {" · lịch chốt "}
            <span>{formatDateTime(data.publishedAt)}</span>
          </Scope>
        </>,
      )}
      {ring}
      <div className="chips" role="group" aria-label="Ngày thi đấu">
        {data.days.map((d) => (
          <button
            key={d.day}
            type="button"
            className={cn("chip", d.day === day && "on")}
            aria-pressed={d.day === day}
            onClick={() => {
              setDay(d.day);
              setSlotId(null);
            }}
          >
            Ngày {d.day} · {formatDate(d.date)}
          </button>
        ))}
      </div>
      <div className="slotbar" role="group" aria-label="Sàn thi đấu">
        {data.slots.map((s) => {
          const seats = s.matches.flatMap((m) => SEAT_ROLES.map((k) => m.seats[k]));
          const unapproved = seats.filter((z) => !z.ok).length;
          const warns = s.matches.reduce((n, m) => n + SEAT_ROLES.filter((k) => m.seats[k].rid && sameClubWarning(m, refs.get(m.seats[k].rid!))).length, 0);
          const pending = Object.keys(seatDraft).filter((id) => s.matches.some((m) => m.id === id)).length;
          return (
            <button key={s.slotId} type="button" className={cn("slotcard", s === slot && "on")} aria-pressed={s === slot} onClick={() => setSlotId(s.slotId)}>
              <div className="row sb">
                <b className="nm">{s.name}</b>
                <span className="mono" style={{ fontSize: 11 }}>
                  {s.startTime}–{s.endTime}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                {s.matches.length} trận · {warns} cảnh báo
                {pending > 0 && ` · ${pending} ô nháp`}
              </div>
              <div className="row" style={{ gap: 4 }}>
                {s.roster.stale.length ? <Badge tone="red">Roster cần xác nhận lại</Badge> : s.roster.approved ? <Badge tone="ok">Roster đã duyệt</Badge> : <Badge tone="pending">Roster chưa duyệt</Badge>}
                <Badge tone={unapproved ? "pending" : "teal"}>{unapproved ? `${unapproved} ghế chưa duyệt` : "Đã duyệt chính thức"}</Badge>
              </div>
            </button>
          );
        })}
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "roster", label: "Danh sách trận & trọng tài" },
          { value: "seats", label: "Phân ghế & đề xuất" },
        ]}
      />
      {slot && tab === "roster" && <RosterTab key={slot.slotId} s={state} />}
      {slot && tab === "seats" && <SeatsTab s={state} />}
      {seat && (
        <SeatPickerModal
          match={seat.m}
          role={seat.k}
          roster={rosterDraft[slot.slotId] ?? slot.roster.members}
          daySlots={data.slots}
          refs={refs}
          seatOf={seatOf}
          inProposal={!!proposal}
          onClose={() => setSeat(null)}
          onPick={(rid) => {
            if (proposal) setOverrides((o) => ({ ...o, [seat.m.id + seat.k]: rid }));
            else setSeatDraft((d) => ({ ...d, [seat.m.id]: { ...d[seat.m.id], [seat.k]: rid } }));
            setSeat(null);
          }}
        />
      )}
      {official && <OfficialApproveModal slots={data.slots} drafts={Object.keys(seatDraft).length + Object.keys(rosterDraft).length} onClose={() => setOfficial(false)} />}
    </>
  );
}

