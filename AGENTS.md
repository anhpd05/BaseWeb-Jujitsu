<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI của dự án (VIMMA · Jujitsu MMA)

Giao diện theo file thiết kế `VIMMA-Jujitsu-MMA-Full.html`: nền tối, góc vuông, Barlow Condensed in nghiêng, đỏ `--red` làm điểm nhấn.
Trước khi sửa giao diện, đọc:

- `docs/ui-rules.md` — bố cục trang, chọn component, quy tắc cứng, checklist.
- `docs/design-tokens.md` — token màu, chữ, viền và khi nào dùng token nào. Giá trị nằm ở `src/styles/tokens.css`.

Bắt buộc:

- Màu, font chỉ qua token (`var(--…)`); không mã hex / `rgb()` trong TSX, không hex trong CSS ngoài `tokens.css`; không bo góc.
- Dùng component trong `@/components/ui` và class trong `src/styles/design.css` trước khi tạo mới.
- Trang nội bộ: `PageHeader` → (một `SignatureBand`) → `.toolbar` (Tabs + tìm kiếm) → `.panel`.
- Chạy `npm run lint` (tsc + `scripts/check-ui.mjs`) và sửa hết lỗi trước khi coi việc là xong.
- Không thêm nghiệp vụ mà README đã loại khỏi phạm vi. Màn mới đi qua API (`src/api/…`) + mock backend (`src/mocks/…`), mọi nút phải làm việc thật — xem nhánh PRO làm mẫu.
- Modifier class đặt dạng `is-…` để không trùng class component (luật X1).
