"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, Icon, IconButton, LinkButton, PageHeader, Scope, SearchInput, Select, useToast, FilterBar, FilterItem } from "@/components/ui";
import { useCurrentEvent } from "@/features/competition/events";
import { MATCH_STATUS, useMatches, type MatchDTO } from "@/features/competition/matches";
import { useClubs } from "@/features/competition/clubs";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import type { BoardSlot } from "@/api/competition/schedule";
import { useSchedule, useScheduleBoard } from "../hooks";
import { hhmm, isLocked, slotEnd, slotStart, timeAt, dayWarnings, weekday } from "../model";
import { AddSlotModal, AssignRoundsModal, AutoAssignModal, DeleteSlotModal, EditDayModal, EditSlotModal, ProtectedSlotModal, PublishModal } from "./ScheduleModals";
import { ScheduleTimeline } from "./ScheduleTimeline";

type Dialog =
  | { kind: "add" | "auto" | "day" | "publish" }
  | { kind: "edit" | "delete" | "protected" | "rounds"; slot: BoardSlot };

/** OPS-05 · Lịch thi đấu: mat board (draft) → save → publish. */
export function ScheduleView() {
  const router = useRouter();
  const toast = useToast();
  const { event, eventId } = useCurrentEvent();
  const { data: matches = [] } = useMatches(eventId);
  const { data: server } = useSchedule(eventId);
  const { data: clubs = [] } = useClubs();
  const board = useScheduleBoard(eventId, matches);
  const [day, setDay] = useState(1);
  const [f, setF] = useState({ q: "", cat: "all", unit: "all" });
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [pubResult, setPubResult] = useState<{ ok: boolean; title: string; text: string } | null>(null);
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
  const ready = (m: MatchDTO) => m.red.known && m.blue.known && m.categoryPublished;
  const names = new Map<number, string>();
  matches.forEach((m) => {
    if (m.redAthleteId) names.set(m.redAthleteId, m.red.name);
    if (m.blueAthleteId) names.set(m.blueAthleteId, m.blue.name);
  });
  const warns = dayWarnings(day, daySlots, byId, (id) => names.get(id) ?? "");
  const noChanges = board.dirty === 0;

  return (
    <>
      <PageHeader
        tag="LỊCH"
        eyebrow={
          <>
            Sắp xếp & Thi đấu ·{" "}
            <Scope>
              Ngày <span>{day}</span> · <span>{weekday(dd)}</span> <span>{formatDate(dd)}</span>
            </Scope>
          </>
        }
        title="Lịch thi đấu"
        subtitle={
          <div className="row" style={{ gap: "8px 16px" }}>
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
      <ScheduleTimeline day={day} slots={daySlots} byId={byId} />
      <div className="row sb" style={{ background: "var(--paper)", border: "1px solid var(--line)", borderRadius: 4, padding: "12px 16px" }}>
        <div className="tabs" style={{ border: 0 }}>
          {b.days.map((d) => (
            <button key={d.day} type="button" className={cn("tab", d.day === day && "on")} onClick={() => setDay(d.day)}>
              Ngày {d.day} · {weekday(d.date)} {formatDate(d.date)}
              <span className="n">{b.slots.filter((s) => s.day === d.day).reduce((n, s) => n + s.queue.length, 0)} trận</span>
            </button>
          ))}
        </div>
        <div className="row">
          <Button variant="ghost" disabled={noChanges} onClick={board.cancel}>
            Hủy thay đổi
          </Button>
          <Button variant="dark" disabled={noChanges} loading={board.saving} onClick={board.save}>
            Lưu bảng (nháp)
          </Button>
          <Button variant="primary" icon="check" onClick={() => setDialog({ kind: "publish" })}>
            Chốt lịch
          </Button>
        </div>
      </div>
      <div className="fhelp">
        Lưu bảng chỉ lưu thứ tự xếp sàn; lịch khán giả đổi khi bấm <b>Chốt lịch</b>. Trận đã đấu/đang đấu khóa, chỉ xem.
      </div>
      {pubResult && (
        <Alert tone={pubResult.ok ? "ok" : "err"} icon="info" action={<LinkButton onClick={() => setPubResult(null)}>Đóng</LinkButton>}>
          <b>{pubResult.title}</b>
          <div>{pubResult.text}</div>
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
          <SearchInput value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Tên VĐV" />
        </FilterItem>
        <FilterItem label="Nội dung" width="lg">
          <Select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} options={[{ value: "all", label: "Mọi nội dung" }, ...bracketCats.map((m) => ({ value: m.categoryId, label: m.categoryName }))]} />
        </FilterItem>
        <FilterItem label="Đơn vị" width="lg">
          <Select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} options={[{ value: "all", label: "Mọi đơn vị" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
        </FilterItem>
      </FilterBar>
      <div className="board">
        <Card className="pool">
          <CardHeader
            level="h3"
            title="Chưa xếp sàn"
            actions={
              <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 700 }}>
                {pool.filter(ready).length} sẵn sàng · {pool.length - pool.filter(ready).length} chờ
              </span>
            }
          />
          {pool.filter(visible).length === 0 && (
            <div className="empty" style={{ padding: 20 }}>
              Mọi trận đã được xếp sàn.
            </div>
          )}
          <div style={{ maxHeight: "70vh", overflowY: "auto" }}>
            {pool
              .filter(visible)
              .sort((x, y) => x.categoryOrder - y.categoryOrder || x.roundNumber - y.roundNumber)
              .map((m) => {
                const ok = ready(m);
                const draft = m.categoryBracket === "draft";
                return (
                  <div key={m.id} className={cn("it", !ok && "wait")}>
                    <div className="row sb" style={{ gap: 6 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--muted)" }}>
                        {m.roundLabel} · {m.categoryAgeGroup}
                      </span>
                      {draft ? <Badge tone="pending">Nháp</Badge> : ok ? <Badge tone="ok">Sẵn sàng</Badge> : <Badge>Chờ vòng trước</Badge>}
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{m.categoryName}</div>
                    <div style={{ fontSize: 12, lineHeight: 1.5 }}>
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
                        style={{ height: 32, fontSize: 12 }}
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
            <MatColumn key={s.slotId} s={s} date={dd} byId={byId} visible={visible} board={board} onDialog={(kind) => setDialog({ kind, slot: s } as Dialog)} />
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
            setPubResult(
              r.ok
                ? { ok: true, title: `Đã chốt lịch ${scope === "all" ? "toàn giải" : `ngày ${day}`}`, text: `publishedCount ${r.written} · writtenCount ${r.written} · đánh lại số ${r.renumbered} trận. Khán giả thấy lịch mới.` }
                : {
                    ok: false,
                    title: "Chốt lịch chưa hoàn tất",
                    text: `Đã ghi ${r.written} trận vào CSDL nhưng snapshot công khai lỗi đồng bộ (mongoSyncOk = false). Khán giả CHƯA thấy lịch mới — bấm Chốt lịch lần nữa.`,
                  },
            )
          }
        />
      )}
    </>
  );
}

const matBtn = { color: "var(--paper)", borderColor: "rgba(255,255,255,.2)" };

function MatColumn({ s, date, byId, visible, board, onDialog }: {
  s: BoardSlot;
  date: string;
  byId: Map<string, MatchDTO>;
  visible: (m: MatchDTO) => boolean;
  board: ReturnType<typeof useScheduleBoard>;
  onDialog: (kind: "edit" | "delete" | "protected" | "rounds") => void;
}) {
  const items = s.queue.map((id) => byId.get(id)).filter((m): m is MatchDTO => !!m);
  const cur = items.find((m) => m.status === "FIGHTING");
  const end = slotEnd(s);
  const num = (k: "matchMin" | "restMin" | "delayMinutes", min: number) => (e: React.ChangeEvent<HTMLInputElement>) =>
    board.ops.setSlot(s.slotId, { [k]: k === "delayMinutes" ? +e.target.value || 0 : Math.max(min, +e.target.value || min) });

  return (
    <Card>
      <div className="mat-h">
        <div className="row sb">
          <span className="nm">{s.name}</span>
          <div className="row" style={{ gap: 6 }}>
            <IconButton icon="check2" label="Chọn vòng vào sàn" style={matBtn} onClick={() => onDialog("rounds")} />
            <IconButton icon="edit" label="Đổi tên/giờ" style={matBtn} onClick={() => onDialog("edit")} />
            <IconButton icon="trash" label="Xóa sàn" tone="red" style={{ borderColor: "rgba(255,255,255,.2)" }} onClick={() => onDialog(items.some(isLocked) ? "protected" : "delete")} />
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
            <b>{items.length}</b> trận · {items.filter(isLocked).length} đã/đang đấu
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
      <div className="row" style={{ padding: "10px 12px", gap: 8, borderBottom: "1px solid var(--line2)", background: "var(--white)", fontSize: 11.5 }}>
        <label className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
          Phút/trận
          <input className="inp" style={{ width: 56, height: 30, padding: "0 6px" }} type="number" min={1} value={s.matchMin} onChange={num("matchMin", 1)} />
        </label>
        <label className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
          Nghỉ
          <input className="inp" style={{ width: 52, height: 30, padding: "0 6px" }} type="number" min={0} value={s.restMin} onChange={num("restMin", 0)} />
        </label>
        <label className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
          Delay
          <input className="inp" style={{ width: 56, height: 30, padding: "0 6px" }} type="number" value={s.delayMinutes} onChange={num("delayMinutes", 0)} />
        </label>
        <LinkButton style={{ fontSize: 11.5 }} onClick={() => board.ops.setSlot(s.slotId, { matchMin: 6, restMin: 2, delayMinutes: 0 })}>
          Mặc định
        </LinkButton>
      </div>
      {end >= 1440 && (
        <Alert tone="err" icon={null}>
          Lịch sàn vượt quá 24 giờ.
        </Alert>
      )}
      {items.length === 0 && (
        <div className="empty" style={{ padding: 20 }}>
          Sàn trống — dùng “Chọn vòng” hoặc xếp từ danh sách bên trái.
        </div>
      )}
      <div style={{ maxHeight: 520, overflowY: "auto" }}>
        {items.map((m, i) =>
          visible(m) ? (
            <div key={m.id} className={cn("qi", m.status === "FIGHTING" && "live", m.status === "FINISHED" && "done")}>
              <div className="tm">
                {timeAt(s, i)}
                <small>{m.bout ? `#${m.bout}` : "chưa số"}</small>
              </div>
              <div className="pr">
                <div className="c">
                  {m.roundLabel} · {m.categoryName}
                </div>
                {(["red", "blue"] as const).map((k) => (
                  <div key={k} className={cn("p", m[k].state)}>
                    <i className={`dot ${k === "red" ? "r" : "b"}`} />
                    {m[k].name}{" "}
                    <span style={{ color: "var(--muted)", fontSize: 11 }}>
                      {m[k].year} {m[k].unitShort}
                    </span>
                  </div>
                ))}
                {m.status === "FINISHED" && <div style={{ fontSize: 11, color: "var(--green)", fontWeight: 700 }}>{m.winCorner === "RED" ? "Đỏ thắng" : "Xanh thắng"}</div>}
                {(!m.red.known || !m.blue.known) && <span className="wchip grey">Chưa đủ góc</span>}
              </div>
              <div className="stack" style={{ gap: 3, alignItems: "flex-end" }}>
                {isLocked(m) ? (
                  <span className={`badge ${m.status === "FIGHTING" ? "b-live live" : ""}`} title="Trận đã/đang đấu — không thể xếp lại">
                    <Icon name="lockSm" />
                    {MATCH_STATUS[m.status].label}
                  </span>
                ) : (
                  <div className="row" style={{ gap: 3, flexWrap: "nowrap" }}>
                    <IconButton icon="up" label="Lên" size={26} onClick={() => board.ops.move(s.slotId, i, -1)} />
                    <IconButton icon="down" label="Xuống" size={26} onClick={() => board.ops.move(s.slotId, i, 1)} />
                    <IconButton icon="x" label="Đưa về danh sách chưa xếp" size={26} onClick={() => board.ops.toPool(s.slotId, m.id)} />
                  </div>
                )}
              </div>
            </div>
          ) : null,
        )}
      </div>
    </Card>
  );
}
