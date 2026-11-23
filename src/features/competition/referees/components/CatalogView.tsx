"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, EmptyState, FormGrid, Field, Icon, IconButton, Input, Modal, PageHeader, Pager, SearchInput, Select, SignatureBand, Table, Tabs, usePagination, type BadgeTone, type Stat } from "@/components/ui";
import { NOW } from "@/lib/clock";
import { initials } from "@/lib/format";
import type { RefereeProfileDTO } from "@/api/competition/referees";
import { useRefereeProfile, useRefereeProfiles, useSaveRefereeProfile } from "../hooks";
import { CreateCatalogRefereeModal } from "./RefereeModals";

const LEVELS = ["Quốc tế", "Quốc gia", "Cấp 1", "Cấp 2"];
const age = (birthYear: number | null) => (birthYear ? `${new Date(NOW).getFullYear() - birthYear} tuổi` : "—");

const LEVEL_TONE: Record<string, BadgeTone> = { "Quốc tế": "red", "Quốc gia": "pending", "Cấp 1": "neutral", "Cấp 2": "neutral" };

/** REF-02 · Hồ sơ trọng tài: the system catalog, independent of any event. `base` is the route of this list (BTC or Admin CMS). */
export function RefereeCatalogList({ base = "/btc/refCatalog", eyebrow = "Trọng tài · Hồ sơ hệ thống", title = "Hồ sơ trọng tài" }: { base?: string; eyebrow?: string; title?: string }) {
  const router = useRouter();
  const { data: all = [] } = useRefereeProfiles();
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("all");
  const [creating, setCreating] = useState(false);
  const key = q.trim().toLowerCase();
  const matched = all.filter((r) => !key || `${r.name} ${r.unitName ?? ""}`.toLowerCase().includes(key));
  const rows = matched.filter((r) => level === "all" || r.level === level);
  const page = usePagination(rows, 10, JSON.stringify([q, level]));
  const levels = [...new Set([...LEVELS, ...all.map((r) => r.level)])].filter((l) => all.some((r) => r.level === l));

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle="Hồ sơ trọng tài toàn hệ thống: cấp bậc, đơn vị gốc, quốc tịch — khác bản chụp trong từng giải."
        actions={
          <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
            Thêm trọng tài
          </Button>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Trọng tài", all.length, "ink"],
          ...levels.map((l) => [l, all.filter((r) => r.level === l).length, l === "Quốc gia" || l === "Quốc tế" ? "gold" : "ink"] as Stat),
          ["Chưa có đơn vị", all.filter((r) => !r.unitName).length, "red"],
        ]}
      />
      <div className="toolbar">
        <Tabs value={level} onChange={setLevel} items={[{ value: "all", label: "Tất cả", count: matched.length }, ...levels.map((l) => ({ value: l, label: l, count: matched.filter((r) => r.level === l).length }))]} />
        <div style={{ width: 280 }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, đơn vị" />
        </div>
      </div>
      <section className="panel">
        <div className="panel-h">
          <b className="h2">Trọng tài</b>
          <span className="badge">{rows.length} hồ sơ</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Không có hồ sơ phù hợp">Đổi từ khóa hoặc tab.</EmptyState>
        ) : (
          <Table minWidth={820}>
            <thead>
              <tr>
                <th>Trọng tài</th>
                <th>Cấp</th>
                <th>Đơn vị gốc</th>
                <th>Quốc tịch</th>
                <th>Năm sinh</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {page.rows.map((r) => (
                <tr key={r.id} className="hov click" onClick={() => router.push(`${base}/${r.id}`)}>
                  <td>
                    <div className="who">
                      <div className="av">{initials(r.name)}</div>
                      <div className="n">{r.name}</div>
                    </div>
                  </td>
                  <td>
                    <Badge tone={LEVEL_TONE[r.level] ?? "neutral"}>{r.level}</Badge>
                  </td>
                  <td>{r.unitName ?? <Badge tone="live">Chưa có đơn vị</Badge>}</td>
                  <td>{r.nationality}</td>
                  <td>
                    {r.birthYear ?? "—"} <span className="m">{age(r.birthYear)}</span>
                  </td>
                  <td className="r">
                    <IconButton icon="edit" label="Mở hồ sơ" onClick={() => router.push(`${base}/${r.id}`)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <div className="card-f">
          <span>{all.length} hồ sơ trong hệ thống.</span>
          <Pager p={page} always />
        </div>
      </section>
      {creating && <CreateCatalogRefereeModal onClose={() => setCreating(false)} />}
    </>
  );
}

/** REF-03 · Chi tiết hồ sơ trọng tài. */
export function CatalogRefereeDetail({ id, base = "/btc/refCatalog" }: { id: number; base?: string }) {
  const router = useRouter();
  const { data: r } = useRefereeProfile(id);
  const [editing, setEditing] = useState(false);
  if (!r) return null;
  return (
    <>
      <button type="button" className="back" onClick={() => router.push(base)}>
        <Icon name="back" /> Hồ sơ trọng tài
      </button>
      <PageHeader
        tag="TRỌNG TÀI"
        eyebrow={`Hồ sơ hệ thống #${r.id}`}
        title={r.name}
        actions={
          <Button variant="ghost" icon="edit" onClick={() => setEditing(true)}>
            Sửa hồ sơ
          </Button>
        }
      />
      <Card>
        <div className="card-h">
          <span className="h3">Hồ sơ</span>
        </div>
        <div className="card-b">
          <dl className="kv">
            {(
              [
                ["Năm sinh", r.birthYear ? `${r.birthYear} (${age(r.birthYear)})` : "—"],
                ["Cấp", r.level],
                ["Quốc tịch", r.nationality],
                ["Đơn vị gốc", r.unitName ?? "Chưa có đơn vị"],
              ] as const
            ).map(([k, v]) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>
      {editing && <EditProfileModal referee={r} onClose={() => setEditing(false)} />}
    </>
  );
}

function EditProfileModal({ referee: r, onClose }: { referee: RefereeProfileDTO; onClose: () => void }) {
  const save = useSaveRefereeProfile();
  const [f, setF] = useState({ name: r.name, level: r.level, nationality: r.nationality });
  const invalid = !f.name.trim();
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Hồ sơ hệ thống"
      title="Sửa hồ sơ trọng tài"
      note="Chỉ sửa hồ sơ hệ thống — bản chụp trong các giải đã thêm giữ nguyên."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={invalid} loading={save.isPending} onClick={() => save.mutate({ id: r.id, input: { name: f.name.trim(), level: f.level, nationality: f.nationality } }, { onSuccess: onClose })}>
            Lưu hồ sơ
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Họ tên *" full>
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Cấp" as="div">
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={[...new Set([f.level, ...LEVELS])].map((l) => ({ value: l, label: l }))} />
        </Field>
        <Field label="Quốc tịch">
          <Input value={f.nationality} onChange={(e) => setF({ ...f, nationality: e.target.value })} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
