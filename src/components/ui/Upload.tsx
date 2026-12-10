"use client";

import { IMAGE_ACCEPT, type UploadKind } from "@/api/competition/uploads";
import { useImageUpload } from "@/lib/use-image-upload";
import { Icon } from "./Icon";
import { IconButton, LinkButton } from "./Button";
import { cn } from "@/lib/cn";

/**
 * Ô chọn ảnh: chọn file là tải ngay lên Cloudinary (thư mục theo `kind`) và `onChange` nhận URL https của ảnh;
 * "Gỡ ảnh" trả null. `value` là URL ảnh, hoặc chuỗi không phải URL nghĩa là server đã có ảnh (hiện khung sọc).
 */
export function ImageUpload({ value, onChange, kind, shape = "id", placeholder = "ĐÃ CÓ ẢNH" }: {
  value: string | null;
  onChange: (v: string | null) => void;
  kind: UploadKind;
  shape?: "id" | "r34" | "sq";
  placeholder?: string;
}) {
  const { pick, busy } = useImageUpload(kind);
  const isUrl = !!value && /^(blob:|https?:|\/)/.test(value);
  return (
    <>
      <label className={cn("upload", shape)} aria-busy={busy}>
        <input
          type="file"
          accept={IMAGE_ACCEPT}
          disabled={busy}
          onChange={async (e) => {
            const input = e.currentTarget;
            const f = input.files?.[0];
            if (!f) return;
            const url = await pick(f);
            input.value = ""; // chọn lại đúng file cũ (sau khi gỡ) vẫn kích hoạt onChange
            if (url) onChange(url);
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cloudinary, không qua next/image */}
        {isUrl && <img src={value} alt="" />}
        {value && !isUrl && <div className="ph-doc">{placeholder}</div>}
        <Icon name="upload" />
        <span>{busy ? "Đang tải lên…" : "Tải ảnh"}</span>
      </label>
      {value && <LinkButton onClick={() => onChange(null)}>Gỡ ảnh</LinkButton>}
    </>
  );
}

/** Bộ ảnh (tối đa `max`): mỗi ảnh hiện ô xem trước có nút bỏ, ô cuối để tải thêm ảnh lên Cloudinary; `onChange` nhận danh sách URL mới. */
export function ImageGallery({ value, onChange, kind, max }: {
  value: string[];
  onChange: (v: string[]) => void;
  kind: UploadKind;
  max: number;
}) {
  const { pick, busy } = useImageUpload(kind);
  return (
    <div className="gal">
      {value.map((url, i) => (
        <div key={`${url}-${i}`} className="gal-item">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cloudinary, không qua next/image */}
          <img src={url} alt={`Ảnh ${i + 1}`} />
          <IconButton icon="xl" label={`Bỏ ảnh ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      {value.length < max && (
        <label className="upload" aria-busy={busy}>
          <input
            type="file"
            accept={IMAGE_ACCEPT}
            disabled={busy}
            aria-label="Thêm ảnh"
            onChange={async (e) => {
              const input = e.currentTarget;
              const f = input.files?.[0];
              if (!f) return;
              const url = await pick(f);
              input.value = "";
              if (url) onChange([...value, url]);
            }}
          />
          <Icon name="upload" />
          <span>{busy ? "Đang tải lên…" : "Thêm ảnh"}</span>
        </label>
      )}
    </div>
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
