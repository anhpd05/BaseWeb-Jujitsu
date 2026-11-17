"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardFooter, EmptyState, FilterBar, FilterItem, FormGrid, Field, Icon, Input, Modal, PageHeader, Pager, SearchInput, Select, Table, usePagination } from "@/components/ui";
import { NOW } from "@/lib/clock";
import { initials } from "@/lib/format";
import type { RefereeProfileDTO } from "@/api/competition/referees";
import { useRefereeProfile, useRefereeProfiles, useSaveRefereeProfile } from "../hooks";
import { CreateCatalogRefereeModal } from "./RefereeModals";

const LEVELS = ["Quốc tế", "Quốc gia", "Cấp 1", "Cấp 2"];
const age = (birthYear: number | null) => (birthYear ? `${new Date(NOW).getFullYear() - birthYear} tuổi` : "—");

/** REF-02 · Hồ sơ trọng tài: the system catalog, independent of any event. */
export function RefereeCatalogList() {
  const router = useRouter();
  const { data: all = [] } = useRefereeProfiles();
  const [f, setF] = useState({ q: "", level: "all" });
  const [creating, setCreating] = useState(false);
  const q = f.q.trim().toLowerCase();
  const rows = all.filter((r) => (!q || `${r.name} ${r.unitName ?? ""}`.toLowerCase().includes(q)) && (f.level === "all" || r.level === f.level));
  const page = usePagination(rows, 10, JSON.stringify(f));

  return (
    <>
      <PageHeader
        tag="TRỌNG TÀI"
        eyebrow="Trọng tài · Hồ sơ hệ thống"
        title="Hồ sơ trọng tài"
        subtitle="Hồ sơ hệ thống của trọng tài — khác bản chụp trong từng giải (màn Trọng tài của giải)."
        actions={
          <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
            Tạo hồ sơ
          </Button>
        }
      />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Tên hoặc đơn vị gốc" />
        </FilterItem>
        <FilterItem label="Cấp">
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={[{ value: "all", label: "Mọi cấp" }, ...LEVELS.map((l) => ({ value: l, label: l }))]} />
        </FilterItem>
        <FilterItem width="auto">
          <Button variant="ghost" icon="refresh" onClick={() => setF({ q: "", level: "all" })}>
            Xóa lọc
          </Button>
        </FilterItem>
      </FilterBar>
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="Không có hồ sơ phù hợp">Đổi từ khóa hoặc bộ lọc.</EmptyState>
        ) : (
          <Table minWidth={820}>
            <thead>
              <tr>
                <th>Trọng tài</th>
                <th>Năm sinh</th>
                <th>Cấp</th>
                <th>Quốc tịch</th>
                <th>Đơn vị gốc</th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((r) => (
                <tr key={r.id} className="hov click" onClick={() => router.push(`/btc/refCatalog/${r.id}`)}>
                  <td>
                    <div className="who">
                      <div className="av">{initials(r.name)}</div>
                      <div className="n">{r.name}</div>
                    </div>
                  </td>
                  <td>
                    {r.birthYear ?? "—"} <span className="m">{age(r.birthYear)}</span>
                  </td>
                  <td>{r.level}</td>
                  <td>{r.nationality}</td>
                  <td>{r.unitName ?? <Badge tone="red">Chưa có đơn vị</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <CardFooter>
          <span>{all.length} hồ sơ trong hệ thống.</span>
          <Pager p={page} always />
        </CardFooter>
      </Card>
      {creating && <CreateCatalogRefereeModal onClose={() => setCreating(false)} />}
    </>
  );
}

/** REF-03 · Chi tiết hồ sơ trọng tài. */
export function CatalogRefereeDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data: r } = useRefereeProfile(id);
  const [editing, setEditing] = useState(false);
  if (!r) return null;
  return (
    <>
      <button type="button" className="back" onClick={() => router.push("/btc/refCatalog")}>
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
