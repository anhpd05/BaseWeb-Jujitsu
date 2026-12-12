"use client";

import { useState } from "react";
import { Alert, Button, ErrorState, Field, IconButton, LoadingState, Modal, Select } from "@/components/ui";
import { useAthletes } from "@/features/competition/athletes";
import type { CategorySummary } from "@/features/competition/categories";
import { genderLabel } from "@/lib/format";
import { useRegisterTeam } from "../entry-hooks";

/** BTC nhập đăng ký một đội của CLB đã chọn: trưởng nhóm + thành viên; hồ sơ trưởng nhóm giữ hồ sơ của các thành viên. */
export function RegisterTeamModal({ eventId, unitId, clubName, categories, onClose }: { eventId: string; unitId: number; clubName: string; categories: CategorySummary[]; onClose: () => void }) {
  const { data: athletes = [], isPending, isError, refetch } = useAthletes(unitId);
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

  const catError = !cat ? "Chọn hạng thi đấu đội." : undefined;
  // Lỗi gắn với đúng trường chứa VĐV sai: trưởng nhóm báo ở ô trưởng nhóm, thành viên gom một dòng dưới danh sách thành viên.
  const leadErrors: string[] = [];
  const memberErrors: string[] = [];
  const badMembers = new Set<string>();
  const flag = (id: string, msg: string) => {
    if (id === lead) leadErrors.push(msg);
    else memberErrors.push(msg);
    if (members.includes(id)) badMembers.add(id);
  };
  if (!lead) leadErrors.push("Chọn trưởng nhóm.");
  if (!members.filter(Boolean).length) memberErrors.push("Cần ít nhất một thành viên.");
  new Set(ids.filter((id, i) => ids.indexOf(id) !== i)).forEach((id) => flag(id, "Một VĐV không thể xuất hiện hai lần trong đội."));
  if (cat?.gender)
    new Set(ids).forEach((id) => {
      const a = athletes.find((x) => x.id === +id);
      if (a && a.gender !== cat.gender) flag(id, `${a.fullName} không đúng giới tính của nội dung (${genderLabel(cat.gender)}).`);
    });
  const leadError = leadErrors.length ? leadErrors.join(" ") : undefined;

  const submit = () => {
    setTried(true);
    if (catError || leadError || memberErrors.length) return;
    register.mutate({ eventId, categoryId: cat!.id, leadId: +lead, memberIds: members.filter(Boolean).map(Number) }, { onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={clubName}
      title="Đăng ký đội"
      note="Thành viên gắn với hồ sơ trưởng nhóm, không chỉ là tên đội."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={isPending || isError} loading={register.isPending} loadingText="Đang lưu…" onClick={submit}>
            Nhập đăng ký đội
          </Button>
        </>
      }
    >
      {isError ? <ErrorState what="danh sách VĐV của CLB" onRetry={() => refetch()} /> : isPending ? <LoadingState label="Đang tải VĐV của CLB…" /> : (<>
      {teams.length === 0 && <Alert tone="warn">Giải chưa có hạng thi đấu đội đang mở. Cấu hình nội dung trước khi nhập đăng ký.</Alert>}
      <Field
        label="Hạng thi đấu đội"
        required
        error={tried ? catError : undefined}
        help={cat ? (cat.gender ? `Nội dung ${genderLabel(cat.gender)}: mọi thành viên phải cùng giới.` : "Nội dung hỗn hợp: không giới hạn giới tính thành viên.") : ""}
      >
        <Select value={catId} aria-invalid={tried && catError ? true : undefined} className={tried && catError ? "err" : undefined} onChange={(e) => setCatId(e.target.value)} options={[{ value: "", label: "— Chọn hạng thi đấu đội —" }, ...teams.map((c) => ({ value: c.id, label: `${c.name} · ${genderLabel(c.gender)}` }))]} />
      </Field>
      <Field label="Trưởng nhóm" required error={tried ? leadError : undefined}>
        <Select value={lead} aria-invalid={tried && leadError ? true : undefined} className={tried && leadError ? "err" : undefined} onChange={(e) => setLead(e.target.value)} options={athleteOptions} />
      </Field>
      <Field label="Thành viên" required as="div" error={tried && memberErrors.length ? [...new Set(memberErrors)].join(" ") : undefined}>
        <div className="stack rg-members">
          {members.map((m, i) => (
            <div key={i} className="row rg-member-row">
              <span className="rg-member-no">{i + 1}</span>
              <div className="grow">
                <Select aria-label={`Thành viên ${i + 1}`} aria-invalid={tried && (badMembers.has(m) || (!m && !members.some(Boolean))) ? true : undefined} className={tried && (badMembers.has(m) || (!m && !members.some(Boolean))) ? "err" : undefined} value={m} onChange={(e) => setMembers(members.map((x, j) => (j === i ? e.target.value : x)))} options={athleteOptions} />
              </div>
              {members.length > 1 && <IconButton icon="x" tone="red" label={`Bớt thành viên ${i + 1}`} onClick={() => setMembers(members.filter((_, j) => j !== i))} />}
            </div>
          ))}
          <Button variant="ghost" size="sm" icon="plus" className="rg-member-add" onClick={() => setMembers([...members, ""])}>
            Thêm thành viên
          </Button>
        </div>
      </Field>
      </>)}
    </Modal>
  );
}
