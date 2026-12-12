"use client";

import { useState } from "react";
import { Alert, Button, Field, FormGrid, ImageUpload, Input, Modal, Segmented, Select, Switch } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useClubs } from "@/features/competition/clubs";
import { formatDate } from "@/lib/format";
import { isCccd, isPastOrToday, todayIso } from "@/lib/validate";
import type { Gender } from "@/types/domain";
import type { AthleteDTO, AthleteInput } from "@/api/competition/athletes";
import { useAthletes, useSaveAthlete } from "../hooks";

const blank = (gender: Gender): AthleteInput => ({ fullName: "", dob: null, gender, cccd: "", cccdFront: null, cccdBack: null, avatar: null, isActive: true });

/**
 * Add / edit an athlete's master record. A new athlete needs a club: `unitId` pre-selects it and `lockUnit` fixes it
 * (registration dialogs work inside one club); an existing athlete keeps its club.
 * A new athlete matching an existing name + birth year in the same club shows a duplicate warning first; saving
 * again confirms. `onSaved` receives the athlete id (used by the registration dialog to pick the new athlete).
 */
export function AthleteFormModal({ unitId, lockUnit = false, athlete, defaultGender = "M", onClose, onSaved }: {
  unitId?: number;
  lockUnit?: boolean;
  athlete: AthleteDTO | null;
  defaultGender?: Gender;
  onClose: () => void;
  onSaved?: (id: number) => void;
}) {
  const toast = useToast();
  const save = useSaveAthlete();
  const { data: clubs = [] } = useClubs();
  const { data: all = [] } = useAthletes();
  const [unit, setUnit] = useState<number | null>(athlete?.unitId ?? unitId ?? null);
  const [f, setF] = useState<AthleteInput>(
    athlete ? { fullName: athlete.fullName, dob: athlete.dob, gender: athlete.gender, cccd: athlete.cccd, cccdFront: athlete.cccdFront, cccdBack: athlete.cccdBack, avatar: athlete.avatar, isActive: athlete.isActive } : blank(defaultGender),
  );
  const [dupShown, setDupShown] = useState(false);
  const set = <K extends keyof AthleteInput>(k: K, v: AthleteInput[K]) => setF((p) => ({ ...p, [k]: v }));

  const unitName = clubs.find((c) => c.id === unit)?.name ?? athlete?.unitName ?? "";
  const dup =
    !athlete && unit !== null && f.fullName && f.dob
      ? all.find((x) => x.unitId === unit && x.fullName.toLowerCase() === f.fullName.trim().toLowerCase() && x.dob && x.dob.slice(0, 4) === f.dob!.slice(0, 4))
      : undefined;
  const confirmDup = !!dup && dupShown;

  const submit = () => {
    if (unit === null) return toast("Chọn CLB cho VĐV.", "err");
    if (!f.fullName.trim()) return toast("Nhập họ tên VĐV.", "err");
    // Ô ngày có max nhưng gõ tay vẫn lọt ngày tương lai, nên kiểm lại ở đây.
    if (f.dob && !isPastOrToday(f.dob)) return toast("Ngày sinh không được sau hôm nay.", "err");
    if (f.cccd.trim() && !isCccd(f.cccd)) return toast("CCCD cần đúng 12 chữ số.", "err");
    if (dup && !dupShown) return setDupShown(true);
    save.mutate({ unitId: unit, id: athlete?.id ?? null, input: { ...f, fullName: f.fullName.trim(), cccd: f.cccd.trim() } }, { onSuccess: (id) => (onSaved ? onSaved(id) : onClose()) });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={athlete ? `ID ${athlete.id} · ${unitName}` : unitName || "VĐV mới"}
      title={athlete ? "Sửa VĐV" : "Thêm VĐV"}
      note="Ảnh 3×4 không thay cho ảnh giấy tờ."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={save.isPending} onClick={submit}>
            {confirmDup ? "Vẫn lưu VĐV" : athlete ? "Lưu thay đổi" : "Thêm VĐV"}
          </Button>
        </>
      }
    >
      {confirmDup && (
        <Alert tone="warn">
          <b>Có thể trùng VĐV.</b> {unitName} đã có {dup.fullName} (ID {dup.id}, sinh {formatDate(dup.dob)}). Kiểm tra trước khi lưu tiếp.
        </Alert>
      )}
      <FormGrid>
        <Field label="CLB" required full help={athlete ? "Không đổi CLB của hồ sơ đã tạo." : undefined}>
          <Select
            value={unit === null ? "" : String(unit)}
            disabled={!!athlete || lockUnit}
            onChange={(e) => {
              setUnit(e.target.value ? Number(e.target.value) : null);
              setDupShown(false);
            }}
            options={[{ value: "", label: "— Chọn CLB —" }, ...clubs.map((c) => ({ value: String(c.id), label: c.name }))]}
          />
        </Field>
        <Field label="Họ tên" required full>
          <Input value={f.fullName} onChange={(e) => set("fullName", e.target.value)} />
        </Field>
        <Field label="Ngày sinh">
          <Input type="date" max={todayIso()} value={f.dob ?? ""} onChange={(e) => set("dob", e.target.value || null)} />
        </Field>
        <Field label="Giới tính" as="div" help="Dùng để lọc nội dung được đăng ký.">
          <Segmented
            value={f.gender}
            onChange={(g) => set("gender", g)}
            options={[
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
            ]}
          />
        </Field>
        <Field label="CCCD" hint="không công khai">
          <Input className="mono" inputMode="numeric" maxLength={12} value={f.cccd} onChange={(e) => set("cccd", e.target.value)} />
        </Field>
        {athlete && (
          <Field label="Hoạt động" as="div">
            <Switch on={f.isActive} label={f.isActive ? "Đang hoạt động" : "Ngừng hoạt động"} onToggle={() => set("isActive", !f.isActive)} />
          </Field>
        )}
      </FormGrid>
      <FormGrid columns="1fr 1fr 130px">
        <Field label="Ảnh CCCD mặt trước" as="div">
          <ImageUpload kind="athlete_cccd" value={f.cccdFront} onChange={(v) => set("cccdFront", v)} />
        </Field>
        <Field label="Ảnh CCCD mặt sau" as="div">
          <ImageUpload kind="athlete_cccd" value={f.cccdBack} onChange={(v) => set("cccdBack", v)} />
        </Field>
        <Field label="Ảnh 3×4" as="div">
          <ImageUpload kind="athlete_avatar" shape="r34" value={f.avatar} onChange={(v) => set("avatar", v)} />
        </Field>
      </FormGrid>
    </Modal>
  );
}
