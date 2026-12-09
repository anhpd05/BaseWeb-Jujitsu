"use client";

import { useState } from "react";
import { Alert, Badge, Button, Field, FormGrid, Help, Icon, Input, KeyValue, Label, LinkButton, Modal, Segmented, Select } from "@/components/ui";
import { MATCH_STATUS, type MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { Board, BoardSlot } from "@/api/competition/schedule";
import type { ScheduleBoard } from "../hooks";
import { isLocked, weekday } from "../model";
import { RoundPill } from "./SortableMatchRow";

const cancelBtn = (onClose: () => void) => (
  <Button variant="ghost" onClick={onClose}>
    Hủy
  </Button>
);

export function AddSlotModal({ board, initialDate, onAdded, onClose }: { board: ScheduleBoard; initialDate: string; onAdded: (day: number, name: string) => void; onClose: () => void }) {
  const [date, setDate] = useState(initialDate);
  const [start, setStart] = useState("08:00");
  const ok = !!date && !!start;
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Lịch thi đấu"
      title="Tạo sàn"
      note=""
      actions={
        <>
          {cancelBtn(onClose)}
          <Button
            variant="primary"
            disabled={!ok}
            onClick={() => {
              const day = board.ops.addSlot(date, start);
              const n = (board.board?.slots.filter((s) => s.day === day).length ?? 0) + 1;
              onAdded(day, `Sàn ${n}`);
              onClose();
            }}
          >
            Tạo sàn
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Ngày dương lịch" required>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Giờ bắt đầu" required>
          <Input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        </Field>
      </FormGrid>
      <Alert tone={ok ? "info" : "warn"} icon="calendar">
        {ok ? `Sàn mới bắt đầu ${start} ngày ${weekday(date)} ${formatDate(date)}.` : "Chọn đủ ngày dương lịch và giờ bắt đầu."}
      </Alert>
    </Modal>
  );
}

/** Name, start time and pace of a mat. A mat that has started only takes a new name. */
export function EditSlotModal({ board, slot, started, onClose }: { board: ScheduleBoard; slot: BoardSlot; started: boolean; onClose: () => void }) {
  const [v, setV] = useState({ name: slot.name, startTime: slot.startTime, matchMin: String(slot.matchMin), restMin: String(slot.restMin), delayMinutes: String(slot.delayMinutes) });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Ngày ${slot.day}`}
      title={started ? `Đổi tên ${slot.name}` : `Sửa ${slot.name}`}
      note="Lưu vào bản nháp bảng xếp sàn."
      actions={
        <>
          {cancelBtn(onClose)}
          <Button
            variant="dark"
            onClick={() => {
              const name = v.name.trim() || slot.name;
              board.ops.setSlot(
                slot.slotId,
                started
                  ? { name }
                  : {
                      name,
                      startTime: v.startTime || slot.startTime,
                      matchMin: Math.max(1, Math.trunc(+v.matchMin) || slot.matchMin),
                      restMin: Math.max(0, Math.trunc(+v.restMin) || 0),
                      delayMinutes: Math.trunc(+v.delayMinutes) || 0,
                    },
              );
              onClose();
            }}
          >
            Lưu sàn
          </Button>
        </>
      }
    >
      {started && <Help>Sàn đã có trận đang/đã đấu nên chỉ đổi được tên; giờ và thông số giữ nguyên để giờ các trận đã chốt không lệch.</Help>}
      <FormGrid>
        <Field label="Tên sàn">
          <Input value={v.name} onChange={set("name")} />
        </Field>
        <Field label="Giờ bắt đầu">
          <Input type="time" value={v.startTime} disabled={started} onChange={set("startTime")} />
        </Field>
        <Field label="Phút mỗi trận">
          <Input type="number" min={1} value={v.matchMin} disabled={started} onChange={set("matchMin")} />
        </Field>
        <Field label="Phút nghỉ giữa hai trận">
          <Input type="number" min={0} value={v.restMin} disabled={started} onChange={set("restMin")} />
        </Field>
        <Field label="Delay (phút, cộng vào giờ mọi trận)">
          <Input type="number" value={v.delayMinutes} disabled={started} onChange={set("delayMinutes")} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

export function EditDayModal({ board, day, onDone, onClose }: { board: ScheduleBoard; day: { day: number; date: string }; onDone: (msg: string) => void; onClose: () => void }) {
  const [date, setDate] = useState(day.date);
  const mats = board.board?.slots.filter((s) => s.day === day.day).length ?? 0;
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Ngày ${day.day} (ngày logic)`}
      title="Sửa ngày dương lịch"
      note=""
      actions={
        <>
          {cancelBtn(onClose)}
          <Button
            variant="dark"
            disabled={!mats || !date}
            onClick={() => {
              board.ops.editDay(day.day, date);
              onDone(`Đã đổi ngày ${day.day} sang ${formatDate(date)}. Giờ:phút của ${mats} sàn giữ nguyên.`);
              onClose();
            }}
          >
            Đổi ngày
          </Button>
        </>
      }
    >
      <KeyValue
        items={[
          ["Ngày hiện tại", formatDate(day.date)],
          ["Sàn ảnh hưởng", `${mats} sàn`],
        ]}
      />
      <Field label="Ngày mới">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      {mats ? (
        <Help>Giữ nguyên giờ:phút của từng sàn, chỉ đổi ngày.</Help>
      ) : (
        <Alert tone="warn" icon={null}>
          Ngày này chưa có sàn nào có giờ — chưa áp dụng được.
        </Alert>
      )}
    </Modal>
  );
}

export function DeleteSlotModal({ board, slot, onDone, onClose }: { board: ScheduleBoard; slot: BoardSlot; onDone: (msg: string) => void; onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Xóa sàn"
      title={slot.name}
      note=""
      actions={
        <>
          {cancelBtn(onClose)}
          <Button
            variant="danger"
            fill
            icon="trash"
            onClick={() => {
              board.ops.deleteSlot(slot.slotId);
              onDone(`Đã xóa ${slot.name}. ${slot.queue.length} trận trở về danh sách chưa xếp.`);
              onClose();
            }}
          >
            Xóa sàn
          </Button>
        </>
      }
    >
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
        Sàn có <b>{slot.queue.length} trận</b>. Các trận này trở về danh sách chưa xếp và mất giờ dự kiến.
      </p>
    </Modal>
  );
}

/** Shown instead of deleting a mat that already has played/playing matches. */
export function ProtectedSlotModal({ slot, byId, onClose }: { slot: BoardSlot; byId: Map<string, MatchDTO>; onClose: () => void }) {
  const locked = slot.queue.map((id) => byId.get(id)!).filter((m) => m && isLocked(m));
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Không thể thay đổi"
      title={`${slot.name} có trận đã/đang đấu`}
      note=""
      actions={
        <Button variant="dark" onClick={onClose}>
          Đã hiểu
        </Button>
      }
    >
      <Alert tone="warn" icon="lockSm">
        {locked.length} trận dưới đây đã hoặc đang thi đấu nên không thể xếp lại hay xóa cùng sàn. Bỏ các trận này khỏi thay đổi, hoặc chỉ gỡ các trận chưa diễn ra.
      </Alert>
      <div className="card">
        {locked.map((m) => (
          <div key={m.id} className="lrow">
            <b style={{ width: 56 }}>#{m.bout}</b>
            <span className="grow">
              {m.categoryName} · {m.roundLabel}
            </span>
            <Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>
          </div>
        ))}
      </div>
    </Modal>
  );
}

/** Category-round groups of the event's matches (key "catId|round"). */
export function roundGroups(matches: MatchDTO[]) {
  const map = new Map<string, { key: string; first: MatchDTO; matchIds: string[] }>();
  matches.forEach((m) => {
    const key = `${m.categoryId}|${m.roundNumber}`;
    const g = map.get(key) ?? { key, first: m, matchIds: [] };
    g.matchIds.push(m.id);
    map.set(key, g);
  });
  return [...map.values()];
}

/** One category round offered by the round picker, counted against the board. */
type RoundOption = {
  key: string;
  first: MatchDTO;
  matchIds: string[];
  /** Matches that can still move (not played). */
  total: number;
  /** Of those, on this mat / on other mats. */
  here: number;
  elsewhere: number;
  /** Names of the other mats holding them. */
  others: string;
  athletes: number;
  draft: boolean;
  /** Every movable match is already on another mat: locked (move them by drag and drop). */
  full: boolean;
};

/** Sorts KO options into stages in playing order (earliest round first, final last). */
function koStages(opts: RoundOption[]) {
  const map = new Map<number, RoundOption[]>();
  opts.forEach((o) => {
    const d = o.first.bracketRounds - o.first.roundNumber;
    map.set(d, [...(map.get(d) ?? []), o]);
  });
  return [...map].sort(([x], [y]) => y - x).map(([, list]) => list);
}

/** Round-robin options grouped by category, rounds in order. */
function rrCategories(opts: RoundOption[]) {
  const map = new Map<string, RoundOption[]>();
  opts.forEach((o) => map.set(o.first.categoryId, [...(map.get(o.first.categoryId) ?? []), o]));
  return [...map.values()];
}

function RoundOptionItem({ o, compact, checked, onToggle }: { o: RoundOption; compact?: boolean; checked: boolean; onToggle: () => void }) {
  return (
    <label className={cn("rp-opt", compact && "compact", checked && "on", o.full && "full", o.draft && "pending-draw")}>
      {o.full ? <Icon name="check" /> : <input type="checkbox" checked={checked} disabled={o.draft} onChange={onToggle} />}
      <span className="rp-tx">
        <b>{compact ? o.first.roundLabel : o.first.categoryName}</b>
        <small>
          {o.total} trận{o.athletes > 0 && ` · ${o.athletes} VĐV`}
        </small>
      </span>
      {o.draft && <Badge tone="pending">Nháp</Badge>}
      {o.full ? <Badge tone="ok">Đã xếp · {o.others}</Badge> : o.elsewhere > 0 && <Badge tone="outline">Đã xếp {o.elsewhere}/{o.total}</Badge>}
    </label>
  );
}

/** Which category rounds a mat holds, picked by stage like a draw sheet: round robin per category, then KO stage by stage. */
export function AssignRoundsModal({ board, slot, matches, onDone, onClose }: { board: ScheduleBoard; slot: BoardSlot; matches: MatchDTO[]; onDone: (msg: string) => void; onClose: () => void }) {
  const b = board.board!;
  const byId = new Map(matches.map((m) => [m.id, m]));
  const where = new Map<string, BoardSlot>();
  b.slots.forEach((s) => s.queue.forEach((id) => where.set(id, s)));
  const opts: RoundOption[] = roundGroups(matches.filter((m) => m.categoryBracket !== "none" && !m.bye))
    .map((g) => {
      const movable = g.matchIds.filter((id) => !isLocked(byId.get(id)!));
      const away = movable.map((id) => where.get(id)).filter((s): s is BoardSlot => !!s && s.slotId !== slot.slotId);
      const draft = g.first.categoryBracket === "draft";
      return {
        key: g.key,
        first: g.first,
        matchIds: g.matchIds,
        total: movable.length,
        here: movable.filter((id) => where.get(id)?.slotId === slot.slotId).length,
        elsewhere: away.length,
        others: [...new Set(away.map((s) => (s.day === slot.day ? s.name : `${s.name} (N${s.day})`)))].join(", "),
        athletes: new Set(g.matchIds.flatMap((id) => [byId.get(id)?.redEntryId, byId.get(id)?.blueEntryId]).filter(Boolean)).size,
        draft,
        full: !draft && movable.length > 0 && away.length === movable.length,
      };
    })
    .filter((o) => o.total > 0)
    .sort((x, y) => x.first.categoryOrder - y.first.categoryOrder || x.first.roundNumber - y.first.roundNumber);
  const [picked, setPicked] = useState(() => new Set(opts.filter((o) => o.here > 0).map((o) => o.key)));
  const open = (o: RoundOption) => !o.draft && !o.full;
  const toggle = (k: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  /** "Chọn tất cả" / "Bỏ chọn tất cả" for the options of one block. */
  const allBtn = (list: RoundOption[], what: string) => {
    const avail = list.filter(open);
    if (!avail.length) return null;
    const all = avail.every((o) => picked.has(o.key));
    return (
      <LinkButton
        onClick={() =>
          setPicked((s) => {
            const n = new Set(s);
            avail.forEach((o) => (all ? n.delete(o.key) : n.add(o.key)));
            return n;
          })
        }
      >
        {all ? "Bỏ chọn tất cả" : `Chọn ${what}`}
      </LinkButton>
    );
  };
  const rr = rrCategories(opts.filter((o) => o.first.roundRobin));
  const ko = koStages(opts.filter((o) => !o.first.roundRobin));

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow={`Ngày ${slot.day}`}
      title={`Sửa nội dung ${slot.name}`}
      note={`Đã chọn ${picked.size} vòng`}
      actions={
        <>
          {cancelBtn(onClose)}
          <Button
            variant="primary"
            icon="check"
            onClick={() => {
              board.ops.assignRounds(slot.slotId, opts, picked);
              onDone(`Đã cập nhật nội dung ${slot.name}.`);
              onClose();
            }}
          >
            Cập nhật nội dung
          </Button>
        </>
      }
    >
      <Help>Tick vòng muốn có trên sàn, bỏ tick để gỡ. Vòng đã xếp hết ở sàn khác bị khóa: muốn chuyển thì kéo thả trận. Trận đã đấu giữ nguyên chỗ.</Help>
      {opts.length === 0 && <Alert tone="info">Chưa có vòng nào để xếp: công khai sơ đồ thi đấu trước.</Alert>}
      {rr.length > 0 && (
        <section className="rp-sec">
          <div className="rp-h">
            <span className="rp-t">Vòng tròn</span>
          </div>
          {rr.map((list) => (
            <div key={list[0].first.categoryId} className="rp-rr">
              <div className="rp-rr-h">
                <b>{list[0].first.categoryName}</b>
                <span className="sb-n">
                  {list.length} vòng · {list.reduce((n, o) => n + o.total, 0)} trận
                </span>
                {allBtn(list, "hết vòng")}
              </div>
              <div className="rp-chips">
                {list.map((o) => (
                  <RoundOptionItem key={o.key} o={o} compact checked={picked.has(o.key)} onToggle={() => toggle(o.key)} />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}
      {ko.map((list) => (
        <section key={list[0].key} className="rp-sec">
          <div className="rp-h">
            <RoundPill m={list[0].first} />
            <span className="sb-n">{list.length} nội dung</span>
            {allBtn(list, "tất cả")}
          </div>
          <div className="rp-grid">
            {list.map((o) => (
              <RoundOptionItem key={o.key} o={o} checked={picked.has(o.key)} onToggle={() => toggle(o.key)} />
            ))}
          </div>
        </section>
      ))}
    </Modal>
  );
}

export function AutoAssignModal({ board, day, days, matches, onClose }: { board: ScheduleBoard; day: number; days: Board["days"]; matches: MatchDTO[]; onClose: () => void }) {
  const placedIds = new Set(board.board!.slots.flatMap((s) => s.queue));
  const groups = roundGroups(matches.filter((m) => m.categoryPublished && !placedIds.has(m.id)));
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [f, setF] = useState({ day: String(day), mats: "2", mode: "common" as "common" | "per", start: "08:00", min: "6", rest: "2", cap: "", per: {} as Record<number, string> });
  const [result, setResult] = useState<{ placed: number; warns: string[] } | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const mats = Math.max(1, Math.min(8, +f.mats || 1));

  const run = () =>
    setResult(
      board.ops.autoAssign({
        day: +f.day,
        mats,
        startTimes: Array.from({ length: mats }, (_, i) => (f.mode === "common" ? f.start : f.per[i] || f.start)),
        matchMin: +f.min || 6,
        restMin: +f.rest || 2,
        cap: f.cap ? +f.cap : null,
        matchIds: groups.filter((g) => picked.has(g.key)).flatMap((g) => g.matchIds),
      }),
    );

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow="Lịch thi đấu"
      title="Tự động xếp sàn"
      note="Kết quả là bản nháp kèm cảnh báo, không tự chặn."
      actions={
        result ? (
          <Button variant="dark" onClick={onClose}>
            Xem bảng
          </Button>
        ) : (
          <>
            {cancelBtn(onClose)}
            <Button variant="primary" icon="wand" disabled={!picked.size} onClick={run}>
              Xếp tự động
            </Button>
          </>
        )
      }
    >
      {!result && (
        <div className="split even">
          <div className="stack">
            <Label>Vòng chưa xếp</Label>
            {groups.length === 0 && (
              <div className="empty" style={{ padding: 16 }}>
                Không còn trận công khai nào chưa xếp.
              </div>
            )}
            <div className="card" style={{ maxHeight: 340, overflowY: "auto" }}>
              {groups.map((g) => (
                <label key={g.key} className="lrow check" style={{ cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={picked.has(g.key)}
                    onChange={() =>
                      setPicked((s) => {
                        const n = new Set(s);
                        if (n.has(g.key)) n.delete(g.key);
                        else n.add(g.key);
                        return n;
                      })
                    }
                  />
                  <span className="grow">
                    {g.first.categoryName} · {g.first.roundLabel}
                  </span>
                  <span className="tag">{g.matchIds.length} trận</span>
                </label>
              ))}
            </div>
          </div>
          <FormGrid>
            <Field label="Ngày" as="div">
              <Select value={f.day} onChange={(e) => set("day", e.target.value)} options={days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` }))} />
            </Field>
            <Field label="Số sàn">
              <Input type="number" min={1} max={8} value={f.mats} onChange={(e) => set("mats", e.target.value)} />
            </Field>
            <Field label="Giờ bắt đầu" full as="div">
              <Segmented
                value={f.mode}
                onChange={(m) => set("mode", m)}
                options={[
                  { value: "common", label: "Một giờ chung" },
                  { value: "per", label: "Giờ riêng từng sàn" },
                ]}
              />
            </Field>
            {f.mode === "common" ? (
              <Field label="Giờ chung">
                <Input type="time" value={f.start} onChange={(e) => set("start", e.target.value)} />
              </Field>
            ) : (
              Array.from({ length: mats }, (_, i) => (
                <Field key={i} label={`Sàn ${i + 1}`}>
                  <Input type="time" value={f.per[i] ?? f.start} onChange={(e) => set("per", { ...f.per, [i]: e.target.value })} />
                </Field>
              ))
            )}
            <Field label="Phút / trận">
              <Input type="number" value={f.min} onChange={(e) => set("min", e.target.value)} />
            </Field>
            <Field label="Phút nghỉ">
              <Input type="number" value={f.rest} onChange={(e) => set("rest", e.target.value)} />
            </Field>
            <Field label="Trần trận/sàn" hint="tùy chọn">
              <Input type="number" value={f.cap} onChange={(e) => set("cap", e.target.value)} />
            </Field>
          </FormGrid>
        </div>
      )}
      {result && (
        <>
          <Alert tone="ok">
            <b>Đã xếp {result.placed} trận vào bản nháp.</b> Kiểm tra bảng rồi bấm Lưu bảng và Chốt lịch.
          </Alert>
          {result.warns.map((w) => (
            <Alert key={w} tone="warn">
              {w}
            </Alert>
          ))}
        </>
      )}
    </Modal>
  );
}

export function PublishModal({ board, day, daysCount, matches, onPublished, onClose }: {
  board: ScheduleBoard;
  day: number;
  daysCount: number;
  matches: MatchDTO[];
  onPublished: (r: { written: number; renumbered: number }, scope: "day" | "all") => void;
  onClose: () => void;
}) {
  const [scope, setScope] = useState<"day" | "all">("day");
  const b = board.board!;
  const byId = new Map(matches.map((m) => [m.id, m]));
  const mats = b.slots.filter((s) => scope === "all" || s.day === day);
  const scheduled = mats.reduce((n, s) => n + s.queue.length, 0);
  const locked = mats.reduce((n, s) => n + s.queue.filter((id) => byId.get(id) && isLocked(byId.get(id)!)).length, 0);
  const placed = new Set(b.slots.flatMap((s) => s.queue));
  const unplaced = matches.filter((m) => m.categoryPublished && !placed.has(m.id)).length;

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Lịch thi đấu"
      title="Chốt lịch"
      note=""
      actions={
        <>
          {cancelBtn(onClose)}
          <Button
            variant="primary"
            icon="check"
            loading={board.publishing}
            loadingText="Đang chốt…"
            onClick={() =>
              board.publish(scope, day, (r) => {
                onPublished(r, scope);
                onClose();
              })
            }
          >
            Chốt lịch
          </Button>
        </>
      }
    >
      <Field label="Phạm vi" as="div">
        <Segmented
          value={scope}
          onChange={setScope}
          options={[
            { value: "day", label: `Ngày ${day} đang xem` },
            { value: "all", label: `Toàn giải (${daysCount} ngày)` },
          ]}
        />
      </Field>
      <KeyValue
        items={[
          ["Trận có giờ", `${scheduled} trận được công bố, số trận đánh lại theo thứ tự`],
          ["Đã/đang đấu", `${locked} trận giữ nguyên`],
          ["Chưa xếp", `${unplaced} trận không có giờ công khai`],
        ]}
      />
      {board.dirty > 0 && <Alert tone="warn">Còn {board.dirty} thay đổi chưa lưu — chốt lịch sẽ dùng trạng thái hiện tại của bảng.</Alert>}
      <Help>Ghế trọng tài/roster sàn có thể cần kiểm tra lại sau khi chốt.</Help>
    </Modal>
  );
}
