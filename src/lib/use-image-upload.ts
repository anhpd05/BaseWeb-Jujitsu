"use client";

import { useCallback, useState } from "react";
import { DEFAULT_MAX_IMAGE_BYTES, IMAGE_ACCEPT, uploadImage, type UploadKind } from "@/api/competition/uploads";
import { ApiError } from "@/lib/http";
import { useToast } from "@/store/toast";

/** Hook tải một ảnh lên Cloudinary: `pick(file)` kiểm loại + dung lượng, tải lên rồi trả URL (null nếu lỗi, đã hiện toast).
 * `busy` bật trong lúc đang tải để khóa ô chọn file. */
export function useImageUpload(kind: UploadKind) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = useCallback(
    async (file: File): Promise<string | null> => {
      if (!IMAGE_ACCEPT.split(",").includes(file.type)) {
        toast("Chỉ nhận ảnh PNG, JPG hoặc WebP.", "err");
        return null;
      }
      if (file.size > DEFAULT_MAX_IMAGE_BYTES) {
        toast("Ảnh vượt quá 4 MB. Chọn ảnh nhỏ hơn.", "err");
        return null;
      }
      setBusy(true);
      try {
        return await uploadImage(file, kind);
      } catch (error) {
        toast(error instanceof ApiError ? error.message : "Không tải được ảnh lên. Thử lại sau.", "err");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [kind, toast],
  );
  return { pick, busy };
}
