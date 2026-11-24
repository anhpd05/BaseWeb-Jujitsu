"use client";

import { useState } from "react";
import { Alert, Button, Field, ImageUpload, Input, Modal, Select, Switch, Textarea } from "@/components/ui";

export type SchemaField = {
  key: string;
  label: string;
  type?: "text" | "number" | "email" | "password" | "datetime-local" | "select" | "textarea" | "upload" | "switch";
  /** Plain strings are both value and label. */
  options?: (string | { value: string; label: string })[];
  /** Help text under the field. */
  hint?: string;
  required?: boolean;
  /** Số ký tự tối thiểu của trường text/email/password (kiểm khi đã có giá trị hoặc bắt buộc). */
  minLength?: number;
  value?: string | number | boolean | null;
};
type Values = Record<string, string | boolean | null>;

/** Generic form dialog built from a small field schema: fields come from a small schema; required fields are checked on submit. */
export function SchemaFormModal({
  title,
  fields,
  loading,
  onSubmit,
  onClose,
  eyebrow = "CMS",
  note = "Dữ liệu mẫu — chưa nối commerce/identity.",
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
  const errs = fields.flatMap((f) => {
    const value = String(v[f.key] ?? "");
    if (f.required && !value.trim()) return [`Nhập ${f.label.toLowerCase()}.`];
    if (f.minLength && value && value.length < f.minLength) return [`${f.label} tối thiểu ${f.minLength} ký tự.`];
    return [];
  });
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
          <Button variant="primary" loading={loading} onClick={() => (errs.length ? setTried(true) : onSubmit(v))}>
            {submitLabel}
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
      <div className="fgrid">
        {fields.map((f) => {
          const full = f.type === "textarea" || f.type === "upload";
          return (
            <Field
              key={f.key}
              label={f.label}
              required={f.required}
              full={full}
              as={f.type === "text" || f.type === "number" || f.type === "email" || f.type === "password" || f.type === "datetime-local" || f.type === "textarea" || !f.type ? "label" : "div"}
              hint={f.hint}
            >
              {(!f.type || f.type === "text" || f.type === "number" || f.type === "email" || f.type === "password" || f.type === "datetime-local") && (
                <Input type={f.type ?? "text"} value={(v[f.key] as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              )}
              {f.type === "textarea" && <Textarea style={{ height: 80, padding: 8 }} value={(v[f.key] as string) ?? ""} onChange={(e) => set(f.key, e.target.value)} />}
              {f.type === "select" && (
                <Select
                  value={(v[f.key] as string) ?? ""}
                  onChange={(e) => set(f.key, e.target.value)}
                  options={[{ value: "", label: "— Chọn —" }, ...(f.options ?? []).map((o) => (typeof o === "string" ? { value: o, label: o } : o))]}
                />
              )}
              {f.type === "switch" && <Switch on={!!v[f.key]} label="" onToggle={() => set(f.key, !v[f.key])} />}
              {f.type === "upload" && <ImageUpload value={(v[f.key] as string) ?? null} onChange={(x) => set(f.key, x)} />}
            </Field>
          );
        })}
      </div>
    </Modal>
  );
}
