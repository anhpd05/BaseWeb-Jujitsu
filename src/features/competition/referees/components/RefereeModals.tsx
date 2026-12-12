"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert, Badge, Button, Field, FormGrid, Icon, IconButton, Input, Modal, Select } from "@/components/ui";
import { useClubs } from "@/features/competition/clubs";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { refereeBirthYearError, refereeBirthYearRange } from "@/lib/validate";
import type { CatalogRefereeDTO, EventRefereeDTO } from "@/api/competition/referees";
import { useAcceptUnitDrift, useAddReferees, useCatalog, useCreateCatalogReferee, useEventReferees, useRefereeAssignments, useRemoveEventReferee, useSetCatalogUnit, useUpdateRefSnapshot } from "../hooks";

// Các cấp trọng tài cho ô chọn "Cấp" ở mọi form (tạo, sửa hồ sơ, sửa bản chụp giải) để dữ liệu không lệch chữ.
export const REFEREE_LEVELS = ["Quốc tế", "Quốc gia", "Cấp 1", "Cấp 2"];

const cancel = (onClose: () => void, label = "Hủy") => (
  <Button variant="ghost" onClick={onClose}>
    {label}
  </Button>
);

type Pick = { id: number; neutral: boolean; note: string };

/** Multi-select picker from the system catalog: list on the left, selected tray on the right. Keyboard: / ↑ ↓ Space Ctrl+Enter. */
export function RefereePickerModal({ eventId, onAdded, onClose }: { eventId: string; onAdded: (ids: string[]) => void; onClose: () => void }) {
  const { data: catalog = [] } = useCatalog(eventId);
  const { data: current = [] } = useEventReferees(eventId);
  const { data: clubs = [] } = useClubs();
  const add = useAddReferees();
  const [q, setQ] = useState("");
  const [unit, setUnit] = useState("all");
  const [sel, setSel] = useState<Pick[]>([]);
  const [focus, setFocus] = useState(0);
  const [result, setResult] = useState<{ ok: string[]; bad: string[] } | null>(null);
  const [assignFor, setAssignFor] = useState<CatalogRefereeDTO | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const query = q.toLowerCase();
  const list = catalog.filter((c) => (!query || `${c.name} ${c.level} ${c.unitName ?? ""}`.toLowerCase().includes(query)) && (unit === "all" || String(c.unitId) === unit));
  const fi = Math.min(focus, Math.max(0, list.length - 1));
  const toggle = (c: CatalogRefereeDTO) => {
    if (c.inEvent) return;
    setSel((s) => (s.some((x) => x.id === c.id) ? s.filter((x) => x.id !== c.id) : [...s, { id: c.id, neutral: false, note: "" }]));
  };
  const upd = (id: number, patch: Partial<Pick>) => setSel((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const byId = new Map(catalog.map((c) => [c.id, c]));

  const after = new Map<string, number>();
  current.forEach((r) => after.set(r.unitShort, (after.get(r.unitShort) ?? 0) + 1));
  sel.forEach((s) => {
    const k = s.neutral ? "Trung lập" : byId.get(s.id)!.unitShort!;
    after.set(k, (after.get(k) ?? 0) + 1);
  });

  const submit = () => {
    if (!sel.length) return;
    add.mutate(
      { eventId, picks: sel.map((s) => ({ refereeId: s.id, neutral: s.neutral, note: s.note })) },
      {
        onSuccess: (r) => {
          onAdded(r.added.map((x) => x.id));
          setResult({ ok: r.added.map((x) => x.name), bad: r.failed.map((x) => `${x.name} — ${x.error}`) });
          setSel((s) => s.filter((x) => r.failed.some((f) => f.refereeId === x.id)));
          if (!r.failed.length) onClose();
        },
      },
    );
  };

  const onKey = (e: React.KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (e.key === "/" && tag !== "INPUT") {
      e.preventDefault();
      searchRef.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setFocus(Math.max(0, Math.min(list.length - 1, fi + (e.key === "ArrowDown" ? 1 : -1))));
    } else if (e.key === " " && tag !== "INPUT") {
      e.preventDefault();
      if (list[fi]) toggle(list[fi]);
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    }
  };

  if (assignFor) return <AssignUnitModal referee={assignFor} onClose={() => setAssignFor(null)} />;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow="Trọng tài của giải · chọn nhiều"
      title="Thêm trọng tài từ danh mục hệ thống"
      note="Mỗi người được chụp bản snapshot (tên, cấp, đơn vị) tại thời điểm thêm."
      actions={
        <>
          {cancel(onClose)}
          <Button variant="primary" disabled={!sel.length} loading={add.isPending} onClick={submit}>
            Thêm {sel.length} người vào giải
          </Button>
        </>
      }
    >
      <div className="rp" tabIndex={0} onKeyDown={onKey}>
        <div className="rp-l stack" style={{ gap: 8 }}>
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <div className="search grow">
              <Icon name="search" />
              <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, cấp, đơn vị  ( / để tìm )" />
            </div>
            <div style={{ width: 200 }}>
              <Select value={unit} onChange={(e) => setUnit(e.target.value)} options={[{ value: "all", label: "Mọi đơn vị" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
            </div>
          </div>
          <div className="fhelp">{list.length} hồ sơ · ↑↓ di chuyển · Space chọn · Ctrl+Enter thêm</div>
          <div className="rp-list">
            {list.slice(0, 60).map((c, i) => {
              const isSel = sel.some((x) => x.id === c.id);
              const st = c.inEvent
                ? { l: "Đã trong giải", tone: "outline" as const }
                : isSel
                  ? { l: "Đã chọn", tone: "ink" as const }
                  : { l: "Có thể thêm", tone: "ok" as const };
              return (
                <div key={c.id} className={cn("rp-row", isSel && "on", c.inEvent && "dis", i === fi && "focus")} onClick={() => toggle(c)}>
                  <span className="ck" />
                  <div className="grow">
                    <b>{c.name}</b>
                    <div className="m">
                      {c.level} · {c.nationality} · {c.birthYear} · {c.unitName ?? "Chưa có đơn vị"}
                    </div>
                  </div>
                  <Badge tone={st.tone}>{st.l}</Badge>
                  {!c.unitId && (
                    <button
                      type="button"
                      className="link"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAssignFor(c);
                      }}
                    >
                      Gán đơn vị
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="rp-r stack" style={{ gap: 10 }}>
          <div className="row sb">
            <span className="lbl">Đã chọn · {sel.length}</span>
            {sel.length > 0 && (
              <button type="button" className="link" onClick={() => setSel([])}>
                Bỏ chọn tất cả
              </button>
            )}
          </div>
          {sel.length === 0 && <div className="fhelp">Chưa chọn ai. Hồ sơ “Chưa có đơn vị” vẫn thêm được; gán đơn vị gốc sau cũng được.</div>}
          {sel.map((s) => {
            const c = byId.get(s.id)!;
            return (
              <div key={s.id} className="tray">
                <div className="row sb">
                  <b>{c.name}</b>
                  <IconButton icon="x" label="Bỏ chọn" size={24} onClick={() => setSel(sel.filter((x) => x.id !== s.id))} />
                </div>
                <div className="row">
                  <span className="tag">{c.unitShort}</span>
                  <button type="button" className={cn("chip", s.neutral && "on")} onClick={() => upd(s.id, { neutral: !s.neutral })}>
                    {s.neutral ? "Trung lập" : "Theo đơn vị"}
                  </button>
                </div>
                <Input style={{ height: 32, fontSize: 12 }} value={s.note} onChange={(e) => upd(s.id, { note: e.target.value.slice(0, 255) })} placeholder="Ghi chú (≤255)" />
                <span className="fhelp" style={{ textAlign: "right" }}>
                  {s.note.length}/255
                </span>
              </div>
            );
          })}
          <div className="lbl" style={{ marginTop: 6 }}>
            Phân bố sau khi thêm · {current.length + sel.length} người
          </div>
          <div className="chips">
            {[...after].map(([k, n]) => (
              <span key={k} className="tag">
                {k} · {n}
              </span>
            ))}
          </div>
          {result && (
            <Alert tone="warn" icon={null}>
              {result.ok.map((t) => (
                <div key={t}>✓ {t}</div>
              ))}
              {result.bad.map((t) => (
                <div key={t} className="c-red">
                  ✕ {t}
                </div>
              ))}
            </Alert>
          )}
        </div>
      </div>
    </Modal>
  );
}

function AssignUnitModal({ referee: c, onClose }: { referee: CatalogRefereeDTO; onClose: () => void }) {
  const { data: clubs = [] } = useClubs();
  const [unit, setUnit] = useState("");
  const setU = useSetCatalogUnit();
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow="Hồ sơ chưa có đơn vị"
      title={c.name}
      actions={
        <>
          {cancel(onClose)}
          <Button variant="primary" disabled={!unit} loading={setU.isPending} onClick={() => setU.mutate({ refereeId: c.id, unitId: +unit, name: c.name }, { onSuccess: onClose })}>
            Gán đơn vị gốc
          </Button>
        </>
      }
    >
      <Field label="Đơn vị gốc" as="div">
        <Select value={unit} onChange={(e) => setUnit(e.target.value)} options={[{ value: "", label: "— Chọn đơn vị —" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
      </Field>
      <div className="fhelp">Bắt buộc có đơn vị gốc trước khi thêm vào giải.</div>
    </Modal>
  );
}

export function CreateCatalogRefereeModal({ onClose }: { onClose: () => void }) {
  const { data: clubs = [] } = useClubs();
  const create = useCreateCatalogReferee();
  const [f, setF] = useState({ name: "", unitId: "", level: "", nationality: "Việt Nam", birthYear: "" });
  const [tried, setTried] = useState(false);
  const errs = [!f.name.trim() && "Nhập họ tên.", !f.unitId && "Chọn đơn vị gốc.", refereeBirthYearError(f.birthYear)].filter(Boolean) as string[];
  const submit = () => {
    if (errs.length) return setTried(true);
    create.mutate({ name: f.name.trim(), unitId: +f.unitId, level: f.level, nationality: f.nationality, birthYear: f.birthYear ? +f.birthYear : null }, { onSuccess: onClose });
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Danh mục hệ thống"
      title="Tạo hồ sơ trọng tài"
      note="Tạo hồ sơ hệ thống — chưa thêm vào giải."
      actions={
        <>
          {cancel(onClose)}
          <Button variant="primary" loading={create.isPending} onClick={submit}>
            Tạo hồ sơ hệ thống
          </Button>
        </>
      }
    >
      {tried && errs.length > 0 && (
        <Alert tone="err" icon={null}>
          {errs.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}
      <FormGrid>
        <Field label="Họ tên *" full>
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Đơn vị gốc *" as="div">
          <Select value={f.unitId} onChange={(e) => setF({ ...f, unitId: e.target.value })} options={[{ value: "", label: "— Chọn đơn vị gốc —" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
        </Field>
        <Field label="Cấp" as="div">
          <Select
            value={f.level}
            onChange={(e) => setF({ ...f, level: e.target.value })}
            options={[{ value: "", label: "— Chưa có cấp —" }, ...REFEREE_LEVELS.map((l) => ({ value: l, label: l }))]}
          />
        </Field>
        <Field label="Quốc tịch">
          <Input value={f.nationality} onChange={(e) => setF({ ...f, nationality: e.target.value })} />
        </Field>
        <Field label="Năm sinh">
          <Input type="number" min={refereeBirthYearRange().min} max={refereeBirthYearRange().max} value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value })} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

export function EditRefereeModal({ referee: r, onClose }: { referee: EventRefereeDTO; onClose: () => void }) {
  const { data: clubs = [] } = useClubs();
  const save = useUpdateRefSnapshot();
  const [f, setF] = useState({ name: r.name, level: r.level, nationality: r.nationality, unitId: r.unitId === null ? "" : String(r.unitId), neutral: r.neutral });
  const changed = f.name !== r.name || f.level !== r.level || f.nationality !== r.nationality || f.unitId !== (r.unitId === null ? "" : String(r.unitId)) || f.neutral !== r.neutral;
  const noName = !f.name.trim();
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Sửa bản chụp trong giải"
      title={r.name}
      actions={
        <>
          {cancel(onClose)}
          <Button
            variant="primary"
            disabled={!changed || noName}
            loading={save.isPending}
            onClick={() => save.mutate({ id: r.id, input: { name: f.name.trim(), level: f.level, nationality: f.nationality, unitId: f.unitId ? +f.unitId : null, neutral: f.neutral } }, { onSuccess: onClose })}
          >
            {changed ? "Lưu bản chụp giải" : "Không có thay đổi"}
          </Button>
        </>
      }
    >
      <Alert tone="info">
        Chỉ sửa <b>bản chụp của giải này</b> — hồ sơ hệ thống giữ nguyên.
      </Alert>
      <FormGrid>
        <Field label="Họ tên" required full error={noName ? "Nhập họ tên." : undefined}>
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Cấp">
          {/* Giữ cấp cũ trong danh sách kể cả khi không thuộc REFEREE_LEVELS, để mở form không tự đổi dữ liệu. */}
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={[{ value: "", label: "— Chưa có cấp —" }, ...[...new Set([...REFEREE_LEVELS, f.level])].filter(Boolean).map((l) => ({ value: l, label: l }))]} />
        </Field>
        <Field label="Quốc tịch">
          <Input value={f.nationality} onChange={(e) => setF({ ...f, nationality: e.target.value })} />
        </Field>
        <Field label="Đơn vị trong giải" as="div">
          <Select value={f.unitId} onChange={(e) => setF({ ...f, unitId: e.target.value })} options={[{ value: "", label: "— Không đơn vị —" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
        </Field>
        <Field label="Trung lập" as="div">
          <button type="button" className={cn("chip", f.neutral && "on")} onClick={() => setF({ ...f, neutral: !f.neutral })}>
            {f.neutral ? "Trung lập" : "Không trung lập"}
          </button>
        </Field>
      </FormGrid>
      <div className="fhelp">Ghi chú: {r.note || "—"}</div>
    </Modal>
  );
}

export function UnitDriftModal({ referee: r, onClose }: { referee: EventRefereeDTO; onClose: () => void }) {
  const accept = useAcceptUnitDrift();
  const now = r.drift?.currentUnitName ?? "Chưa có đơn vị";
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow="Đơn vị đã đổi ở hồ sơ hệ thống"
      title={r.name}
      actions={
        <>
          {cancel(onClose, "Giữ bản chụp")}
          {r.drift?.currentUnitId && (
            <Button variant="primary" loading={accept.isPending} onClick={() => accept.mutate({ id: r.id, unitName: now }, { onSuccess: onClose })}>
              Dùng đơn vị mới cho giải
            </Button>
          )}
        </>
      }
    >
      <div className="diff">
        <div>
          <span className="lbl">Bản chụp ({formatDateTime(r.capturedAt)})</span>
          <b>{r.unitName}</b>
        </div>
        <div>
          <span className="lbl">Hệ thống hiện tại</span>
          <b className="c-red">{now}</b>
        </div>
      </div>
      <div className="fhelp">Không tự đồng bộ — BTC chọn có dùng đơn vị mới cho giải hay không.</div>
    </Modal>
  );
}

export function RemoveRefereeModal({ referee: r, onClose }: { referee: EventRefereeDTO; onClose: () => void }) {
  const router = useRouter();
  const { data: a } = useRefereeAssignments(r.id);
  const remove = useRemoveEventReferee();
  if (!a) return null;
  const blocked = a.count > 0;
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow="Gỡ khỏi giải"
      title={r.name}
      actions={
        <>
          {cancel(onClose)}
          {blocked ? (
            <Button variant="dark" onClick={() => router.push("/btc/assign")}>
              Mở Phân công
            </Button>
          ) : (
            <Button variant="danger" fill loading={remove.isPending} onClick={() => remove.mutate({ id: r.id, name: r.name }, { onSuccess: onClose })}>
              Gỡ khỏi giải
            </Button>
          )}
        </>
      }
    >
      <div style={{ fontSize: 13 }}>{r.unitName}</div>
      {blocked ? (
        <Alert tone="err">
          <b>Không gỡ được:</b> đang có {a.count} ghế phân công ({a.bouts.slice(0, 12).join(", ")}
          {a.bouts.length > 12 ? "…" : ""}). Gỡ phân công trước.
        </Alert>
      ) : (
        <div className="fhelp">Chỉ gỡ bản chụp khỏi giải; hồ sơ hệ thống vẫn còn.</div>
      )}
    </Modal>
  );
}
