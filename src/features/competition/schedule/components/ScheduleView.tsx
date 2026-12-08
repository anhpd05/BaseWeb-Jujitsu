"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Alert, Badge, Button, Card, CardHeader, Icon, IconButton, LinkButton, PageHeader, SearchInput, Select, FilterBar, FilterItem } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useCurrentEvent } from "@/features/competition/events";
import { MATCH_STATUS, useMatches, type MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { BoardSlot } from "@/api/competition/schedule";
import { useSchedule, useScheduleBoard, type ScheduleBoard } from "../hooks";
import { hhmm, isLocked, queueDepth, slotEnd, slotStart, timeAt, dayWarnings, weekday } from "../model";
import { AddSlotModal, AssignRoundsModal, AutoAssignModal, DeleteSlotModal, EditDayModal, EditSlotModal, ProtectedSlotModal, PublishModal } from "./ScheduleModals";
import { QueueItem } from "./QueueItem";
import { ScheduleTimeline } from "./ScheduleTimeline";

type Dialog =
  | { kind: "add" | "auto" | "day" | "publish" }
  | { kind: "edit" | "delete" | "protected" | "rounds"; slot: BoardSlot };

const NO_FILTER = { q: "", cat: "all", unit: "all" };

/** OPS-05 · Lịch thi đấu: mat board (draft) → save → publish. */
export function ScheduleView() {
  const router = useRouter();
  const toast = useToast();
  const { eventId } = useCurrentEvent();
  const { data: matches = [] } = useMatches(eventId);
  const { data: server } = useSchedule(eventId);
  const board = useScheduleBoard(eventId, matches);
  const [day, setDay] = useState(1);
  const [f, setF] = useState(NO_FILTER);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [pubResult, setPubResult] = useState<{ title: string; text: string } | null>(null);
  const b = board.board;
  if (!b || !server) return null;

  const close = () => setDialog(null);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const dd = b.days.find((d) => d.day === day)?.date ?? b.days[0]?.date ?? "";
  const daySlots = b.slots.filter((s) => s.day === day);
  const placed = new Set(b.slots.flatMap((s) => s.queue));
  const bracketCats = [...new Map(matches.filter((m) => m.categoryBracket !== "none").map((m) => [m.categoryId, m])).values()].sort((x, y) => x.categoryOrder - y.categoryOrder);
  const q = f.q.trim().toLowerCase();
  const visible = (m: MatchDTO) =>
    (!q || [m.red, m.blue].some((s) => s.known && s.name.toLowerCase().includes(q))) &&
    (f.cat === "all" || m.categoryId === f.cat) &&
    (f.unit === "all" || [m.red.unitId, m.blue.unitId].some((u) => String(u) === f.unit));
  const pool = matches.filter((m) => m.categoryBracket !== "none" && !placed.has(m.id));
  const poolShown = pool.filter(visible).sort((x, y) => x.categoryOrder - y.categoryOrder || x.roundNumber - y.roundNumber);
  const ready = (m: MatchDTO) => m.red.known && m.blue.known && m.categoryPublished;
  // Đơn vị lấy từ chính các trận (không gọi thêm danh sách CLB, vốn cần quyền riêng).
  const units = [...new Map(matches.flatMap((m) => [m.red, m.blue]).filter((s) => s.unitId !== null).map((s) => [s.unitId!, { id: s.unitId!, name: s.unit }])).values()].sort((x, y) => x.name.localeCompare(y.name, "vi"));
  const names = new Map<number, string>();
  matches.forEach((m) => {
    if (m.redAthleteId) names.set(m.redAthleteId, m.red.name);
    if (m.blueAthleteId) names.set(m.blueAthleteId, m.blue.name);
  });
  const missing = daySlots.reduce((n, s) => n + s.queue.filter((id) => !byId.has(id)).length, 0);
  const warns = [
    ...dayWarnings(day, daySlots, byId, (id) => names.get(id) ?? ""),
    ...(missing ? [{ text: `${missing} trận trong lịch không còn dữ liệu — không được tính vào số trận và không hiện trên bảng.`, severe: false }] : []),
  ];
  const noMatch = `Không có trận khớp${q ? ` “${f.q.trim()}”` : " bộ lọc"}.`;
  const clearFilter = () => setF(NO_FILTER);
  const noChanges = board.dirty === 0;

  return (
    <>
      <PageHeader
        eyebrow="Sắp xếp & Thi đấu"
        title="Lịch thi đấu"
        subtitle={
          <div className="sc-sub">
            <span>{board.savedAt ? `Đã lưu nháp lúc ${board.savedAt}` : "Chưa có thay đổi"}</span>
            {board.dirty > 0 && <Badge tone="pending">{board.dirty} thay đổi chưa lưu</Badge>}
            <Badge tone={server.publishedAt ? "teal" : "outline"}>{server.publishedAt ? `Đã chốt lịch lúc ${formatDateTime(server.publishedAt)}` : "Chưa chốt lịch"}</Badge>
          </div>
        }
        actions={
          <>
            <Button variant="ghost" icon="monitor" onClick={() => router.push("/btc/schedule/preview")}>
              Mở màn khán giả
            </Button>
            <Button variant="ghost" icon="wand" onClick={() => setDialog({ kind: "auto" })}>
              Tự động xếp sàn
            </Button>
            <Button variant="ghost" icon="plus" onClick={() => setDialog({ kind: "add" })}>
              Tạo sàn
            </Button>
            <Button variant="ghost" icon="calendar" onClick={() => setDialog({ kind: "day" })}>
              Sửa ngày
            </Button>
          </>
        }
      />
      <ScheduleTimeline slots={daySlots} byId={byId} />
      <div className="sc-save">
        <div className="tabs">
          {b.days.map((d) => (
            <button key={d.day} type="button" className={cn("tab", d.day === day && "on")} aria-pressed={d.day === day} onClick={() => setDay(d.day)}>
              Ngày {d.day} · {weekday(d.date)} {formatDate(d.date)}
              <span className="n">{b.slots.filter((s) => s.day === d.day).reduce((n, s) => n + s.queue.filter((id) => byId.has(id)).length, 0)} trận</span>
            </button>
          ))}
        </div>
        <div className="row">
          <Button variant="ghost" disabled={noChanges} onClick={board.cancel}>
            Hủy thay đổi
          </Button>
          <Access perm={PERMS.SCHEDULES_UPDATE} hide>
            <Button variant="dark" disabled={noChanges} loading={board.saving} onClick={board.save}>
              Lưu bảng (nháp)
            </Button>
          </Access>
          <Access perm={PERMS.SCHEDULES_PUBLISH} hide>
            <Button variant="primary" icon="check" onClick={() => setDialog({ kind: "publish" })}>
              Chốt lịch
            </Button>
          </Access>
        </div>
      </div>
      <div className="fhelp">
        Chỉ thứ tự trận trong sàn là bản nháp, lịch khán giả đổi khi bấm <b>Chốt lịch</b>. Ngày, giờ bắt đầu, số phút và delay của sàn có hiệu lực ngay khi lưu bảng, kể cả với trận đã chốt. Sàn đã có trận đang/đã đấu bị khóa, chỉ đổi được tên.
      </div>
      {pubResult && (
        <Alert tone="ok" icon="info" action={<LinkButton onClick={() => setPubResult(null)}>Đóng</LinkButton>}>
          <b>{pubResult.title}</b>
          <div>{pubResult.text}</div>
        </Alert>
      )}
      {board.warnings.length > 0 && (
        <Alert tone="warn">
          <b>Cảnh báo sau lần lưu gần nhất</b>
          <ul>
            {board.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}
      {warns.length > 0 && (
        <Alert tone="warn">
          <b>Cảnh báo xếp sàn</b>
          <ul>
            {warns.map((w) => (
              <li key={w.text}>{w.text}</li>
            ))}
          </ul>
        </Alert>
      )}
      <FilterBar>
        <FilterItem label="Tìm VĐV trên bảng" width="lg">
          <SearchInput value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Tên VĐV" aria-label="Tìm VĐV trên bảng" />
        </FilterItem>
        <FilterItem label="Nội dung" width="lg">
          <Select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} aria-label="Lọc theo nội dung" options={[{ value: "all", label: "Mọi nội dung" }, ...bracketCats.map((m) => ({ value: m.categoryId, label: m.categoryName }))]} />
        </FilterItem>
        <FilterItem label="Đơn vị" width="lg">
          <Select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} aria-label="Lọc theo đơn vị" options={[{ value: "all", label: "Mọi đơn vị" }, ...units.map((u) => ({ value: String(u.id), label: u.name }))]} />
        </FilterItem>
      </FilterBar>
      <div className="board">
        <Card className="pool">
          <CardHeader
            level="h3"
            title="Chưa xếp sàn"
            actions={
              <span className="sc-count">
                {pool.filter(ready).length} sẵn sàng · {pool.length - pool.filter(ready).length} chờ
              </span>
            }
          />
          {poolShown.length === 0 && (
            <div className="sc-empty">
              {pool.length === 0 ? (
                "Mọi trận đã được xếp sàn."
              ) : (
                <>
                  {noMatch} <LinkButton onClick={clearFilter}>Xóa lọc</LinkButton>
                </>
              )}
            </div>
          )}
          <div className="sc-pool-list">
            {poolShown.map((m) => {
              const ok = ready(m);
              const draft = m.categoryBracket === "draft";
              return (
                <div key={m.id} className={cn("it", !ok && "wait")}>
                  <div className="sc-it-top">
                    <span className="sc-it-round">
                      {m.roundLabel} · {m.categoryAgeGroup}
                    </span>
                    {draft ? <Badge tone="pending">Nháp</Badge> : ok ? <Badge tone="ok">Sẵn sàng</Badge> : <Badge>Chờ vòng trước</Badge>}
                  </div>
                  <div className="sc-it-cat">{m.categoryName}</div>
                  <div className="sc-it-pair">
                    <div className={m.red.state}>
                      <i className="dot r" />
                      {m.red.name}
                    </div>
                    <div className={m.blue.state}>
                      <i className="dot b" />
                      {m.blue.name}
                    </div>
                  </div>
                  {m.bout && <span className="wchip grey">Lịch cũ #{m.bout} · cần xếp lại</span>}
                  {ok && (
                    <Select
                      value=""
                      className="sc-place"
                      aria-label={`Xếp vào sàn: ${m.categoryName} ${m.roundLabel}`}
                      onChange={(e) => e.target.value && board.ops.place(m.id, e.target.value)}
                      options={[{ value: "", label: "Xếp vào sàn…" }, ...daySlots.map((s) => ({ value: s.slotId, label: `${s.name} · ${formatDate(dd).slice(0, 5)}` }))]}
                    />
                  )}
                  {draft && <span className="fhelp">Công khai sơ đồ trước khi xếp sàn.</span>}
                </div>
              );
            })}
          </div>
        </Card>
        <div className="mats">
          {daySlots.length === 0 && (
            <Card>
              <div className="empty">
                <div className="t">Ngày này chưa có sàn</div>
                <Button variant="primary" icon="plus" onClick={() => setDialog({ kind: "add" })}>
                  Tạo sàn
                </Button>
              </div>
            </Card>
          )}
          {daySlots.map((s) => (
            <MatColumn key={s.slotId} s={s} date={dd} byId={byId} visible={visible} noMatch={noMatch} onClear={clearFilter} board={board} onDialog={(kind) => setDialog({ kind, slot: s } as Dialog)} />
          ))}
        </div>
      </div>

      {dialog?.kind === "add" && (
        <AddSlotModal
          board={board}
          initialDate={dd}
          onAdded={(d, name) => {
            setDay(d);
            toast(`Đã thêm ${name} vào ngày ${d}.`);
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "edit" && <EditSlotModal board={board} slot={dialog.slot} onClose={close} />}
      {dialog?.kind === "delete" && <DeleteSlotModal board={board} slot={dialog.slot} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "protected" && <ProtectedSlotModal slot={dialog.slot} byId={byId} onClose={close} />}
      {dialog?.kind === "rounds" && <AssignRoundsModal board={board} slot={dialog.slot} matches={matches} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "day" && <EditDayModal board={board} day={{ day, date: dd }} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "auto" && <AutoAssignModal board={board} day={day} days={b.days} matches={matches} onClose={close} />}
      {dialog?.kind === "publish" && (
        <PublishModal
          board={board}
          day={day}
          daysCount={b.days.length}
          matches={matches}
          onClose={close}
          onPublished={(r, scope) =>
            setPubResult({ title: `Đã chốt lịch ${scope === "all" ? "toàn giải" : `ngày ${day}`}`, text: `Đã chốt ${r.written} trận, đánh lại số ${r.renumbered} trận. Khán giả thấy lịch mới.` })
          }
        />
      )}
    </>
  );
}

function MatColumn({ s, date, byId, visible, noMatch, onClear, board, onDialog }: {
  s: BoardSlot;
  date: string;
  byId: Map<string, MatchDTO>;
  visible: (m: MatchDTO) => boolean;
  noMatch: string;
  onClear: () => void;
  board: ScheduleBoard;
  onDialog: (kind: "edit" | "delete" | "protected" | "rounds") => void;
}) {
  // `i` is the place in the queue (what the move buttons and planned times use), so ids without match data keep their slot.
  const items = s.queue.map((id, i) => ({ m: byId.get(id), i })).filter((x): x is { m: MatchDTO; i: number } => !!x.m);
  const shown = items.filter(({ m }) => visible(m));
  const cur = items.find(({ m }) => m.status === "FIGHTING")?.m;
  // Sàn đã bắt đầu giữ đúng vị trí đã chốt (có thể có chỗ trống), nên giờ lấy theo BE thay vì theo thứ tự trong mảng.
  const started = items.some(({ m }) => m.slotId === s.slotId && isLocked(m));
  const end = slotEnd(s, queueDepth(s, byId));
  const num = (k: "matchMin" | "restMin" | "delayMinutes", min: number) => (e: React.ChangeEvent<HTMLInputElement>) =>
    board.ops.setSlot(s.slotId, { [k]: k === "delayMinutes" ? +e.target.value || 0 : Math.max(min, +e.target.value || min) });

  return (
    <Card>
      <div className="mat-h">
        <div className="row sb">
          <span className="nm">{s.name}</span>
          <div className="sc-mat-acts">
            <IconButton icon="check2" label="Chọn vòng vào sàn" className="sc-mat-btn" onClick={() => onDialog("rounds")} />
            <IconButton icon="edit" label="Đổi tên/giờ" className="sc-mat-btn" onClick={() => onDialog("edit")} />
            <IconButton icon="trash" label="Xóa sàn" tone="red" onClick={() => onDialog(items.some(({ m }) => isLocked(m)) ? "protected" : "delete")} />
          </div>
        </div>
        <div className="meta">
          <span>
            ID <b>{s.slotId}</b>
          </span>
          <span>
            <b>{formatDate(date)}</b>
          </span>
          <span>
            <b>{items.length}</b> trận · {items.filter(({ m }) => isLocked(m)).length} đã/đang đấu
          </span>
        </div>
        <div className="meta">
          <span>
            Dự kiến{" "}
            <b>
              {hhmm(slotStart(s)).slice(0, 5)} → {hhmm(end)}
            </b>
          </span>
          {cur && <Badge tone="live">Trận #{cur.bout} đang đấu</Badge>}
        </div>
      </div>
      <div className="sc-pace">
        <label>
          Phút/trận
          <input className="inp" type="number" min={1} value={s.matchMin} onChange={num("matchMin", 1)} />
        </label>
        <label>
          Nghỉ
          <input className="inp" type="number" min={0} value={s.restMin} onChange={num("restMin", 0)} />
        </label>
        <label>
          Delay
          <input className="inp" type="number" value={s.delayMinutes} onChange={num("delayMinutes", 0)} />
        </label>
        <LinkButton onClick={() => board.ops.setSlot(s.slotId, { matchMin: 6, restMin: 2, delayMinutes: 0 })}>Mặc định</LinkButton>
      </div>
      {end >= 1440 && (
        <Alert tone="err" icon={null}>
          Lịch sàn vượt quá 24 giờ.
        </Alert>
      )}
      {items.length === 0 && <div className="sc-empty">Sàn trống — dùng “Chọn vòng” hoặc xếp từ danh sách bên trái.</div>}
      {items.length > 0 && shown.length === 0 && (
        <div className="sc-empty">
          {noMatch} <LinkButton onClick={onClear}>Xóa lọc</LinkButton>
        </div>
      )}
      <div className="sc-queue">
        {shown.map(({ m, i }) => (
          <QueueItem
            key={m.id}
            m={m}
            time={started && m.time ? m.time : timeAt(s, i)}
            actions={
              isLocked(m) ? (
                <span className={`badge ${m.status === "FIGHTING" ? "b-live live" : ""}`} title="Trận đã/đang đấu — không thể xếp lại">
                  <Icon name="lockSm" />
                  {MATCH_STATUS[m.status].label}
                </span>
              ) : (
                <div className="qi-acts">
                  <IconButton icon="up" label="Lên" size={26} onClick={() => board.ops.move(s.slotId, i, -1)} />
                  <IconButton icon="down" label="Xuống" size={26} onClick={() => board.ops.move(s.slotId, i, 1)} />
                  <IconButton icon="x" label="Đưa về danh sách chưa xếp" size={26} onClick={() => board.ops.toPool(s.slotId, m.id)} />
                </div>
              )
            }
          />
        ))}
      </div>
    </Card>
  );
}
