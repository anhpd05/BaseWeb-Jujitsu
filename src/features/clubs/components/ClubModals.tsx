"use client";

import { useState } from "react";
import { Alert, Badge, Button, Chips, EmptyState, Field, FormGrid, Input, KeyValue, Modal, Pager, SearchInput, Select, Table, useToast, usePagination } from "@/components/ui";
import { NOW } from "@/lib/clock";
import { ageAt, formatDate, genderLabel, initials, maskId } from "@/lib/format";
import type { Club } from "../api";
import { useChangeClubEmail, useClubAthletes, useSaveClub } from "../hooks";

/** Create (club undefined) or edit a club. The login email is set at creation and changed separately. */
export function ClubFormModal({ club, onClose }: { club?: Club; onClose: () => void }) {
  const [f, setF] = useState({ name: club?.name ?? "", shortName: club?.shortName ?? "", email: "", city: club?.city ?? "", contactPhone: club?.contactPhone ?? "", contactName: club?.contactName ?? "" });
  const [tried, setTried] = useState(false);
  const save = useSaveClub();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const errs: string[] = [];
  if (!f.name.trim()) errs.push("Nhập tên đơn vị.");
  if (!club && !/^\S+@\S+\.\S+$/.test(f.email)) errs.push("Nhập email đăng nhập hợp lệ.");
  if (f.shortName.length > 32) errs.push("Tên viết tắt tối đa 32 ký tự.");

  const submit = () => {
    if (errs.length) return setTried(true);
    save.mutate({ id: club?.id ?? null, input: f }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={club ? `ID ${club.id}` : "CLB & Tài khoản"}
      title={club ? "Sửa đơn vị" : "Tạo đơn vị"}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            {club ? "Lưu thay đổi" : "Tạo đơn vị"}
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
        <Field label="Tên đơn vị" required full>
          <Input value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Tên viết tắt" hint={`${f.shortName.length}/32`}>
          <Input maxLength={32} value={f.shortName} onChange={set("shortName")} />
        </Field>
        {club ? (
          <Field label="Email đăng nhập" as="div" help="Đổi email qua nút ✉ ở danh sách.">
            <Input className="mono" value={club.email} readOnly style={{ background: "var(--greyBg)" }} />
          </Field>
        ) : (
          <Field label="Email đăng nhập" required>
            <Input type="email" value={f.email} onChange={set("email")} placeholder="ten.donvi@vimma.vn" />
          </Field>
        )}
        <Field label="Thành phố">
          <Input value={f.city} onChange={set("city")} />
        </Field>
        <Field label="Số điện thoại">
          <Input value={f.contactPhone} onChange={set("contactPhone")} />
        </Field>
        <Field label="Người đại diện / liên hệ" full>
          <Input value={f.contactName} onChange={set("contactName")} />
        </Field>
      </FormGrid>
    </Modal>
  );
}

export function ClubEmailModal({ club, onClose }: { club: Club; onClose: () => void }) {
  const [email, setEmail] = useState(club.email);
  const change = useChangeClubEmail();
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Đổi email đăng nhập"
      title={club.name}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="dark" loading={change.isPending} onClick={() => change.mutate({ id: club.id, name: club.name, email }, { onSuccess: onClose })}>
            Lưu email
          </Button>
        </>
      }
    >
      <Field label="Email hiện tại" as="div">
        <span className="mono">{club.email}</span>
      </Field>
      <Field label="Email mới">
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      {change.error && <Alert tone="err">{change.error.message}</Alert>}
    </Modal>
  );
}

/** Shows a freshly issued temporary password once, with a copy button. */
export function TempPasswordModal({ club, password, onClose }: { club: Club; password: string; onClose: () => void }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(password).then(
      () => setCopied(true),
      () => toast("Trình duyệt chặn sao chép — bôi đen mật khẩu để copy.", "err"),
    );
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Mật khẩu tạm"
      title={club.name}
      note="Giá trị trên là mẫu của bản thiết kế."
      actions={
        <Button variant="dark" onClick={onClose}>
          Tôi đã lưu mật khẩu
        </Button>
      }
    >
      <KeyValue items={[["Tài khoản", club.email, "mono"]]} />
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <Input className="mono" style={{ fontSize: 18, letterSpacing: ".08em" }} value={password} readOnly />
        <Button variant="dark" icon="copy" onClick={copy}>
          {copied ? "Đã sao chép" : "Sao chép"}
        </Button>
      </div>
      <Alert tone="warn">
        Mật khẩu chỉ hiển thị <b>một lần</b>. Gửi cho đơn vị qua kênh an toàn và yêu cầu đổi ngay sau khi đăng nhập.
      </Alert>
    </Modal>
  );
}

type SortKey = "name" | "dob" | "act";
const lastName = (n: string) => n.split(" ").pop() ?? n;

export function ClubAthletesModal({ club, onClose }: { club: Club; onClose: () => void }) {
  const { data: all = [] } = useClubAthletes(club.id);
  const [q, setQ] = useState("");
  const [g, setG] = useState<"all" | "M" | "F">("all");
  const [sort, setSort] = useState<SortKey>("name");
  const query = q.trim().toLowerCase();
  const rows = all
    .filter((a) => (!query || a.name.toLowerCase().includes(query)) && (g === "all" || a.gender === g))
    .sort((a, b) =>
      sort === "name" ? lastName(a.name).localeCompare(lastName(b.name), "vi") : sort === "dob" ? String(a.dob).localeCompare(String(b.dob)) : Number(b.isActive) - Number(a.isActive),
    );
  const page = usePagination(rows, 8, `${query}|${g}|${sort}`);

  return (
    <Modal open onClose={onClose} size="lg" eyebrow={`VĐV của đơn vị · ID ${club.id} · ${club.city}`} title={club.name} note="" actions={<Pager p={page} always />}>
      <div className="row sb">
        <span style={{ fontSize: 13 }}>
          <b>{club.activeAthletes}</b> VĐV hoạt động / {all.length} hồ sơ
        </span>
        <div className="row">
          <div style={{ width: 220 }}>
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên" />
          </div>
          <Chips
            value={g}
            onChange={setG}
            options={[
              { value: "all", label: "Tất cả" },
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
            ]}
          />
          <div style={{ width: 190 }}>
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              options={[
                { value: "name", label: "Sắp theo tên" },
                { value: "dob", label: "Sắp theo ngày sinh" },
                { value: "act", label: "Hoạt động trước" },
              ]}
            />
          </div>
        </div>
      </div>
      <div className="card">
        {rows.length === 0 && <EmptyState>Không có VĐV phù hợp.</EmptyState>}
        <Table minWidth={720}>
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Giới</th>
              <th>Ngày sinh / tuổi</th>
              <th>CCCD</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {page.rows.map((a) => (
              <tr key={a.id}>
                <td>
                  <div className="who">
                    <div className="av ph34" style={{ background: "var(--ink)" }}>
                      {initials(a.name)}
                    </div>
                    <b>{a.name}</b>
                  </div>
                </td>
                <td>{genderLabel(a.gender)}</td>
                <td>
                  {a.dob ? formatDate(a.dob) : "Chưa có"}
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{a.dob ? `${ageAt(a.dob, NOW)} tuổi` : ""}</div>
                </td>
                <td className="mono">{maskId(a.cccd)}</td>
                <td>{a.isActive ? <Badge tone="ok">Hoạt động</Badge> : <Badge>Ngừng</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </Modal>
  );
}
