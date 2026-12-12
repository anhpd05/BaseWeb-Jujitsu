"use client";

import { useState } from "react";
import { Button, Field, FormGrid, Input, Modal, Select, Switch } from "@/components/ui";
import type { BracketType, CategoryType, Gender } from "@/types/domain";
import type { CategorySummary, DisciplineSummary } from "@/api/competition/categories";
import { useUpdateCategory } from "../hooks";

const numOrNull = (s: string) => (s === "" ? null : +s);

/** Sửa tên, hạng cân, thể thức và các điều kiện đăng ký của nội dung. */
export function CategoryEditModal({ category: c, disciplines, onClose }: { category: CategorySummary; disciplines: DisciplineSummary[]; onClose: () => void }) {
  const update = useUpdateCategory();
  const [f, setF] = useState({
    name: c.name,
    disciplineId: String(c.disciplineId),
    weightClass: c.weightClass ?? "",
    gender: (c.gender ?? "ANY") as Gender | "ANY",
    type: c.type,
    bracketType: c.bracketType,
    max: c.maxParticipants ? String(c.maxParticipants) : "",
    ageMin: c.ageMin == null ? "" : String(c.ageMin),
    ageMax: c.ageMax == null ? "" : String(c.ageMax),
    isLocked: c.isLocked,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const [tried, setTried] = useState(false);
  const nameMissing = !f.name.trim();
  const submit = () => {
    if (nameMissing) return setTried(true);
    update.mutate(
      {
        id: c.id,
        input: {
          name: f.name,
          disciplineId: +f.disciplineId,
          weightClass: f.weightClass,
          gender: f.gender === "ANY" ? null : f.gender,
          type: f.type,
          bracketType: f.bracketType,
          maxParticipants: +f.max || null,
          ageMin: numOrNull(f.ageMin),
          ageMax: numOrNull(f.ageMax),
          isLocked: f.isLocked,
        },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={c.name}
      title="Sửa nội dung"
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={update.isPending} onClick={submit}>
            Lưu nội dung
          </Button>
        </>
      }
    >
      <FormGrid>
        <Field label="Tên hiển thị" required full error={tried && nameMissing ? "Nhập tên hiển thị." : undefined}>
          <Input invalid={tried && nameMissing} value={f.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Loại hình">
          <Select value={f.disciplineId} onChange={(e) => set("disciplineId", e.target.value)} options={disciplines.map((d) => ({ value: String(d.id), label: d.name }))} />
        </Field>
        <Field label="Mã hạng cân">
          <Input value={f.weightClass} onChange={(e) => set("weightClass", e.target.value)} placeholder="VD: 62 hoặc +94" />
        </Field>
        <Field label="Giới tính">
          <Select
            value={f.gender}
            onChange={(e) => set("gender", e.target.value as Gender | "ANY")}
            options={[
              { value: "M", label: "Nam" },
              { value: "F", label: "Nữ" },
              { value: "ANY", label: "Không giới hạn giới tính" },
            ]}
          />
        </Field>
        <Field label="Cá nhân / đội">
          <Select
            value={f.type}
            onChange={(e) => set("type", e.target.value as CategoryType)}
            options={[
              { value: "INDIVIDUAL", label: "Cá nhân" },
              { value: "TEAM", label: "Đội" },
            ]}
          />
        </Field>
        <Field label="Thể thức">
          <Select
            value={f.bracketType}
            onChange={(e) => set("bracketType", e.target.value as BracketType)}
            options={[
              { value: "SINGLE_ELIMINATION", label: "Loại trực tiếp" },
              { value: "ROUND_ROBIN", label: "Vòng tròn" },
            ]}
          />
        </Field>
        <Field label="Giới hạn VĐV (sức chứa)">
          <Input type="number" value={f.max} onChange={(e) => set("max", e.target.value)} />
        </Field>
        <Field label="Tuổi từ">
          <Input type="number" value={f.ageMin} onChange={(e) => set("ageMin", e.target.value)} placeholder="Bỏ trống: không giới hạn" />
        </Field>
        <Field label="Tuổi đến">
          <Input type="number" value={f.ageMax} onChange={(e) => set("ageMax", e.target.value)} placeholder="Bỏ trống: không giới hạn" />
        </Field>
        <div className="full">
          <Switch on={f.isLocked} label="Khóa đăng ký nội dung này" onToggle={() => set("isLocked", !f.isLocked)} />
        </div>
      </FormGrid>
    </Modal>
  );
}
