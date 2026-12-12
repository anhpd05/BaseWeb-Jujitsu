"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Access } from "@/components/layout/Access";
import { Alert, Button, Card, CardFooter, CardHeader, CategoryCell, ConfirmDialog, EmptyState, ErrorState, FilterBar, FilterItem, KeyValue, LinkButton, LoadingState, Modal, PageHeader, Pager, PersonCell, SearchInput, Select, SignatureBand, Table, Tabs, Tr, usePagination, WarnChip } from "@/components/ui";
import { useAthletes, type AthleteDTO } from "@/features/competition/athletes";
import { useCategories } from "@/features/competition/categories";
import { useClubs } from "@/features/competition/clubs";
import { EventBoundary, EventStatusBadge, registrationWindow, useCurrentEvent } from "@/features/competition/events";
import { formatDateTime, genderLabel, initials } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import { useRouter, useSearchParams } from "next/navigation";
import { useAthleteEntries, useCancelEntry, useClubEntries } from "../entry-hooks";
import type { AthleteEntryDTO, ClubEntryDTO } from "@/api/competition/entries";
import { registrationView } from "../model";
import { EntryBadge } from "./EntryBadge";
import { RegisterIndividualModal } from "./RegisterIndividualModal";
import { RegisterTeamModal } from "./RegisterTeamModal";

type Dialog = { kind: "individual" | "team" } | { kind: "removed"; entry: ClubEntryDTO } | { kind: "cancel"; entry: ClubEntryDTO };
type StatusFilter = "all" | "PENDING" | "CONFIRMED" | "DISQUALIFIED" | "REMOVED";

/** Nội dung chờ của màn Nhập đăng ký khi đang đọc tham số URL: giữ tiêu đề, khối tải thay chỗ danh sách. */
export function RegisterEntriesFallback() {
  return (
    <>
      <PageHeader eyebrow="Tổ chức giải" title="Nhập đăng ký" />
      <Card><LoadingState label="Đang tải dữ liệu đăng ký…" /></Card>
    </>
  );
}

/**
 * BTC · Nhập đăng ký: BTC nhập đăng ký vào giải đang chọn thay một CLB (chọn ở thanh lọc, `?unitId=` chọn sẵn).
 * Hồ sơ vào trạng thái Chờ duyệt và được xác nhận ở màn Xác nhận đăng ký. Màn luôn giữ tiêu đề; đang tải, lỗi
 * và chưa có giải đều có khối nội dung riêng thay vì để trống.
 */
export function RegisterEntriesView() {
  const router = useRouter();
  const initialUnit = useSearchParams().get("unitId");
  const ev = useCurrentEvent();
  const { event, eventId } = ev;
  const clubsQ = useClubs();
  const athletesQ = useAthletes();
  const categoriesQ = useCategories(eventId);
  const categories = categoriesQ.data ?? [];
  const [unit, setUnit] = useState(initialUnit && /^\d+$/.test(initialUnit) ? Number(initialUnit) : null);
  const clubs = clubsQ.data ?? [];
  const athletes = athletesQ.data ?? [];
  const club = clubs.find((c) => c.id === unit);
  const unitId = club?.id ?? null;
  const entriesQ = useClubEntries(eventId, unitId);
  const athleteEntriesQ = useAthleteEntries(eventId, unitId);
  const entries = entriesQ.data ?? [];
  const athleteEntries = athleteEntriesQ.data ?? [];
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
  const page = usePagination(rows, 10, `${query}|${cat}|${st}|${eventId}|${unitId}`);

  const pageLoading = clubsQ.isPending || categoriesQ.isPending;
  const pageFailed = clubsQ.isError || categoriesQ.isError;
  const retryPage = () => {
    if (categoriesQ.isError) categoriesQ.refetch();
    if (clubsQ.isError) clubsQ.refetch();
  };
  const queries = [entriesQ, athleteEntriesQ, athletesQ];
  const clubLoading = !!club && queries.some((x) => x.isPending);
  const clubFailed = !!club && queries.some((x) => x.isError);
  const retryClub = () => queries.forEach((x) => x.isError && x.refetch());

  const rw = event ? registrationWindow(event) : null;
  const canReg = !!event && !!rw && event.status !== "ENDED" && (rw.kind === "open" || rw.kind === "nolimit");
  const live = entries.filter((r) => !r.removed);
  const removed = entries.filter((r) => r.removed);
  const rejected = live.filter((r) => r.status === "DISQUALIFIED");

  // matrix: removed entries do not count as "registered"
  const byAthlete = new Map<number, typeof athleteEntries>();
  for (const e of athleteEntries) {
    const list = byAthlete.get(e.athleteId);
    if (list) list.push(e);
    else byAthlete.set(e.athleteId, [e]);
  }
  const matrix = [...byAthlete.entries()]
    .map(([id, list]) => ({ id, list, n: list.filter((e) => !e.removed).length }))
    .sort((a, b) => b.n - a.n);

  const filtered = !!query || cat !== "all" || st !== "all";
  const clear = () => {
    setQ("");
    setCat("all");
    setSt("all");
  };

  const alertText = `${removed.length ? `${removed.length} hồ sơ bị BTC gỡ` : ""}${removed.length && rejected.length ? " và " : ""}${rejected.length ? `${rejected.length} hồ sơ bị từ chối/loại` : ""}. Muốn thi lại cần nhập đăng ký lại và xác nhận ở màn Xác nhận đăng ký.`;
  const showBody = !ev.isError && !pageLoading && !pageFailed;

  return (
    <Access perm={PERMS.REGISTRATIONS_CLUB_LIST}>
      <PageHeader
        back={{ label: "Xác nhận đăng ký", onClick: () => router.push("/btc/approval") }}
        eyebrow={
          <>
            {"Tổ chức giải"}
            {event && (
              <>
                {" · "}
                <EventStatusBadge status={event.status} />
              </>
            )}
          </>
        }
        title="Nhập đăng ký"
        subtitle={event ? `${event.name} · Bắt đầu ${formatDateTime(event.startTime)} · ${event.locationName}` : "BTC nhập đăng ký vào giải thay CLB. Hồ sơ nhập xong ở trạng thái Chờ duyệt."}
        actions={
          event && showBody && (
            <>
              <Access perm={PERMS.REGISTRATIONS_CREATE_TEAM} hide>
                <Button size="lg" variant="ghost" icon="users" disabled={!club || !canReg || !categories.length} onClick={() => setDialog({ kind: "team" })}>
                  Đăng ký đội
                </Button>
              </Access>
              <Access perm={PERMS.REGISTRATIONS_CREATE} hide>
                <Button size="lg" variant="primary" icon="plus" disabled={!club || !canReg || !categories.length} onClick={() => setDialog({ kind: "individual" })}>
                  Đăng ký cá nhân
                </Button>
              </Access>
            </>
          )
        }
      />
      <EventBoundary ev={ev}>
        {pageLoading && (
          <Card>
            <LoadingState label="Đang tải giải và danh sách CLB…" />
          </Card>
        )}
        {!pageLoading && pageFailed && <ErrorState what="nội dung thi đấu hoặc danh sách CLB" onRetry={retryPage} />}
        {showBody && event && rw && (
          <>
            {club && !clubLoading && !clubFailed && (
              <>
                <SignatureBand
                  kind="stats"
                  stats={[
                    ["Hồ sơ", live.length, "ink"],
                    ["Chờ duyệt", live.filter((r) => r.status === "PENDING").length, "amber"],
                    ["Đã duyệt", live.filter((r) => r.status === "CONFIRMED").length, "green"],
                    ["Bị gỡ / loại", removed.length + rejected.length, "red"],
                  ]}
                />
                <Alert tone={rw.kind === "open" ? (rw.closingSoon ? "warn" : "ok") : rw.kind === "closed" ? "err" : "info"} icon="clock">
                  <b>Đăng ký: {rw.label}.</b> {rw.text}
                  {!canReg && " Không thể thêm hoặc hủy hồ sơ lúc này."}
                </Alert>
                {categories.length === 0 && <Alert tone="warn">Giải chưa cấu hình hạng mục thi đấu. Cấu hình nội dung trước khi nhập đăng ký.</Alert>}
                {removed.length + rejected.length > 0 && <Alert tone="err">{alertText}</Alert>}
                <Tabs
                  value={view}
                  onChange={setView}
                  items={[
                    { value: "reg", label: "Theo hồ sơ", count: entries.length },
                    { value: "ath", label: "Theo VĐV", count: matrix.length },
                  ]}
                />
              </>
            )}
            <FilterBar>
              <FilterItem label="CLB nhập đăng ký" width="lg">
                <Select
                  aria-label="CLB nhập đăng ký"
                  value={club ? String(club.id) : ""}
                  onChange={(e) => {
                    setUnit(e.target.value ? Number(e.target.value) : null);
                    setOpen(new Set());
                    clear();
                  }}
                  options={[{ value: "", label: "— Chọn CLB —" }, ...clubs.map((c) => ({ value: String(c.id), label: c.name }))]}
                />
              </FilterItem>
              {club && !clubLoading && !clubFailed && (
                <FilterItem label="Tìm kiếm" width="lg">
                  <SearchInput aria-label="Tìm VĐV" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm VĐV" />
                </FilterItem>
              )}
              {club && !clubLoading && !clubFailed && view === "reg" && (
                <>
                  <FilterItem label="Nội dung">
                    <Select aria-label="Nội dung" value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
                  </FilterItem>
                  <FilterItem label="Trạng thái">
                    <Select
                      aria-label="Trạng thái"
                      value={st}
                      onChange={(e) => setSt(e.target.value as StatusFilter)}
                      options={[
                        { value: "all", label: "Mọi trạng thái" },
                        { value: "PENDING", label: "Chờ duyệt" },
                        { value: "CONFIRMED", label: "Đã duyệt" },
                        { value: "DISQUALIFIED", label: "Đã loại" },
                        { value: "REMOVED", label: "BTC đã gỡ" },
                      ]}
                    />
                  </FilterItem>
                  {filtered && (
                    <FilterItem width="auto">
                      <Button variant="ghost" icon="refresh" onClick={clear}>
                        Xóa bộ lọc
                      </Button>
                    </FilterItem>
                  )}
                </>
              )}
            </FilterBar>

            {!club && (
              <Card>
                <EmptyState title={clubs.length ? "Chưa chọn CLB" : "Chưa có CLB"}>
                  {clubs.length ? "Chọn CLB ở trên, sau đó chọn VĐV và nội dung để nhập đăng ký thay CLB." : "Thêm CLB và VĐV trước để nhập đăng ký."}
                  {!clubs.length && <Access perm={PERMS.CLUBS_LIST} hide><Button variant="ghost" icon="users" href="/btc/clubs">Mở Câu lạc bộ</Button></Access>}
                </EmptyState>
              </Card>
            )}
            {club && clubLoading && (
              <Card>
                <LoadingState label={`Đang tải hồ sơ của ${club.name}…`} />
              </Card>
            )}
            {club && !clubLoading && clubFailed && <ErrorState what={`hồ sơ của ${club.name}`} onRetry={retryClub} />}

            {club && !clubLoading && !clubFailed && view === "reg" && (
              <Card>
                {entries.length === 0 && (
                  <EmptyState title="Chưa có hồ sơ">
                    {`Chưa có hồ sơ nào của ${club.name}. `}
                    <Access perm={PERMS.REGISTRATIONS_CREATE} hide>
                      <Button variant="ghost" icon="plus" disabled={!canReg || !categories.length} onClick={() => setDialog({ kind: "individual" })}>
                        Đăng ký cá nhân
                      </Button>
                    </Access>
                  </EmptyState>
                )}
                {entries.length > 0 && rows.length === 0 && (
                  <EmptyState title="Không có hồ sơ phù hợp">
                    {query ? <>Không có hồ sơ khớp “{q.trim()}”. </> : "Không có hồ sơ khớp bộ lọc. "}
                    <LinkButton onClick={clear}>Xóa bộ lọc</LinkButton>
                  </EmptyState>
                )}
                {rows.length > 0 && (
                  <>
                    <CardHeader title="Hồ sơ đăng ký" />
                    <Table minWidth={1016} className="rg-table">
                      <thead>
                        <tr>
                          <th className="stt" scope="col">STT</th>
                          <th>Vận động viên</th>
                          <th>Hình thức</th>
                          <th>Nội dung</th>
                          <th className="r">Ngày nộp</th>
                          <th>Trạng thái</th>
                          <th className="r">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {page.rows.map((r, row) => {
                          const v = registrationView(r);
                          const isOpen = open.has(r.id);
                          return (
                            <Fragment key={r.id}>
                              <Tr hover className={r.removed ? "is-removed" : undefined}>
                                <td className="stt">{page.page * page.size + row + 1}</td>
                                <td>
                                  <PersonCell initials={v.initials} color={r.unit.color} name={v.name} meta={`${v.year} · ${v.gender}`}>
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
                                        className="rg-team-toggle"
                                        icon={isOpen ? "chevU" : "chevD"}
                                        aria-expanded={isOpen}
                                        onClick={() =>
                                          setOpen((o) => {
                                            const n = new Set(o);
                                            if (!n.delete(r.id)) n.add(r.id);
                                            return n;
                                          })
                                        }
                                      >
                                        {`Đội · ${r.members.length + 1} người`}
                                      </LinkButton>
                                    )}
                                  </PersonCell>
                                </td>
                                <td>{r.category.isTeam ? "Đội" : "Cá nhân"}</td>
                                <td>
                                  <CategoryCell tag={v.categoryTag} name={v.category} meta={v.categoryMeta} />
                                </td>
                                <td className="r nw">{v.submitted}</td>
                                <td className="rg-state">
                                  <EntryBadge status={r.status} removed={r.removed} />
                                  {r.removed && (
                                    <div className="rg-reason">
                                      {"Lý do: "}
                                      {r.removedReason || "Không ghi lý do"}{" "}
                                      <LinkButton onClick={() => setDialog({ kind: "removed", entry: r })}>Chi tiết</LinkButton>
                                    </div>
                                  )}
                                </td>
                                <td>
                                  <div className="acts">
                                    {canReg && !r.removed && r.status === "PENDING" && (
                                      <Access perm={PERMS.REGISTRATIONS_CANCEL} hide>
                                        <Button variant="danger" size="sm" onClick={() => setDialog({ kind: "cancel", entry: r })}>
                                          Hủy hồ sơ
                                        </Button>
                                      </Access>
                                    )}
                                  </div>
                                </td>
                              </Tr>
                              {isOpen &&
                                // Thành viên không có id riêng và có thể trùng tên: key kèm vị trí để React không gộp mất dòng.
                                v.members.map((m, i) => (
                                  <Tr key={`${i}-${m.name}`} sub>
                                    <td colSpan={7} className="rg-member">
                                      <PersonCell initials={m.initials} size={28} name={m.name} meta={`Thành viên · ${m.gender} · ${m.year}`} />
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

            {club && !clubLoading && !clubFailed && view === "ath" && (
              <AthleteMatrix
                matrix={matrix}
                athletes={athletes}
                query={query}
                resetKey={`${eventId}|${unitId}`}
                empty={
                  <EmptyState title="Chưa có VĐV nào được đăng ký">
                    {`${club.name} chưa có hồ sơ đăng ký trong giải này.`}
                    <Access perm={PERMS.REGISTRATIONS_CREATE} hide>
                      <Button variant="ghost" icon="plus" disabled={!canReg || !categories.length} onClick={() => setDialog({ kind: "individual" })}>
                        Đăng ký cá nhân
                      </Button>
                    </Access>
                  </EmptyState>
                }
              />
            )}
          </>
        )}

      </EventBoundary>
      {event && club && dialog?.kind === "individual" && <RegisterIndividualModal eventId={eventId} eventStart={event.startTime} unitId={club.id} clubName={club.name} categories={categories} onClose={close} />}
      {club && dialog?.kind === "team" && <RegisterTeamModal eventId={eventId} unitId={club.id} clubName={club.name} categories={categories} onClose={close} />}
      {dialog?.kind === "removed" && (
        <Modal
          open
          onClose={close}
          eyebrow={dialog.entry.athlete.fullName}
          title="Chi tiết hồ sơ bị gỡ"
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
          <Alert tone="info">Muốn thi lại nội dung này, nhập đăng ký lại cho VĐV và xác nhận ở màn Xác nhận đăng ký. Hồ sơ cũ vẫn hiển thị để đối chiếu.</Alert>
        </Modal>
      )}
      {dialog?.kind === "cancel" && (
        <ConfirmDialog
          title="Hủy hồ sơ đăng ký"
          eyebrow={dialog.entry.athlete.fullName}
          danger
          confirmLabel="Hủy hồ sơ"
          loading={cancel.isPending}
          body={[`Rút hồ sơ khỏi nội dung ${dialog.entry.category.name}. VĐV vẫn còn trong danh sách VĐV của CLB.`]}
          onClose={close}
          onConfirm={() => cancel.mutate(dialog.entry.id, { onSuccess: close })}
        />
      )}
    </Access>
  );
}

// Tab "Theo VĐV": mỗi VĐV một dòng kèm các nội dung đã đăng ký; lọc theo ô tìm tên của thanh lọc, phân trang 10 dòng, đổi giải/CLB thì về trang 1.
function AthleteMatrix({ matrix, athletes, query, resetKey, empty }: { matrix: { id: number; list: AthleteEntryDTO[]; n: number }[]; athletes: AthleteDTO[]; query: string; resetKey: string; empty: ReactNode }) {
  const rows = matrix.flatMap((m) => {
    const athlete = athletes.find((x) => x.id === m.id);
    return athlete && (!query || athlete.fullName.toLowerCase().includes(query)) ? [{ ...m, athlete }] : [];
  });
  const page = usePagination(rows, 10, `${resetKey}|${query}`);
  return (
    <Card>
      {matrix.length === 0 ? empty : rows.length === 0 && <EmptyState title="Không có VĐV phù hợp">Không có VĐV khớp ô tìm kiếm.</EmptyState>}
      {page.rows.map((a) => (
        <AthleteMatrixRow key={a.id} athlete={a.athlete} list={a.list} n={a.n} />
      ))}
      <CardFooter>
        <span>Hồ sơ “BTC đã gỡ” không tính là đã đăng ký — có thể nhập lại nội dung đó cho VĐV.</span>
        <Pager p={page} />
      </CardFooter>
    </Card>
  );
}

// Một dòng của chế độ "Theo VĐV": VĐV + các nội dung đã đăng ký; bỏ qua khi hồ sơ VĐV gốc không còn.
function AthleteMatrixRow({ athlete: a, list, n }: { athlete: AthleteDTO | undefined; list: AthleteEntryDTO[]; n: number }) {
  if (!a) return null;
  return (
    <div className="lrow rg-mx">
      <div className="av" aria-hidden="true">
        {initials(a.fullName)}
      </div>
      <div className="rg-mx-who">
        <div className="rg-mx-name">{a.fullName}</div>
        <div className="rg-mx-meta">
          {a.dob ? a.dob.slice(0, 4) : "—"} · {genderLabel(a.gender)} · {n} nội dung đang hiệu lực
        </div>
        {n > 1 && <WarnChip>Nhiều nội dung</WarnChip>}
      </div>
      <div className="row grow rg-mx-tags">
        {list.map((e) => (
          <span key={e.registrationId} className="tag">
            {e.categoryName + (e.isLead === false ? " (thành viên đội)" : e.isLead && e.isTeamCategory ? " (trưởng nhóm)" : "")} <EntryBadge status={e.status} removed={e.removed} />
          </span>
        ))}
      </div>
    </div>
  );
}
