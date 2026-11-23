"use client";

import { useToast } from "@/store/toast";
import { Icon } from "./Icon";
import { LinkButton } from "./Button";
import { cn } from "@/lib/cn";

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * Image picker box. `value` is an object URL / remote URL, or a non-URL marker meaning
 * "an image exists on the server" (shown as a striped placeholder).
 */
export function ImageUpload({ value, onChange, shape = "id", placeholder = "ĐÃ CÓ ẢNH" }: {
  value: string | null;
  onChange: (v: string | null) => void;
  shape?: "id" | "r34";
  placeholder?: string;
}) {
  const toast = useToast();
  const isUrl = !!value && /^(blob:|https?:|\/)/.test(value);
  return (
    <>
      <label className={cn("upload", shape)}>
        <input
          type="file"
          accept="image/png,image/jpeg"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            if (f.size > MAX_BYTES) return toast("Ảnh vượt quá 4 MB. Chọn ảnh PNG/JPG nhỏ hơn.", "err");
            onChange(URL.createObjectURL(f));
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element -- local object URLs */}
        {isUrl && <img src={value} alt="" />}
        {value && !isUrl && <div className="ph-doc">{placeholder}</div>}
        <Icon name="upload" />
        <span>Tải ảnh</span>
      </label>
      {value && <LinkButton onClick={() => onChange(null)}>Gỡ ảnh</LinkButton>}
    </>
  );
}

/** Read-only document box: striped placeholder when present, "Chưa có ảnh" otherwise. */
export function DocumentPreview({ present, label, shape = "id" }: { present: boolean; label: string; shape?: "id" | "r34" }) {
  return (
    <div className={cn("upload", shape)} style={{ cursor: "default" }}>
      {present ? <div className="ph-doc">{label}</div> : "Chưa có ảnh"}
    </div>
  );
}
