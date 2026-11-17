"use client";

import { useState } from "react";
import { Alert, Button, Field, IconButton, Label, Modal, Select } from "@/components/ui";
import { useAthletes } from "@/features/competition/athletes";
import type { CategorySummary } from "@/features/competition/categories";
import { genderLabel } from "@/lib/format";
import { useRegisterTeam } from "../entry-hooks";

/** BTC registers a team of the chosen club: a lead plus members. The lead's entry owns the members' entries. */
export function RegisterTeamModal({ eventId, unitId, categories, onClose }: { eventId: string; unitId: number; categories: CategorySummary[]; onClose: () => void }) {
  const { data: athletes = [] } = useAthletes(unitId);
  const register = useRegisterTeam();
  const [catId, setCatId] = useState("");
  const [lead, setLead] = useState("");
  const [members, setMembers] = useState<string[]>([""]);
  const [tried, setTried] = useState(false);

  const teams = categories.filter((c) => c.type === "TEAM" && !c.isLocked);
  const cat = teams.find((c) => c.id === catId);
  const active = athletes.filter((a) => a.isActive);
  const athleteOptions = [{ value: "", label: "— Chọn VĐV —" }, ...active.map((a) => ({ value: String(a.id), label: `${a.fullName} · ${genderLabel(a.gender)} · ${a.dob ? a.dob.slice(0, 4) : "—"}` }))];
  const ids = [lead, ...members].filter(Boolean);

  const errs: string[] = [];
  if (!cat) errs.push("Chọn hạng thi đấu đội.");
  if (!lead) errs.push("Chọn trưởng nhóm.");
  if (!members.filter(Boolean).length) errs.push("Cần ít nhất một thành viên.");
  if (new Set(ids).size !== ids.length) errs.push("Một VĐV không thể xuất hiện hai lần trong đội.");
  if (cat?.gender) ids.forEach((id) => {
    const a = athletes.find((x) => x.id === +id);
    if (a && a.gender !== cat.gender) errs.push(`${a.fullName} không đúng giới tính của nội dung (${genderLabel(cat.gender)}).`);
  });

  const submit = () => {
    if (errs.length) return setTried(true);
    register.mutate({ eventId, categoryId: cat!.id, leadId: +lead, memberIds: members.filter(Boolean).map(Number) }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Đăng ký đội"
      title="Trưởng nhóm và thành viên"
      note="Thành viên gắn với hồ sơ trưởng nhóm, không chỉ là tên đội."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={register.isPending} loadingText="Đang lưu…" onClick={submit}>
            Nhập đăng ký đội
          </Button>
        </>
      }
    >
      {teams.length === 0 && <Alert tone="warn">Giải chưa có hạng thi đấu đội đang mở. Cấu hình nội dung trước khi nhập đăng ký.</Alert>}
      {tried && errs.length > 0 && (
        <Alert tone="err" icon={null}>
          {errs.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}
      <Field
        label="Hạng thi đấu (TEAM)"
        help={cat ? (cat.gender ? `Nội dung ${genderLabel(cat.gender)}: mọi thành viên phải cùng giới.` : "Nội dung hỗn hợp: không giới hạn giới tính thành viên.") : ""}
      >
        <Select value={catId} onChange={(e) => setCatId(e.target.value)} options={[{ value: "", label: "— Chọn hạng thi đấu đội —" }, ...teams.map((c) => ({ value: c.id, label: `${c.name} · ${genderLabel(c.gender)}` }))]} />
      </Field>
      <Field label="Trưởng nhóm">
        <Select value={lead} onChange={(e) => setLead(e.target.value)} options={athleteOptions} />
      </Field>
      <div className="stack" style={{ gap: 8 }}>
        <Label>Thành viên</Label>
        {members.map((m, i) => (
          <div key={i} className="row" style={{ flexWrap: "nowrap" }}>
            <span style={{ width: 22, fontFamily: "var(--f-display)", color: "var(--ghost)", fontWeight: 700 }}>{i + 1}</span>
            <div className="grow">
              <Select value={m} onChange={(e) => setMembers(members.map((x, j) => (j === i ? e.target.value : x)))} options={athleteOptions} />
            </div>
            {members.length > 1 && <IconButton icon="x" tone="red" label="Bớt thành viên" onClick={() => setMembers(members.filter((_, j) => j !== i))} />}
          </div>
        ))}
        <Button variant="ghost" size="sm" icon="plus" style={{ alignSelf: "flex-start" }} onClick={() => setMembers([...members, ""])}>
          Thêm thành viên
        </Button>
      </div>
      <div className="mono" style={{ fontSize: 11, background: "var(--greyBg)", padding: "8px 10px", borderRadius: 3 }}>
        {`athleteLeaderId: ${lead || "null"} · athleteMemberIds: [${members.filter(Boolean).join(", ")}]`}
      </div>
    </Modal>
  );
}
