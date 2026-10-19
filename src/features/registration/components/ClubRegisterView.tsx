"use client";

import { Fragment, useState } from "react";
import { Alert, Button, Card, CardFooter, EmptyState, Icon, KeyValue, KpiStrip, LinkButton, Modal, PageHeader, Pager, PersonCell, SearchInput, Select, Table, Tabs, Tr, usePagination, WarnChip, ConfirmDialog } from "@/components/ui";
import { useAthletes } from "@/features/athletes";
import { useCategories } from "@/features/categories";
import { EventStatusBadge, registrationWindow, useCurrentEvent } from "@/features/events";
import { formatDateTime, genderLabel, initials } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useAthleteEntries, useCancelEntry, useClubEntries } from "../club-hooks";
import type { AthleteEntryDTO, ClubEntryDTO } from "../club-api";
import { registrationView } from "../model";
import { EntryBadge } from "./EntryBadge";
import { RegisterIndividualModal } from "./RegisterIndividualModal";
import { RegisterTeamModal } from "./RegisterTeamModal";
import { ClubRegistrationRing } from "./ClubRegistrationRing";

type Dialog = { kind: "individual" | "team" } | { kind: "removed"; entry: ClubEntryDTO } | { kind: "cancel"; entry: ClubEntryDTO };
type StatusFilter = "all" | "PENDING" | "CONFIRMED" | "DISQUALIFIED" | "REMOVED";

/** CLB · Đăng ký VĐV into the current event: entries by record or by athlete, with individual / team registration. */
export function ClubRegisterView({ unitId, unitName }: { unitId: number; unitName: string }) {
  const router = useRouter();
  const { event, eventId } = useCurrentEvent({ forClub: true });
  const { data: categories = [] } = useCategories(eventId);
  const { data: entries = [] } = useClubEntries(eventId, unitId);
  const { data: athleteEntries = [] } = useAthleteEntries(eventId, unitId);
  const cancel = useCancelEntry();
  const [view, setView] = useState<"reg" | "ath">("reg");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [st, setSt] = useState<StatusFilter>("all");
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  const query = q.trim().toLowerCase();
  const rows = entries.filter((r) => (!query || r.athlete.fullName.toLowerCase().includes(query)) && (cat === "all" || r.category.id === cat) && (st === "all" || (st === "REMOVED" ? r.removed : !r.removed && r.status === st)));
  const page = usePagination(rows, 10, `${query}|${cat}|${st}|${eventId}`);
  if (!event) return null;

  const rw = registrationWindow(event);
  const canReg = event.status !== "ENDED" && (rw.kind === "open" || rw.kind === "nolimit");
  const live = entries.filter((r) => !r.removed);
  const removed = entries.filter((r) => r.removed);
  const rejected = live.filter((r) => r.status === "DISQUALIFIED");

  // matrix: removed entries do not count as "registered"
  const byAthlete = new Map<number, typeof athleteEntries>();
  athleteEntries.forEach((e) => byAthlete.set(e.athleteId, [...(byAthlete.get(e.athleteId) ?? []), e]));
  const matrix = [...byAthlete.entries()]
    .map(([id, list]) => ({ id, list, n: list.filter((e) => !e.removed).length }))
    .sort((a, b) => b.n - a.n);

  const alertText = `${removed.length ? `${removed.length} hồ sơ bị BTC gỡ` : ""}${removed.length && rejected.length ? " và " : ""}${rejected.length ? `${rejected.length} hồ sơ bị từ chối/loại` : ""}. Muốn thi lại cần đăng ký lại và chờ BTC duyệt.`;

  return (
    <>
      <button type="button" className="back" onClick={() => router.push("/clb/comp")}>
        <Icon name="back" />
        {" Danh sách giải"}
      </button>
      <PageHeader
        tag="VĐV"
        eyebrow={
          <>
            {"Đăng ký VĐV · "}
            <EventStatusBadge status={event.status} />
          </>
        }
        title={event.name}
        subtitle={`Bắt đầu ${formatDateTime(event.startTime)} · ${event.locationName}`}
        actions={
          <>
            <Button size="lg" variant="ghost" icon="users" disabled={!canReg || !categories.length} onClick={() => setDialog({ kind: "team" })}>
              {" Đăng ký đội"}
            </Button>
            <Button size="lg" variant="primary" icon="plus" disabled={!canReg || !categories.length} onClick={() => setDialog({ kind: "individual" })}>
              {" Đăng ký cá nhân"}
            </Button>
          </>
        }
      />
      <ClubRegistrationRing entries={live} />
      <Alert tone={rw.kind === "open" ? (rw.closingSoon ? "warn" : "ok") : rw.kind === "closed" ? "err" : "info"} icon="clock">
        <b>Đăng ký: {rw.label}.</b> {rw.text}
        {!canReg && " Không thể thêm hoặc hủy hồ sơ lúc này."}
      </Alert>
      {categories.length === 0 && <Alert tone="warn">Giải chưa cấu hình hạng mục thi đấu. Liên hệ BTC trước khi đăng ký.</Alert>}
      <KpiStrip
        items={[
          { label: "Tổng đăng ký", value: live.length, sub: "Đội tính 1" },
          { label: "Chờ duyệt", value: live.filter((r) => r.status === "PENDING").length, tone: "amber", sub: "BTC chưa xử lý" },
          { label: "Đã duyệt", value: live.filter((r) => r.status === "CONFIRMED").length, tone: "green", sub: "CONFIRMED" },
          { label: "Bị gỡ / loại", value: removed.length + rejected.length, tone: "red", sub: `${removed.length} BTC gỡ · ${rejected.length} loại` },
        ]}
      />
      {removed.length + rejected.length > 0 && <Alert tone="err">{alertText}</Alert>}
      <div className="row sb">
        <Tabs
          style={{ border: 0 }}
          value={view}
          onChange={setView}
          items={[
            { value: "reg", label: "Theo hồ sơ", count: entries.length },
            { value: "ath", label: "Theo VĐV", count: matrix.length },
          ]}
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ width: 220 }}>
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm VĐV" />
          </div>
          <div style={{ width: 220 }}>
            <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
          </div>
          <div style={{ width: 170 }}>
            <Select
              value={st}
              onChange={(e) => setSt(e.target.value as StatusFilter)}
              options={[
                { value: "all", label: "Mọi trạng thái" },
                { value: "PENDING", label: "Chờ duyệt" },
                { value: "CONFIRMED", label: "Đã duyệt" },
                { value: "DISQUALIFIED", label: "Loại" },
                { value: "REMOVED", label: "BTC đã gỡ" },
              ]}
            />
          </div>
        </div>
      </div>

      {view === "reg" && (
        <Card>
          {entries.length === 0 && <EmptyState title="Chưa có hồ sơ">Bấm Đăng ký cá nhân hoặc Đăng ký đội để nộp hồ sơ đầu tiên.</EmptyState>}
          {entries.length > 0 && rows.length === 0 && <EmptyState title="Không khớp bộ lọc" />}
          {rows.length > 0 && (
            <>
              <Table minWidth={960}>
                <thead>
                  <tr>
                    <th>Vận động viên</th>
                    <th>Hình thức</th>
                    <th>Nội dung</th>
                    <th>Ngày nộp</th>
                    <th>Trạng thái</th>
                    <th className="r">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {page.rows.map((r) => {
                    const v = registrationView(r);
                    const isOpen = open.has(r.id);
                    return (
                      <Fragment key={r.id}>
                        <Tr hover className={r.removed ? "dim" : undefined}>
                          <td>
                            <PersonCell initials={v.initials} color="var(--ink)" name={v.name} meta={`${v.year} · ${v.gender}`}>
                              {v.warnings.length > 0 && (
                                <div className="warns">
                                  {v.warnings.map((w) => (
                                    <WarnChip key={w.text} icon={false} tone={w.severe ? "red" : "amber"}>
                                      {w.text}
                                    </WarnChip>
                                  ))}
                                </div>
                              )}
                              {r.isTeam && (
                                <LinkButton
                                  icon={isOpen ? "chevU" : "chevD"}
                                  style={{ fontSize: 11.5, marginTop: 3 }}
                                  onClick={() =>
                                    setOpen((o) => {
                                      const n = new Set(o);
                                      if (!n.delete(r.id)) n.add(r.id);
                                      return n;
                                    })
                                  }
                                >
                                  {`Đội · ${r.members.length} thành viên`}
                                </LinkButton>
                              )}
                            </PersonCell>
                          </td>
                          <td>{r.category.isTeam ? "Đội" : "Cá nhân"}</td>
                          <td>
                            <div className="cat">
                              <span className="tagk">{v.categoryTag}</span>
                              <div>
                                <div className="t">{v.category}</div>
                                <div className="m">{v.categoryMeta}</div>
                              </div>
                            </div>
                          </td>
                          <td className="nw">{v.submitted}</td>
                          <td>
                            <EntryBadge status={r.status} removed={r.removed} />
                            {r.removed && (
                              <div style={{ fontSize: 11.5, color: "var(--red)", marginTop: 4, maxWidth: 240 }}>
                                {"Lý do: "}
                                {r.removedReason || "Không ghi lý do"}{" "}
                                <LinkButton style={{ fontSize: 11.5 }} onClick={() => setDialog({ kind: "removed", entry: r })}>
                                  Chi tiết
                                </LinkButton>
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="acts">
                              {canReg && !r.removed && r.status === "PENDING" && (
                                <Button variant="danger" size="sm" onClick={() => setDialog({ kind: "cancel", entry: r })}>
                                  Hủy hồ sơ
                                </Button>
                              )}
                            </div>
                          </td>
                        </Tr>
                        {isOpen &&
                          v.members.map((m) => (
                            <Tr key={m.name} sub>
                              <td colSpan={6}>
                                <PersonCell initials={m.initials} color="var(--ghost)" size={28} name={<span style={{ fontWeight: 500 }}>{m.name}</span>} meta={`Thành viên · ${m.gender} · ${m.year}`} style={{ paddingLeft: 44 }} />
                              </td>
                            </Tr>
                          ))}
                      </Fragment>
                    );
                  })}
                </tbody>
              </Table>
              <CardFooter>
                <span>Hồ sơ BTC đã gỡ vẫn hiển thị kèm lý do. Số đăng ký không đồng nghĩa số VĐV.</span>
                <Pager p={page} always />
              </CardFooter>
            </>
          )}
        </Card>
      )}

      {view === "ath" && (
        <Card>
          {entries.length === 0 && <EmptyState>Chưa có VĐV nào được đăng ký.</EmptyState>}
          {matrix.map((a) => (
            <AthleteMatrixRow key={a.id} unitId={unitId} athleteId={a.id} list={a.list} n={a.n} />
          ))}
          <CardFooter>
            <span>Hồ sơ “BTC đã gỡ” không tính là đã đăng ký — đơn vị có thể nộp lại nội dung đó.</span>
          </CardFooter>
        </Card>
      )}

      {dialog?.kind === "individual" && <RegisterIndividualModal eventId={eventId} eventStart={event.startTime} unitId={unitId} unitName={unitName} categories={categories} onClose={close} />}
      {dialog?.kind === "team" && <RegisterTeamModal eventId={eventId} unitId={unitId} categories={categories} onClose={close} />}
      {dialog?.kind === "removed" && (
        <Modal
          open
          onClose={close}
          eyebrow="Hồ sơ bị BTC gỡ"
          title={dialog.entry.athlete.fullName}
          note=""
          actions={
            <Button variant="dark" onClick={close}>
              Đã hiểu
            </Button>
          }
        >
          <KeyValue
            items={[
              ["Nội dung", dialog.entry.category.name],
              ["Gỡ bởi", dialog.entry.removedBy],
              [
                "Lý do",
                <>
                  <b>{dialog.entry.removedReason || "Không ghi lý do"}</b>
                  {!dialog.entry.removedReason && <div className="fhelp">BTC không ghi lý do khi gỡ.</div>}
                </>,
              ],
            ]}
          />
          <Alert tone="info">Muốn thi lại nội dung này, đơn vị đăng ký lại và chờ BTC duyệt. Hồ sơ cũ vẫn hiển thị để đối chiếu.</Alert>
        </Modal>
      )}
      {dialog?.kind === "cancel" && (
        <ConfirmDialog
          title="Hủy hồ sơ đăng ký"
          eyebrow={dialog.entry.athlete.fullName}
          danger
          confirmLabel="Hủy hồ sơ"
          loading={cancel.isPending}
          body={[`Rút hồ sơ khỏi nội dung ${dialog.entry.category.name}. VĐV vẫn còn trong danh sách VĐV của đơn vị.`]}
          onClose={close}
          onConfirm={() => cancel.mutate(dialog.entry.id, { onSuccess: close })}
        />
      )}
    </>
  );
}

function AthleteMatrixRow({ unitId, athleteId, list, n }: { unitId: number; athleteId: number; list: AthleteEntryDTO[]; n: number }) {
  const { data: athletes = [] } = useAthletes(unitId);
  const a = athletes.find((x) => x.id === athleteId);
  if (!a) return null;
  return (
    <div className="lrow" style={{ alignItems: "flex-start" }}>
      <div className="av" style={{ background: "var(--ink)" }}>
        {initials(a.fullName)}
      </div>
      <div style={{ width: 220, flexShrink: 0 }}>
        <div style={{ fontWeight: 600 }}>{a.fullName}</div>
        <div style={{ fontSize: 11, color: "var(--muted)" }}>
          {a.dob ? a.dob.slice(0, 4) : "—"} · {genderLabel(a.gender)} · {n} nội dung đang hiệu lực
        </div>
        {n > 1 && (
          <span className="wchip" style={{ marginTop: 4 }}>
            <Icon name="alert" />
            Nhiều nội dung
          </span>
        )}
      </div>
      <div className="row grow" style={{ gap: 6 }}>
        {list.map((e) => (
          <span key={e.registrationId} className="tag" style={{ padding: "4px 8px", fontWeight: 600 }}>
            {e.categoryName + (e.isLead === false ? " (thành viên đội)" : e.isLead && e.isTeamCategory ? " (trưởng nhóm)" : "")}{" "}
            <EntryBadge status={e.status} removed={e.removed} />
          </span>
        ))}
      </div>
    </div>
  );
}
