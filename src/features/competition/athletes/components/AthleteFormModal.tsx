"use client";

import { useState } from "react";
import { Alert, Button, ErrorState, Field, FormGrid, ImageUpload, Input, LoadingState, Modal, Segmented, Select, Switch } from "@/components/ui";
import { useClubs } from "@/features/competition/clubs";
import { formatDate } from "@/lib/format";
import { isCccd, isPastOrToday, todayIso } from "@/lib/validate";
import type { Gender } from "@/types/domain";
import type { AthleteDTO, AthleteInput } from "@/api/competition/athletes";
import { useAthletes, useSaveAthlete } from "../hooks";

const blank = (gender: Gender): AthleteInput => ({ fullName: "", dob: null, gender, cccd: "", cccdFront: null, cccdBack: null, avatar: null, isActive: true });

/** Thêm hoặc sửa hồ sơ gốc VĐV; giữ CLB của hồ sơ hiện có, cảnh báo trước khi lưu hồ sơ có thể trùng. */
export function AthleteFormModal({ unitId, lockUnit = false, athlete, defaultGender = "M", onClose, onSaved }: {
  unitId?: number;
  lockUnit?: boolean;
  athlete: AthleteDTO | null;
  defaultGender?: Gender;
  onClose: () => void;
  onSaved?: (id: number) => void;
}) {
  const save = useSaveAthlete();
  const clubsQ = useClubs();
  const athletesQ = useAthletes();
  const { data: clubs = [] } = clubsQ;
  const { data: all = [] } = athletesQ;
  const loading = clubsQ.isPending || athletesQ.isPending;
  const failed = clubsQ.isError || athletesQ.isError;
  const [unit, setUnit] = useState<number | null>(athlete?.unitId ?? unitId ?? null);
  const [f, setF] = useState<AthleteInput>(
    athlete ? { fullName: athlete.fullName, dob: athlete.dob, gender: athlete.gender, cccd: athlete.cccd, cccdFront: athlete.cccdFront, cccdBack: athlete.cccdBack, avatar: athlete.avatar, isActive: athlete.isActive } : blank(defaultGender),
  );
  const [dupShown, setDupShown] = useState(false);
  const [tried, setTried] = useState(false);
  const set = <K extends keyof AthleteInput>(k: K, v: AthleteInput[K]) => setF((p) => ({ ...p, [k]: v }));

  const unitName = clubs.find((c) => c.id === unit)?.name ?? athlete?.unitName ?? "";
  const dup =
    !athlete && unit !== null && f.fullName && f.dob
      ? all.find((x) => x.unitId === unit && x.fullName.toLowerCase() === f.fullName.trim().toLowerCase() && x.dob && x.dob.slice(0, 4) === f.dob!.slice(0, 4))
      : undefined;
  const confirmDup = !!dup && dupShown;
  const unitError = tried && unit === null ? "Chọn CLB cho VĐV." : undefined;
  const nameError = tried && !f.fullName.trim() ? "Nhập họ tên VĐV." : undefined;
  // Ô ngày có max nhưng gõ tay vẫn lọt ngày tương lai, nên kiểm lại ở đây.
  const dobError = f.dob && !isPastOrToday(f.dob) ? "Ngày sinh không được sau hôm nay." : undefined;
  const cccdError = f.cccd.trim() && !isCccd(f.cccd) ? "CCCD cần đúng 12 chữ số." : undefined;

  const submit = () => {
    setTried(true);
    if (unit === null || !f.fullName.trim() || dobError || cccdError) return;
    if (dup && !dupShown) return setDupShown(true);
    save.mutate({ unitId: unit, id: athlete?.id ?? null, input: { ...f, fullName: f.fullName.trim(), cccd: f.cccd.trim() } }, { onSuccess: (id) => (onSaved ? onSaved(id) : onClose()) });
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={athlete ? `${athlete.fullName} · ${unitName}` : unitName || "VĐV mới"}
      title={athlete ? "Sửa hồ sơ VĐV" : "Thêm VĐV"}
      note="Ảnh 3×4 không thay cho ảnh giấy tờ."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" disabled={loading || failed} loading={save.isPending} onClick={submit}>
            {confirmDup ? "Vẫn lưu VĐV" : athlete ? "Lưu" : "Thêm VĐV"}
          </Button>
        </>
      }
    >
      {failed ? <ErrorState what="danh sách CLB hoặc VĐV" onRetry={() => {
        if (clubsQ.isError) clubsQ.refetch();
        if (athletesQ.isError) athletesQ.refetch();
      }} /> : loading ? <LoadingState label="Đang tải danh sách CLB và VĐV…" /> : (<>
      {confirmDup && (
        <Alert tone="warn">
          <b>Có thể trùng VĐV.</b> {unitName} đã có {dup.fullName} (ID {dup.id}, sinh {formatDate(dup.dob)}). Kiểm tra trước khi lưu tiếp.
        </Alert>
      )}
      <FormGrid>
        <Field label="CLB" required full error={unitError} help={athlete ? "Không đổi CLB của hồ sơ đã tạo." : undefined}>
          <Select
            value={unit === null ? "" : String(unit)}
            disabled={!!athlete || lockUnit}
            aria-invalid={unitError ? true : undefined}
            className={unitError ? "err" : undefined}
            onChange={(e) => {
              setUnit(e.target.value ? Number(e.target.value) : null);
              setDupShown(false);
            }}
            options={[{ value: "", label: "— Chọn CLB —" }, ...clubs.map((c) => ({ value: String(c.id), label: c.name }))]}
          />
        </Field>
        <Field label="Họ tên" required full error={nameError}>
          <Input invalid={!!nameError} value={f.fullName} onChange={(e) => set("fullName", e.target.value)} />
        </Field>
        <Field label="Ngày sinh" error={tried ? dobError : undefined}>
          <Input invalid={tried && !!dobError} type="date" max={todayIso()} value={f.dob ?? ""} onChange={(e) => set("dob", e.target.value || null)} />
        </Field>
        <Field label="Giới tính" as="div" help="Dùng để lọc nội dung được đăng ký.">
          <Segmented
            label="Giới tính"
            value={f.gender}
            onChange={(g) => set("gender", g)}
            options={[
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
            ]}
          />
        </Field>
        <Field label="CCCD" hint="không công khai" error={tried ? cccdError : undefined}>
          <Input invalid={tried && !!cccdError} className="mono" inputMode="numeric" maxLength={12} value={f.cccd} onChange={(e) => set("cccd", e.target.value)} />
        </Field>
        {athlete && (
          <Field label="Hoạt động" as="div">
            <Switch on={f.isActive} label={f.isActive ? "Đang hoạt động" : "Ngừng hoạt động"} onToggle={() => set("isActive", !f.isActive)} />
          </Field>
        )}
      </FormGrid>
      <div className="doc-grid">
        <Field label="Ảnh CCCD mặt trước" as="div">
          <ImageUpload kind="athlete_cccd" value={f.cccdFront} previewUrl={athlete && f.cccdFront === athlete.cccdFront ? athlete.cccdFrontView : undefined} onChange={(v) => set("cccdFront", v)} />
        </Field>
        <Field label="Ảnh CCCD mặt sau" as="div">
          <ImageUpload kind="athlete_cccd" value={f.cccdBack} previewUrl={athlete && f.cccdBack === athlete.cccdBack ? athlete.cccdBackView : undefined} onChange={(v) => set("cccdBack", v)} />
        </Field>
        <Field label="Ảnh 3×4" as="div">
          <ImageUpload kind="athlete_avatar" shape="r34" value={f.avatar} onChange={(v) => set("avatar", v)} />
        </Field>
      </div>
      </>)}
    </Modal>
  );
}
