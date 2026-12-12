"use client";

import { Fragment, useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, FilterBar, FilterItem, Icon, LinkButton, SearchInput, Select, Table, WarnChip } from "@/components/ui";
import { useToast } from "@/store/toast";
import { cn } from "@/lib/cn";
import type { FixedRole } from "@/types/domain";
import { ROLE_LABEL, sameClubWarning, type FixedResult } from "@/api/competition/assignments";
import { useApplyFixed, useSaveRoster } from "../assign-hooks";
import { MATCH_STATUS_BADGE } from "./assignShared";
import { rosterReady, type AssignState } from "./AssignView";

/** Tab trận và trọng tài: duyệt danh sách trọng tài của sàn rồi chỉ định Trưởng sàn, Checkvar cho các trận. */
export function RosterTab({ s }: { s: AssignState }) {
  const toast = useToast();
  const sl = s.slot;
  const base = sl.roster.members;
  const roster = s.rosterDraft[sl.slotId] ?? base;
  const save = useSaveRoster();
  const apply = useApplyFixed();
  const [rq, setRq] = useState("");
  const [onlyNeutral, setOnlyNeutral] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [fx, setFx] = useState({ role: "MAT" as FixedRole, who: roster[0] ?? "", from: "0", to: String(sl.matches.length - 1), whole: true });
  const [fxRes, setFxRes] = useState<(FixedResult & { role: string; who: string }) | null>(null);

  const added = roster.filter((x) => !base.includes(x));
  const removed = base.filter((x) => !roster.includes(x));
  const q = rq.toLowerCase();
  const refs = [...s.refs.values()].filter((r) => (!q || `${r.name} ${r.unitName}`.toLowerCase().includes(q)) && (!onlyNeutral || r.neutral));
  const bouts = sl.matches.map((m, i) => ({ value: String(i), label: `#${m.bout ?? "?"} · ${m.time}` }));

  const runFixed = (clear: boolean) => {
    if (!rosterReady(sl)) return toast("Cần lưu và duyệt danh sách trọng tài của sàn trước khi chỉ định cố định.", "err");
    apply.mutate(
      { eventId: s.eventId, slotId: sl.slotId, input: { role: fx.role, who: fx.who, whole: fx.whole, from: +fx.from, to: +fx.to, clear } },
      { onSuccess: (r) => setFxRes({ ...r, role: ROLE_LABEL[fx.role], who: clear ? "—" : s.name(fx.who) }) },
    );
  };

  return (
    <>
      {sl.roster.stale.length > 0 && (
        <Alert tone="err">
          <b>Danh sách trọng tài của {sl.name} cần xác nhận lại</b> sau khi lịch thay đổi. Danh sách cũ ({sl.roster.stale.map(s.name).join(", ")}) chưa có hiệu lực — cần lưu và duyệt lại trước khi phân công.
        </Alert>
      )}
      <div className="as-split">
        <Card>
          <CardHeader title={`Trọng tài · ${sl.name}`} actions={<Badge tone={rosterReady(sl) ? "ok" : "pending"}>{roster.length} người</Badge>} />
          <div className="card-b stack as-tight">
            <SearchInput aria-label="Tìm trọng tài theo tên hoặc đơn vị" value={rq} onChange={(e) => setRq(e.target.value)} placeholder="Tên hoặc đơn vị" />
            <button type="button" className={cn("chip as-chip", onlyNeutral && "on")} aria-pressed={onlyNeutral} onClick={() => setOnlyNeutral(!onlyNeutral)}>
              Chỉ trung lập
            </button>
            <div className="as-roster-list">
              {refs.map((r) => {
                const on = roster.includes(r.id);
                const chg = on !== base.includes(r.id) ? (on ? "+ thêm" : "− bỏ") : "";
                return (
                  <label key={r.id} className="lrow check as-pick">
                    <input type="checkbox" checked={on} onChange={() => s.setRosterDraft(sl.slotId, on ? roster.filter((x) => x !== r.id) : [...roster, r.id])} />
                    <span className="grow">
                      <b>{r.name}</b>
                      <small>
                        {r.unitShort}
                        {r.neutral && " · trung lập"}
                      </small>
                    </span>
                    {chg && <WarnChip icon={false}>{chg}</WarnChip>}
                  </label>
                );
              })}
            </div>
            {added.length + removed.length > 0 && (
              <div className="fhelp">
                Chưa lưu: +{added.length} / −{removed.length} người.
              </div>
            )}
            <div className="row">
              <Button variant="ghost" size="sm" onClick={() => s.setRosterDraft(sl.slotId, null)}>
                Hoàn tác
              </Button>
              <Button variant="dark" size="sm" icon="check" loading={save.isPending} onClick={() => save.mutate({ slotId: sl.slotId, name: sl.name, members: roster }, { onSuccess: () => s.setRosterDraft(sl.slotId, null) })}>
                Lưu & duyệt danh sách
              </Button>
            </div>
          </div>
        </Card>
        <div className="stack">
          <Card>
            <CardHeader title="Chỉ định cố định" actions={<span className="fhelp">Chọn Trưởng sàn hoặc Checkvar cho một nhóm trận hoặc cả sàn.</span>} />
            <div className="as-fixed">
            <FilterBar>
              <FilterItem label="Vai trò">
                <Select
                  aria-label="Vai trò"
                  value={fx.role}
                  onChange={(e) => setFx({ ...fx, role: e.target.value as FixedRole })}
                  options={[
                    { value: "MAT", label: "Trưởng sàn" },
                    { value: "VAR", label: "Checkvar" },
                  ]}
                />
              </FilterItem>
              <FilterItem label="Trọng tài" width="lg">
                <Select aria-label="Trọng tài được chỉ định" value={fx.who} onChange={(e) => setFx({ ...fx, who: e.target.value })} options={roster.map((id) => ({ value: id, label: s.name(id) }))} />
              </FilterItem>
              <FilterItem label="Từ trận">
                <Select aria-label="Từ trận" value={fx.from} onChange={(e) => setFx({ ...fx, from: e.target.value })} options={bouts} />
              </FilterItem>
              <FilterItem label="Đến trận">
                <Select aria-label="Đến trận" value={fx.to} onChange={(e) => setFx({ ...fx, to: e.target.value })} options={bouts} />
              </FilterItem>
              <label className="check f auto">
                <input type="checkbox" checked={fx.whole} onChange={(e) => setFx({ ...fx, whole: e.target.checked })} />
                Cả sàn
              </label>
              <div className="f auto row">
                <Button variant="danger" size="sm" onClick={() => runFixed(true)}>
                  Bỏ chỉ định
                </Button>
                <Button variant="dark" size="sm" loading={apply.isPending} onClick={() => runFixed(false)}>
                  Áp dụng
                </Button>
              </div>
            </FilterBar>
            </div>
            {fxRes && (
              <div className="card-b as-result">
                <div className="row sb">
                  <b>
                    Kết quả ghi · {fxRes.role} → {fxRes.who}
                  </b>
                  <LinkButton onClick={() => setFxRes(null)}>Đóng</LinkButton>
                </div>
                <dl className="kv as-kv">
                  <dt>Trận đổi ({fxRes.changed.length})</dt>
                  <dd>{fxRes.changed.join(", ") || "—"}</dd>
                  <dt>Bỏ qua ({fxRes.skipped.length})</dt>
                  <dd>{fxRes.skipped.join(", ") || "—"}</dd>
                  <dt>Không đổi ({fxRes.same.length})</dt>
                  <dd>{fxRes.same.join(", ") || "—"}</dd>
                </dl>
                {fxRes.warns.map((w) => (
                  <div key={w} className="as-warn"><WarnChip>{w}</WarnChip></div>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <Table minWidth={880}>
              <thead>
                <tr>
                  <th>Trận</th>
                  <th>Nội dung</th>
                  <th>Đỏ / Xanh</th>
                  <th>Trưởng sàn</th>
                  <th>Checkvar</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {sl.matches.map((m) => {
                  const isOpen = open.has(m.id);
                  const fixed = (k: FixedRole) => {
                    const id = m.fixed[k];
                    return { name: id ? s.name(id) : "Chưa chỉ định", cls: id ? "" : "tbd", warn: id ? sameClubWarning(m, s.refs.get(id)) : "" };
                  };
                  const mat = fixed("MAT");
                  const vr = fixed("VAR");
                  return (
                    <Fragment key={m.id}>
                      <tr className="hov">
                        <td className="nw">
                          <b className="num as-bout">{m.bout ? `#${m.bout}` : "—"}</b>
                          <div className="as-meta">
                            {m.time} · {m.roundLabel}
                          </div>
                        </td>
                        <td className="as-cell">
                          {m.categoryName}
                          <div>
                            <LinkButton
                              icon={isOpen ? "chevU" : "chevD"}
                              className="as-mini"
                              aria-expanded={isOpen}
                              onClick={() =>
                                setOpen((o) => {
                                  const n = new Set(o);
                                  if (n.has(m.id)) n.delete(m.id);
                                  else n.add(m.id);
                                  return n;
                                })
                              }
                            >
                              Thông tin trận
                            </LinkButton>
                          </div>
                        </td>
                        <td className="as-cell">
                          <div className={m.red.state}>
                            <i className="dot r" />
                            {m.red.name}
                          </div>
                          <div className={m.blue.state}>
                            <i className="dot b" />
                            {m.blue.name}
                          </div>
                        </td>
                        <td>
                          <span className={mat.cls}>{mat.name}</span>
                          {mat.warn && <div className="as-warn"><WarnChip icon={false}>{mat.warn}</WarnChip></div>}
                        </td>
                        <td>
                          <span>{vr.name}</span>
                          {vr.warn && <div className="as-warn"><WarnChip icon={false}>{vr.warn}</WarnChip></div>}
                        </td>
                        <td>
                          {m.locked ? (
                            <Badge tone={MATCH_STATUS_BADGE[m.status]?.tone}>
                              <Icon name="lockSm" />
                              {MATCH_STATUS_BADGE[m.status]?.label ?? "Được bảo vệ"}
                            </Badge>
                          ) : (
                            <Badge tone="blue">Chưa diễn ra</Badge>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="sub">
                          <td colSpan={6} className="as-info">
                            {m.info} · Đỏ: {m.red.name} ({m.red.unit}) · Xanh: {m.blue.name} ({m.blue.unit})
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </Table>
          </Card>
        </div>
      </div>
    </>
  );
}
