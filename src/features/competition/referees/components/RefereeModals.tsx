"use client";

import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { Alert, Badge, Button, EmptyState, ErrorState, Field, FormGrid, Icon, IconButton, Input, LinkButton, LoadingState, Modal, SearchInput, Select, Switch } from "@/components/ui";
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

/** Chọn nhiều trọng tài từ danh mục rồi thêm vào giải; có thể gán đơn vị gốc trước khi thêm. */
export function RefereePickerModal({ eventId, eventName, onAdded, onClose }: { eventId: string; eventName: string; onAdded: (ids: string[]) => void; onClose: () => void }) {
  const catalogQ = useCatalog(eventId);
  const currentQ = useEventReferees(eventId);
  const clubsQ = useClubs();
  const [catalog, current, clubs] = [catalogQ.data ?? [], currentQ.data ?? [], clubsQ.data ?? []] as const;
  const pending = catalogQ.isPending || currentQ.isPending || clubsQ.isPending;
  const failed = catalogQ.isError || currentQ.isError || clubsQ.isError;
  const add = useAddReferees();
  const [q, setQ] = useState("");
  const [unit, setUnit] = useState("all");
  const [sel, setSel] = useState<Pick[]>([]);
  const [result, setResult] = useState<{ ok: string[]; bad: string[] } | null>(null);
  const [assignFor, setAssignFor] = useState<CatalogRefereeDTO | null>(null);

  const query = q.toLowerCase();
  const list = catalog.filter((c) => (!query || `${c.name} ${c.level} ${c.unitName ?? ""}`.toLowerCase().includes(query)) && (unit === "all" || String(c.unitId) === unit));
  const toggle = (c: CatalogRefereeDTO) => {
    if (c.inEvent) return;
    setSel((s) => (s.some((x) => x.id === c.id) ? s.filter((x) => x.id !== c.id) : [...s, { id: c.id, neutral: false, note: "" }]));
  };
  const upd = (id: number, patch: Partial<Pick>) => setSel((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const byId = new Map(catalog.map((c) => [c.id, c]));

  const after = new Map<string, number>();
  current.forEach((r) => after.set(r.unitShort, (after.get(r.unitShort) ?? 0) + 1));
  sel.forEach((s) => {
    const referee = byId.get(s.id);
    if (!referee) return;
    const k = s.neutral ? "Trung lập" : referee.unitShort ?? "Chưa có đơn vị";
    after.set(k, (after.get(k) ?? 0) + 1);
  });

  const submit = () => {
    if (!sel.length || add.isPending || pending || failed) return;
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

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    } else if (e.key === "/" && !target.matches("input, select, textarea")) {
      e.preventDefault();
      e.currentTarget.querySelector<HTMLInputElement>(".search input")?.focus();
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && target.matches(".rp-list input:enabled, .search input")) {
      const items = [...e.currentTarget.querySelectorAll<HTMLInputElement>(".rp-list input:enabled")];
      const index = items.findIndex((item) => item === target);
      const next = index < 0 ? 0 : index + (e.key === "ArrowDown" ? 1 : -1);
      if (items[next]) {
        e.preventDefault();
        items[next].focus();
      }
    }
  };

  if (assignFor) return <AssignUnitModal referee={assignFor} onClose={() => setAssignFor(null)} />;

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      eyebrow={eventName}
      title="Thêm trọng tài từ danh mục hệ thống"
      note={!sel.length ? "Chọn ít nhất một trọng tài để thêm." : "Tên, cấp và đơn vị được lưu theo thời điểm thêm vào giải."}
      actions={
        <>
          {cancel(onClose)}
          <Button variant="primary" disabled={!sel.length || pending || failed} loading={add.isPending} onClick={submit}>
            Thêm {sel.length} người vào giải
          </Button>
        </>
      }
    >
      {failed ? (
        <ErrorState what="danh mục trọng tài" onRetry={() => {
          if (catalogQ.isError) catalogQ.refetch();
          if (currentQ.isError) currentQ.refetch();
          if (clubsQ.isError) clubsQ.refetch();
        }} />
      ) : pending ? <LoadingState label="Đang tải danh mục trọng tài…" /> : (
      <div className="rp" onKeyDown={onKey}>
        <div className="rp-l stack">
          <div className="row rf-picker-filters">
            <SearchInput aria-label="Tìm hồ sơ trọng tài" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, cấp, đơn vị" />
            <Select aria-label="Đơn vị gốc" value={unit} onChange={(e) => setUnit(e.target.value)} options={[{ value: "all", label: "Mọi đơn vị" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
          </div>
          <div className="fhelp">{list.length} hồ sơ{list.length > 60 && " · hiển thị 60 hồ sơ đầu"}</div>
          {list.length === 0 && <EmptyState title={catalog.length ? "Không có hồ sơ phù hợp" : "Chưa có hồ sơ trọng tài"}>
            {catalog.length ? <LinkButton onClick={() => { setQ(""); setUnit("all"); }}>Xóa bộ lọc</LinkButton> : "Tạo hồ sơ trong danh mục trọng tài trước khi thêm vào giải."}
          </EmptyState>}
          <div className="rp-list">
            {list.slice(0, 60).map((c) => {
              const isSel = sel.some((x) => x.id === c.id);
              const st = c.inEvent
                ? { l: "Đã trong giải", tone: "outline" as const }
                : isSel
                  ? { l: "Đã chọn", tone: "ink" as const }
                  : { l: "Có thể thêm", tone: "ok" as const };
              return (
                <div key={c.id} className={cn("rp-row rf-picker-row", isSel && "on")}>
                  <label className="check grow">
                    <input type="checkbox" checked={isSel} disabled={c.inEvent} onChange={() => toggle(c)} />
                    <span>
                    <b>{c.name}</b>
                    <small className="ppl-sub">{[c.level, c.nationality, c.birthYear, c.unitName ?? "Chưa có đơn vị"].filter(Boolean).join(" · ")}</small>
                    </span>
                  </label>
                  <Badge tone={st.tone}>{st.l}</Badge>
                  {!c.unitId && (
                    <LinkButton onClick={() => setAssignFor(c)}>Gán đơn vị</LinkButton>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="rp-r stack">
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
            const c = byId.get(s.id);
            if (!c) return null;
            return (
              <div key={s.id} className="tray">
                <div className="row sb">
                  <b>{c.name}</b>
                  <IconButton icon="x" label="Bỏ chọn" size={24} onClick={() => setSel(sel.filter((x) => x.id !== s.id))} />
                </div>
                <div className="row">
                  <span className="tag">{c.unitShort}</span>
                  <button type="button" className={cn("chip", s.neutral && "on")} aria-pressed={s.neutral} onClick={() => upd(s.id, { neutral: !s.neutral })}>
                    {s.neutral ? "Trung lập" : "Theo đơn vị"}
                  </button>
                </div>
                <Input aria-label={`Ghi chú cho ${c.name}`} className="rf-picker-note" value={s.note} onChange={(e) => upd(s.id, { note: e.target.value.slice(0, 255) })} placeholder="Ghi chú (≤255)" />
                <span className="fhelp rf-picker-count">
                  {s.note.length}/255
                </span>
              </div>
            );
          })}
          <div className="lbl rf-picker-summary">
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
                <div key={t}><Icon name="check" /> {t}</div>
              ))}
              {result.bad.map((t) => (
                <div key={t} className="c-red">
                  <Icon name="x" /> {t}
                </div>
              ))}
            </Alert>
          )}
        </div>
      </div>
      )}
    </Modal>
  );
}

function AssignUnitModal({ referee: c, onClose }: { referee: CatalogRefereeDTO; onClose: () => void }) {
  const { data: clubs = [], isPending, isError, refetch } = useClubs();
  const [unit, setUnit] = useState("");
  const setU = useSetCatalogUnit();
  const [tried, setTried] = useState(false);
  const unitError = tried && !unit ? "Chọn đơn vị gốc." : undefined;
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow={c.name}
      title="Gán đơn vị gốc"
      actions={
        <>
          {cancel(onClose)}
          <Button variant="primary" disabled={isPending || isError} loading={setU.isPending} onClick={() => {
            setTried(true);
            if (unit) setU.mutate({ refereeId: c.id, unitId: +unit, name: c.name }, { onSuccess: onClose });
          }}>
            Gán đơn vị gốc
          </Button>
        </>
      }
    >
      {isError ? <ErrorState what="danh sách CLB" onRetry={() => refetch()} /> : isPending ? <LoadingState label="Đang tải CLB…" /> : (<>
      <Field label="Đơn vị gốc" required error={unitError}>
        <Select aria-invalid={!!unitError} className={unitError ? "err" : undefined} value={unit} onChange={(e) => setUnit(e.target.value)} options={[{ value: "", label: "— Chọn đơn vị —" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
      </Field>
      <div className="fhelp">Bắt buộc có đơn vị gốc trước khi thêm vào giải.</div>
      </>)}
    </Modal>
  );
}

/** Tạo hồ sơ trọng tài hệ thống; không tự thêm vào giải. */
export function CreateCatalogRefereeModal({ onClose }: { onClose: () => void }) {
  const { data: clubs = [], isPending, isError, refetch } = useClubs();
  const create = useCreateCatalogReferee();
  const [f, setF] = useState({ name: "", unitId: "", level: "", nationality: "Việt Nam", birthYear: "" });
  const [tried, setTried] = useState(false);
  const nameError = tried && !f.name.trim() ? "Nhập họ tên." : undefined;
  const unitError = tried && !f.unitId ? "Chọn đơn vị gốc." : undefined;
  const yearError = refereeBirthYearError(f.birthYear) ?? undefined;
  const submit = () => {
    setTried(true);
    if (!f.name.trim() || !f.unitId || yearError) return;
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
          <Button variant="primary" disabled={isPending || isError} loading={create.isPending} onClick={submit}>
            Tạo hồ sơ hệ thống
          </Button>
        </>
      }
    >
      {isError ? <ErrorState what="danh sách CLB" onRetry={() => refetch()} /> : isPending ? <LoadingState label="Đang tải CLB…" /> : (
      <FormGrid>
        <Field label="Họ tên" required full error={nameError}>
          <Input invalid={!!nameError} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Đơn vị gốc" required error={unitError}>
          <Select aria-invalid={!!unitError} className={unitError ? "err" : undefined} value={f.unitId} onChange={(e) => setF({ ...f, unitId: e.target.value })} options={[{ value: "", label: "— Chọn đơn vị gốc —" }, ...clubs.map((u) => ({ value: String(u.id), label: u.name }))]} />
        </Field>
        <Field label="Cấp">
          <Select
            value={f.level}
            onChange={(e) => setF({ ...f, level: e.target.value })}
            options={[{ value: "", label: "— Chưa có cấp —" }, ...REFEREE_LEVELS.map((l) => ({ value: l, label: l }))]}
          />
        </Field>
        <Field label="Quốc tịch">
          <Input value={f.nationality} onChange={(e) => setF({ ...f, nationality: e.target.value })} />
        </Field>
        <Field label="Năm sinh" error={yearError}>
          <Input invalid={!!yearError} type="number" min={refereeBirthYearRange().min} max={refereeBirthYearRange().max} value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value })} />
        </Field>
      </FormGrid>
      )}
    </Modal>
  );
}

/** Sửa bản chụp trong giải, không đổi hồ sơ trọng tài hệ thống. */
export function EditRefereeModal({ referee: r, onClose }: { referee: EventRefereeDTO; onClose: () => void }) {
  const { data: clubs = [], isPending, isError, refetch } = useClubs();
  const save = useUpdateRefSnapshot();
  const [f, setF] = useState({ name: r.name, level: r.level, nationality: r.nationality, unitId: r.unitId === null ? "" : String(r.unitId), neutral: r.neutral });
  const [tried, setTried] = useState(false);
  const nameError = tried && !f.name.trim() ? "Nhập họ tên." : undefined;
  const changed = f.name !== r.name || f.level !== r.level || f.nationality !== r.nationality || f.unitId !== (r.unitId === null ? "" : String(r.unitId)) || f.neutral !== r.neutral;
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={r.name}
      title="Sửa bản chụp trong giải"
      note={!changed ? "Chưa có thay đổi để lưu." : undefined}
      actions={
        <>
          {cancel(onClose)}
          <Button
            variant="primary"
            disabled={!changed || isPending || isError}
            loading={save.isPending}
            onClick={() => {
              setTried(true);
              if (!f.name.trim()) return;
              save.mutate({ id: r.id, input: { name: f.name.trim(), level: f.level, nationality: f.nationality, unitId: f.unitId ? +f.unitId : null, neutral: f.neutral } }, { onSuccess: onClose });
            }}
          >
            Lưu
          </Button>
        </>
      }
    >
      {isError ? <ErrorState what="danh sách CLB" onRetry={() => refetch()} /> : isPending ? <LoadingState label="Đang tải CLB…" /> : (<>
      <Alert tone="info">
        Chỉ sửa <b>bản chụp của giải này</b> — hồ sơ hệ thống giữ nguyên.
      </Alert>
      <FormGrid>
        <Field label="Họ tên" required full error={nameError}>
          <Input invalid={!!nameError} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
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
          <Switch on={f.neutral} label={f.neutral ? "Trung lập" : "Không trung lập"} onToggle={() => setF({ ...f, neutral: !f.neutral })} />
        </Field>
      </FormGrid>
      <div className="fhelp">Ghi chú: {r.note || "—"}</div>
      </>)}
    </Modal>
  );
}

/** So sánh đơn vị gốc với bản chụp để BTC quyết định có cập nhật trong giải không. */
export function UnitDriftModal({ referee: r, onClose }: { referee: EventRefereeDTO; onClose: () => void }) {
  const accept = useAcceptUnitDrift();
  const now = r.drift?.currentUnitName ?? "Chưa có đơn vị";
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow={r.name}
      title="Đối chiếu đơn vị trọng tài"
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

/** Kiểm tra phân công trước khi xác nhận gỡ trọng tài khỏi giải. */
export function RemoveRefereeModal({ referee: r, onClose }: { referee: EventRefereeDTO; onClose: () => void }) {
  const router = useRouter();
  const { data: a, isError, refetch } = useRefereeAssignments(r.id);
  const remove = useRemoveEventReferee();
  const removable = !!a && !isError && a.count === 0;
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow={r.name}
      title="Gỡ trọng tài khỏi giải"
      actions={
        <>
          {cancel(onClose)}
          {removable && (
            <Button variant="danger" fill loading={remove.isPending} onClick={() => remove.mutate({ id: r.id, name: r.name }, { onSuccess: onClose })}>
              Gỡ khỏi giải
            </Button>
          )}
          {a && !isError && !removable && <Button variant="dark" onClick={() => router.push("/btc/assign")}>Mở Phân công</Button>}
        </>
      }
    >
      {isError ? (
        <ErrorState what="phân công của trọng tài" onRetry={() => refetch()} />
      ) : removable ? (
        <>
          <p className="confirm-p">{r.unitName}</p>
          <p className="confirm-p">Chỉ gỡ bản chụp khỏi giải; hồ sơ hệ thống vẫn còn.</p>
        </>
      ) : a ? (
        <Alert tone="err">
          <b>Không gỡ được:</b> đang có {a.count} ghế phân công ({a.bouts.slice(0, 12).join(", ")}
          {a.bouts.length > 12 ? "…" : ""}). Gỡ phân công trước.
        </Alert>
      ) : <LoadingState label="Đang kiểm tra phân công…" />}
    </Modal>
  );
}
