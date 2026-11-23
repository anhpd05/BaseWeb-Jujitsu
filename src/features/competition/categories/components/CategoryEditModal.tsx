"use client";

import { useState } from "react";
import { Button, Field, FormGrid, Input, Modal, Select } from "@/components/ui";
import { useToast } from "@/store/toast";
import type { BracketType, CategoryType, Gender } from "@/types/domain";
import type { CategorySummary, DisciplineSummary } from "@/api/competition/categories";
import { useUpdateCategory } from "../hooks";

const numOrNull = (s: string) => (s === "" ? null : +s);

export function CategoryEditModal({ category: c, disciplines, onClose }: { category: CategorySummary; disciplines: DisciplineSummary[]; onClose: () => void }) {
  const toast = useToast();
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

  const submit = () => {
    if (!f.name.trim()) return toast("Tên hiển thị không được trống.", "err");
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
      eyebrow={`Sửa nội dung · ${c.code}`}
      title={f.name}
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
        <Field label="Tên hiển thị" required full>
          <Input value={f.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Loại hình" as="div">
          <Select value={f.disciplineId} onChange={(e) => set("disciplineId", e.target.value)} options={disciplines.map((d) => ({ value: String(d.id), label: d.name }))} />
        </Field>
        <Field label="Mã hạng cân">
          <Input value={f.weightClass} onChange={(e) => set("weightClass", e.target.value)} placeholder="VD: 62 hoặc +94" />
        </Field>
        <Field label="Giới tính" as="div">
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
        <Field label="Cá nhân / đội" as="div">
          <Select
            value={f.type}
            onChange={(e) => set("type", e.target.value as CategoryType)}
            options={[
              { value: "INDIVIDUAL", label: "Cá nhân" },
              { value: "TEAM", label: "Đội" },
            ]}
          />
        </Field>
        <Field label="Thể thức" as="div">
          <Select
            value={f.bracketType}
            onChange={(e) => set("bracketType", e.target.value as BracketType)}
            options={[
              { value: "SINGLE_ELIMINATION", label: "Loại trực tiếp (SINGLE_ELIMINATION)" },
              { value: "ROUND_ROBIN", label: "Vòng tròn (ROUND_ROBIN)" },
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
        <label className="check full">
          <input type="checkbox" checked={f.isLocked} onChange={(e) => set("isLocked", e.target.checked)} />
          Khóa đăng ký nội dung này
        </label>
      </FormGrid>
    </Modal>
  );
}
