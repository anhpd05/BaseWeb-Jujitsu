"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardBody, CardFooter, CardHeader, EmptyState, ErrorState, LoadingState, PersonCell, Tr, FilterBar, FilterItem, FormGrid, Field, IconButton, Input, KeyValue, Modal, PageHeader, Pager, SearchInput, Select, SignatureBand, Table, usePagination, type BadgeTone } from "@/components/ui";
import { ApiError } from "@/lib/http/errors";
import { useCan } from "@/context/AuthContext";
import { Access } from "@/components/layout/Access";
import { NOW } from "@/lib/clock";
import { initials } from "@/lib/format";
import { refereeBirthYearError, refereeBirthYearRange } from "@/lib/validate";
import { PERMS } from "@/lib/permissions";
import type { RefereeProfileDTO } from "@/api/competition/referees";
import { useRefereeProfile, useRefereeProfiles, useSaveRefereeProfile } from "../hooks";
import { CreateCatalogRefereeModal, REFEREE_LEVELS } from "./RefereeModals";

const age = (birthYear: number | null) => (birthYear ? `${new Date(NOW).getFullYear() - birthYear} tuổi` : "—");

const LEVEL_TONE: Record<string, BadgeTone> = { "Quốc tế": "red", "Quốc gia": "pending", "Cấp 1": "neutral", "Cấp 2": "neutral" };

/** Danh mục hồ sơ trọng tài toàn hệ thống, dùng chung cho BTC và Admin. */
export function RefereeCatalogList({ base = "/btc/refCatalog", eyebrow = "Vận hành thi đấu · Hồ sơ hệ thống", title = "Hồ sơ trọng tài" }: { base?: string; eyebrow?: string; title?: string }) {
  const router = useRouter();
  const { data: all = [], isPending, isError, refetch } = useRefereeProfiles();
  const canOpen = useCan(PERMS.REFEREES_DETAIL);
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("all");
  const [creating, setCreating] = useState(false);
  const key = q.trim().toLowerCase();
  const rows = all.filter((r) => (!key || `${r.name} ${r.unitName ?? ""}`.toLowerCase().includes(key)) && (level === "all" || r.level === level));
  const page = usePagination(rows, 10, JSON.stringify([q, level]));
  const levels = [...new Set([...REFEREE_LEVELS, ...all.map((r) => r.level)])].filter((l) => all.some((r) => r.level === l));
  const countLevel = (l: string) => all.filter((r) => r.level === l).length;
  const noUnit = all.filter((r) => !r.unitName).length;

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle="Hồ sơ trọng tài toàn hệ thống: cấp bậc, đơn vị gốc, quốc tịch — khác bản chụp trong từng giải."
        actions={
          <Access perm={PERMS.REFEREES_CREATE} hide>
            <Button variant="primary" size="lg" icon="plus" onClick={() => setCreating(true)}>
              Thêm trọng tài
            </Button>
          </Access>
        }
      />
      {isError ? <ErrorState what="danh mục trọng tài" onRetry={() => refetch()} /> : isPending ? (
        <Card><LoadingState label="Đang tải danh mục trọng tài…" /></Card>
      ) : (<>
      <SignatureBand
        kind="belt"
        stats={[
          ["Hồ sơ", all.length, "ink"],
          ["Quốc tế", countLevel("Quốc tế"), "gold"],
          ["Quốc gia", countLevel("Quốc gia"), "amber"],
          ["Chưa có đơn vị", noUnit, "amber"],
        ]}
      />
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput aria-label="Tìm hồ sơ trọng tài" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, đơn vị" />
        </FilterItem>
        <FilterItem label="Cấp">
          <Select aria-label="Cấp trọng tài" value={level} onChange={(e) => setLevel(e.target.value)} options={[{ value: "all", label: "Mọi cấp" }, ...levels.map((l) => ({ value: l, label: `${l} · ${countLevel(l)}` }))]} />
        </FilterItem>
      </FilterBar>
      <Card>
        {all.length === 0 ? (
          <EmptyState title="Chưa có hồ sơ trọng tài">
            Tạo hồ sơ đầu tiên để đưa trọng tài vào giải.
            <Access perm={PERMS.REFEREES_CREATE} hide>
              <Button variant="ghost" icon="plus" onClick={() => setCreating(true)}>
                Thêm trọng tài
              </Button>
            </Access>
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title={`Không có hồ sơ khớp "${q.trim() || level}"`}>
            <Button
              variant="ghost"
              onClick={() => {
                setQ("");
                setLevel("all");
              }}
            >
              Xóa bộ lọc
            </Button>
          </EmptyState>
        ) : (
          <>
            <CardHeader title="Danh mục trọng tài" />
            <Table minWidth={816}>
              <thead>
                <tr>
                  <th className="stt" scope="col">STT</th>
                  <th>Trọng tài</th>
                  <th>Cấp</th>
                  <th>Đơn vị gốc</th>
                  <th>Quốc tịch</th>
                  <th className="r">Năm sinh</th>
                  <th className="r">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((r, i) => {
                  const open = () => router.push(`${base}/${r.id}`);
                  return (
                    <Tr key={r.id} hover onActivate={canOpen ? open : undefined}>
                      <td className="stt">{page.page * page.size + i + 1}</td>
                      <td>
                        <PersonCell initials={initials(r.name)} name={r.name} />
                      </td>
                      <td>
                        <Badge tone={LEVEL_TONE[r.level] ?? "neutral"}>{r.level}</Badge>
                      </td>
                      <td>{r.unitName ?? <Badge tone="pending">Chưa có đơn vị</Badge>}</td>
                      <td>{r.nationality}</td>
                      <td className="r ppl-num">
                        {r.birthYear ?? "—"}
                        <small className="ppl-sub">{age(r.birthYear)}</small>
                      </td>
                      <td className="r" onClick={(e) => e.stopPropagation()}>
                        {canOpen && <IconButton icon="chevron" label={`Mở hồ sơ ${r.name}`} onClick={open} />}
                      </td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <CardFooter className="is-end">
              <Pager p={page} always />
            </CardFooter>
          </>
        )}
      </Card>
      </>)}
      {creating && <CreateCatalogRefereeModal onClose={() => setCreating(false)} />}
    </>
  );
}

/** Chi tiết hồ sơ trọng tài: phân biệt hồ sơ không tồn tại với lỗi tải từ máy chủ. */
export function CatalogRefereeDetail({ id, base = "/btc/refCatalog", eyebrow = "Vận hành thi đấu · Hồ sơ hệ thống" }: { id: number; base?: string; eyebrow?: string }) {
  const router = useRouter();
  const { data: r, isPending, isError, error, refetch } = useRefereeProfile(id);
  const [editing, setEditing] = useState(false);
  const validId = Number.isSafeInteger(id) && id > 0;
  const notFound = !validId || (error instanceof ApiError && error.status === 404);
  const back = { label: "Hồ sơ trọng tài", onClick: () => router.push(base) };
  if (notFound || isPending || isError || !r) {
    return (
      <>
        <PageHeader back={back} eyebrow={eyebrow} title="Hồ sơ trọng tài" />
        {notFound || (!isPending && !isError) ? <Card>
          <EmptyState title="Không tìm thấy hồ sơ trọng tài">
            Hồ sơ này không còn trong hệ thống hoặc đường dẫn không đúng.
            <Button variant="primary" onClick={() => router.push(base)}>
              Về danh sách hồ sơ
            </Button>
          </EmptyState>
        </Card> : isError ? <ErrorState what="hồ sơ trọng tài" onRetry={() => refetch()} /> : <Card><LoadingState label="Đang tải hồ sơ…" /></Card>}
      </>
    );
  }
  return (
    <>
      <PageHeader
        back={back}
        eyebrow={eyebrow}
        title={r.name}
        subtitle={<span className="mono">ID {r.id}</span>}
        actions={
          <Access perm={PERMS.REFEREES_UPDATE} hide>
            <Button variant="ghost" icon="edit" onClick={() => setEditing(true)}>
              Sửa hồ sơ
            </Button>
          </Access>
        }
      />
      <Card>
        <CardBody>
          <KeyValue
            items={[
              ["Năm sinh", r.birthYear ? `${r.birthYear} (${age(r.birthYear)})` : "—"],
              ["Cấp", <Badge key="level" tone={LEVEL_TONE[r.level] ?? "neutral"}>{r.level}</Badge>],
              ["Quốc tịch", r.nationality],
              ["Đơn vị gốc", r.unitName ? `${r.unitName}${r.unitShort ? ` (${r.unitShort})` : ""}` : <Badge key="unit" tone="pending">Chưa có đơn vị</Badge>],
            ]}
          />
        </CardBody>
      </Card>
      {editing && <EditProfileModal referee={r} onClose={() => setEditing(false)} />}
    </>
  );
}

function EditProfileModal({ referee: r, onClose }: { referee: RefereeProfileDTO; onClose: () => void }) {
  const save = useSaveRefereeProfile();
  const [f, setF] = useState({ name: r.name, level: r.level, nationality: r.nationality, birthYear: r.birthYear ? String(r.birthYear) : "" });
  const [tried, setTried] = useState(false);
  const yearErr = refereeBirthYearError(f.birthYear);
  const nameErr = !f.name.trim();
  const invalid = nameErr || !!yearErr;
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={r.name}
      title="Sửa hồ sơ trọng tài"
      note="Chỉ sửa hồ sơ hệ thống — bản chụp trong các giải đã thêm giữ nguyên."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={() => {
            setTried(true);
            if (invalid) return;
            save.mutate({ id: r.id, input: { name: f.name.trim(), level: f.level, nationality: f.nationality, birthYear: f.birthYear ? +f.birthYear : null } }, { onSuccess: onClose });
          }}>
            Lưu hồ sơ
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Họ tên" required full error={tried && nameErr ? "Nhập họ tên." : undefined}>
          <Input invalid={tried && nameErr} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Cấp" as="div">
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} options={[...new Set([f.level, ...REFEREE_LEVELS])].map((l) => ({ value: l, label: l }))} />
        </Field>
        <Field label="Quốc tịch">
          <Input value={f.nationality} onChange={(e) => setF({ ...f, nationality: e.target.value })} />
        </Field>
        <Field label="Năm sinh" error={yearErr ?? undefined}>
          <Input type="number" min={refereeBirthYearRange().min} max={refereeBirthYearRange().max} value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value })} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
