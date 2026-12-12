"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Access } from "@/components/layout/Access";
import { Button, Card, EmptyState, ErrorState, Icon, LoadingState, PageHeader, Ring, Scope, Select, SignatureBand, Table } from "@/components/ui";
import { PERMS } from "@/lib/permissions";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { ROLE_LABEL, sameClubWarning, type AssignMatch } from "@/api/competition/assignments";
import { useAssignment, useDrawJudges } from "../assign-hooks";

const JUDGE_ROLES = ["J1", "J2", "J3"] as const;

// REF-02 · Phân công trọng tài kiểu mma: chọn trọng tài đài cho từng trận rồi bốc thăm ba giám định tại trận (lưu luôn).
export function AssignView() {
  const router = useRouter();
  const ev = useCurrentEvent();
  const { event, eventId } = ev;
  const [day, setDay] = useState(1);
  const { data, isError, refetch } = useAssignment(eventId, day);
  const draw = useDrawJudges();
  const [slotId, setSlotId] = useState<string | null>(null);
  // TT đài BTC chọn từng trận trước khi bốc; chưa chọn thì dùng người đang giữ ghế đài.
  const [refPick, setRefPick] = useState<Record<string, string>>({});
  const firstDay = data?.days[0]?.day;
  const dayMissing = !!data && !data.days.some((d) => d.day === day);
  useEffect(() => {
    if (dayMissing && firstDay != null) setDay(firstDay);
  }, [dayMissing, firstDay]);

  const header = (sub?: React.ReactNode, eyebrow: React.ReactNode = "Trọng tài") => <PageHeader eyebrow={eyebrow} title="Phân công" subtitle={sub} />;
  if (!event || ev.isError || ev.isPending) return <>{header()}<EventBoundary ev={ev} /></>;
  if (isError) return <>{header()}<ErrorState what="dữ liệu phân công" onRetry={() => refetch()} /></>;
  if (!data || (dayMissing && firstDay != null)) return <>{header()}<Card><LoadingState label="Đang tải phân công…" /></Card></>;

  if (data.blocked)
    return (
      <>
        {header()}
        <Card>
          <EmptyState title="Chưa thể phân công">
            {data.blocked === "no-schedule" ? (
              <>
                Giải chưa chốt lịch thi đấu — phân công cần ngày/sàn đã chốt.
                <Button variant="ghost" onClick={() => router.push("/btc/schedule")}>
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
  const refOptions = [{ value: "", label: "— Chọn TT đài —" }, ...data.referees.map((r) => ({ value: r.id, label: `${r.name}${r.unitShort ? ` (${r.unitShort})` : ""}` }))];
  const refOf = (m: AssignMatch) => refPick[m.id] ?? m.seats.REF ?? "";

  // Bốc thăm xong BE đã lưu ghế và màn tự tải lại; chỉ cần bỏ lựa chọn TT đài tạm của trận.
  const runDraw = (m: AssignMatch) =>
    draw.mutate(
      { matchId: m.id, refereeId: refOf(m) },
      {
        onSuccess: () =>
          setRefPick((p) => {
            const rest = { ...p };
            delete rest[m.id];
            return rest;
          }),
      },
    );

  return (
    <>
      {header(
        <>
          Chọn <b>TT đài</b> cho từng trận rồi bấm <b>Bốc thăm</b>: hệ thống bốc ba giám định (J1–J3) và lưu luôn; bốc lại thì ghi đè.
        </>,
        <>
          Trọng tài ·{" "}
          <Scope>
            <span>{event.name}</span>
            {" · lịch chốt "}
            <span>{formatDateTime(data.publishedAt)}</span>
          </Scope>
        </>,
      )}
      <SignatureBand
        kind="ring"
        visual={<Ring outer={data.totals.seats ? data.totals.filled / data.totals.seats : 0} inner={0} />}
        stats={[
          ["Ghế đã có người", `${data.totals.filled}/${data.totals.seats}`],
          ["Ghế trống", data.totals.seats - data.totals.filled],
        ]}
        caption="Vòng ngoài: ghế đã có người trên cả giải"
      />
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
          const drawn = s.matches.filter((m) => m.seats.REF && m.seats.J1 && m.seats.J2 && m.seats.J3).length;
          return (
            <button key={s.slotId} type="button" className={cn("slotcard", s === slot && "on")} aria-pressed={s === slot} onClick={() => setSlotId(s.slotId)}>
              <div className="row sb">
                <b className="nm">{s.name}</b>
                <span className="mono" style={{ fontSize: 11 }}>
                  {s.startTime}–{s.endTime}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                {s.matches.length} trận · {drawn} trận đã đủ ghế
              </div>
            </button>
          );
        })}
      </div>
      {!slot ? (
        <Card>
          <EmptyState title="Ngày này chưa có sàn" />
        </Card>
      ) : (
        <Card className="as-card">
          <Table className="seatgrid">
              <thead>
                <tr>
                  <th className="stt" scope="col">
                    STT
                  </th>
                  <th>Trận</th>
                  <th>Nội dung · võ sĩ</th>
                  <th>{ROLE_LABEL.REF}</th>
                  {JUDGE_ROLES.map((k) => (
                    <th key={k}>{ROLE_LABEL[k]}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {slot.matches.map((m, i) => (
                  <tr key={m.id}>
                    <td className="stt as-c-stt">{i + 1}</td>
                    <td className="nw as-c-bout">
                      <b className="num as-bout">{m.bout ? `#${m.bout}` : "—"}</b>
                      <div className="as-meta">
                        {m.time} · {m.roundLabel}
                      </div>
                      {m.locked && (
                        <span className="badge as-guard">
                          <Icon name="lockSm" />
                          Đã/đang đấu
                        </span>
                      )}
                    </td>
                    <td className="as-fighters">
                      <b>{m.categoryName}</b>
                      <div>
                        <i className="dot r" />
                        {m.red.name} <span className="as-dim">{m.red.unitShort}</span>
                      </div>
                      <div>
                        <i className="dot b" />
                        {m.blue.name} <span className="as-dim">{m.blue.unitShort}</span>
                      </div>
                    </td>
                    <td className="as-c-ref" data-label={ROLE_LABEL.REF}>
                      <Select aria-label={`TT đài trận ${m.bout ? `#${m.bout}` : "chưa đánh số"}`} value={refOf(m)} options={refOptions} disabled={m.locked} onChange={(e) => setRefPick((p) => ({ ...p, [m.id]: e.target.value }))} />
                    </td>
                    {JUDGE_ROLES.map((k) => {
                      const id = m.seats[k];
                      const warn = id ? sameClubWarning(m, refs.get(id)) : "";
                      return (
                        <td key={k} className={cn("seatc", `as-c-${k.toLowerCase()}`)} data-label={ROLE_LABEL[k]}>
                          <div className={cn("seat", !id && "empty", warn && "warn", m.locked && "prot")}>
                            <b>{id ? name(id) : "Ghế trống"}</b>
                            {warn && <span className="wchip">{warn}</span>}
                          </div>
                        </td>
                      );
                    })}
                    <td className="nw as-c-act">
                      {!m.locked && (
                        <Access perm={PERMS.REFEREE_ASSIGNMENTS_DRAW} hide>
                          <Button
                            variant="dark"
                            size="sm"
                            icon="shuffle"
                            disabled={!refOf(m)}
                            title={refOf(m) ? undefined : "Chọn TT đài trước khi bốc thăm"}
                            loading={draw.isPending && draw.variables?.matchId === m.id}
                            onClick={() => runDraw(m)}
                          >
                            Bốc thăm
                          </Button>
                        </Access>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
          </Table>
        </Card>
      )}
    </>
  );
}
