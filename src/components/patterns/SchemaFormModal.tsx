"use client";

import { useState } from "react";
import type { UploadKind } from "@/api/competition/uploads";
import { Alert, Button, Field, ImageUpload, ImageGallery, Input, Modal, Select, Switch, Textarea } from "@/components/ui";

export type SchemaField = {
  key: string;
  label: string;
  type?: "text" | "number" | "email" | "password" | "datetime-local" | "select" | "textarea" | "upload" | "images" | "switch";
  /** Plain strings are both value and label. */
  options?: (string | { value: string; label: string })[];
  /** Loại ảnh (thư mục Cloudinary) của type "upload" và "images". */
  uploadKind?: UploadKind;
  /** Khung ô ảnh của type "upload": id (ngang, mặc định), r34 (ảnh chân dung 3x4), sq (vuông). */
  uploadShape?: "id" | "r34" | "sq";
  /** Số ảnh tối đa của type "images" (giá trị là các URL nối bằng dòng mới). */
  max?: number;
  /** Help text under the field. */
  hint?: string;
  required?: boolean;
  /** Số ký tự tối thiểu của trường text/email/password (kiểm khi đã có giá trị hoặc bắt buộc). */
  minLength?: number;
  /** Giá trị nhỏ nhất của trường number (kiểm khi đã nhập). */
  min?: number;
  value?: string | number | boolean | null;
};
type Values = Record<string, string | boolean | null>;

/** Generic form dialog built from a small field schema; required / minLength / min are checked on submit and shown under each field. */
export function SchemaFormModal({
  title,
  fields,
  loading,
  onSubmit,
  onClose,
  eyebrow,
  note,
  submitLabel = "Lưu",
}: {
  title: string;
  eyebrow?: string;
  note?: string;
  submitLabel?: string;
  fields: SchemaField[];
  loading?: boolean;
  /** Receives the raw values (strings/booleans/image URL); the caller parses numbers. */
  onSubmit: (v: Values) => void;
  onClose: () => void;
}) {
  const [v, setV] = useState<Values>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.type === "switch" ? !!f.value : f.type === "upload" ? ((f.value as string) ?? null) : f.value == null ? "" : String(f.value)])),
  );
  const [tried, setTried] = useState(false);
  const errs: Record<string, string> = {};
  for (const f of fields) {
    const value = String(v[f.key] ?? "");
    if (f.required && !value.trim()) errs[f.key] = f.type === "select" ? `Chọn ${f.label.toLowerCase()}.` : `Nhập ${f.label.toLowerCase()}.`;
    else if (f.minLength && value && value.length < f.minLength) errs[f.key] = `Tối thiểu ${f.minLength} ký tự.`;
    else if (f.type === "number" && value.trim()) {
      if (!Number.isFinite(Number(value))) errs[f.key] = "Nhập một số.";
      else if (f.min != null && Number(value) < f.min) errs[f.key] = `Không nhỏ hơn ${f.min}.`;
    }
  }
  const errCount = Object.keys(errs).length;
  const set = (k: string, x: string | boolean | null) => setV((p) => ({ ...p, [k]: x }));

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={eyebrow}
      title={title}
      note={note}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={loading} onClick={() => (errCount ? setTried(true) : onSubmit(v))}>
            {submitLabel}
          </Button>
        </>
      }
    >
      {tried && errCount > 0 && <Alert tone="err">Còn {errCount} ô chưa hợp lệ — xem các ô báo đỏ bên dưới.</Alert>}
      <div className="fgrid">
        {fields.map((f) => {
          const full = f.type === "textarea" || f.type === "upload" || f.type === "images";
          return (
            <Field
              key={f.key}
              label={f.label}
              required={f.required}
              full={full}
              as={f.type === "text" || f.type === "number" || f.type === "email" || f.type === "password" || f.type === "datetime-local" || f.type === "textarea" || !f.type ? "label" : "div"}
              hint={f.hint}
              error={tried ? errs[f.key] : undefined}
            >
              {(!f.type || f.type === "text" || f.type === "number" || f.type === "email" || f.type === "password" || f.type === "datetime-local") && (
                <Input type={f.type ?? "text"} min={f.min} invalid={tried && !!errs[f.key]} aria-invalid={tried && !!errs[f.key]} value={(v[f.key] as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              )}
              {f.type === "textarea" && <Textarea className="adm-textarea" value={(v[f.key] as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />}

              {f.type === "select" && (
                <Select
                  aria-label={f.label}
                  aria-invalid={tried && !!errs[f.key]}
                  value={(v[f.key] as string) ?? ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  options={[{ value: "", label: "— Chọn —" }, ...(f.options ?? []).map((o) => (typeof o === "string" ? { value: o, label: o } : o))]}
                />
              )}
              {f.type === "switch" && <Switch on={!!v[f.key]} label="" aria-label={f.label} onToggle={() => set(f.key, !v[f.key])} />}
              {f.type === "images" && (
                <ImageGallery
                  kind={f.uploadKind ?? "product"}
                  max={f.max ?? 10}
                  value={((v[f.key] as string) ?? "").split(/\r?\n/).filter(Boolean)}
                  onChange={(urls) => set(f.key, urls.join("\n"))}
                />
              )}
              {f.type === "upload" && <ImageUpload kind={f.uploadKind ?? "product"} shape={f.uploadShape} value={(v[f.key] as string) ?? null} onChange={(x) => set(f.key, x)} />}
            </Field>
          );
        })}
      </div>
    </Modal>
  );
}
