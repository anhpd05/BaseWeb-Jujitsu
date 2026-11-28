<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI của dự án (VIMMA · Jujitsu MMA)

Giao diện theo theme Đại hội Thể thao toàn quốc lần thứ X - 2026: nền navy, dải 6 màu, góc vuông, Barlow Condensed in hoa, đỏ `--red` làm điểm nhấn.
Trước khi sửa giao diện, đọc:

- `docs/ui-rules.md` — bố cục trang, chọn component, quy tắc cứng, checklist.
- `docs/design-tokens.md` — token màu, chữ, viền và khi nào dùng token nào. Giá trị nằm ở `src/styles/tokens-dai-hoi.css`.

Bắt buộc:

- Màu, font chỉ qua token (`var(--…)`); không mã hex / `rgb()` trong TSX, không hex trong CSS ngoài file token (`tokens-dai-hoi.css`); không bo góc.
- Dùng component trong `@/components/ui` và class trong `src/styles/design.css` trước khi tạo mới.
- Giữ CSS gọn: dùng lại class/token trước; thêm thì thêm ngắn; style riêng một màn thì tạo `src/styles/<màn>.css` thay vì
  đổ vào `design.css`; rút gọn phải giữ nguyên giao diện (so ảnh 3 viewport). Chi tiết: `docs/ui-rules.md` mục 2.
- Tương phản AA: chữ màu nhỏ dùng token `*Tx` (`--redTx`, `--amberTx`…), nền đỏ có chữ trắng dùng `--redSolid`, không
  dùng `--ghost` cho chữ; mỗi màn một `<h1>`; vùng bấm ≥24px. Bảng chọn token: `docs/ui-rules.md` mục "Tương phản".
- Màn theme Đại hội X: logo, icon Jujitsu, huy chương vàng/bạc/đồng đã cắt sẵn, lấy qua `src/lib/dai-hoi-assets.ts`; màn
  có huy chương hay header công khai thì dùng ảnh này, không vẽ lại. Danh mục, chỗ nên dùng: `docs/design-tokens.md` mục
  "Ảnh bộ nhận diện".
- Trang nội bộ: `PageHeader` → (một `SignatureBand`) → `.toolbar` (Tabs + tìm kiếm) → `.panel`.
- Chạy `npm run lint` (tsc + `scripts/check-ui.mjs`) và sửa hết lỗi trước khi coi việc là xong.
- Không thêm nghiệp vụ mà README đã loại khỏi phạm vi. Màn mới đi qua API (`src/api/…`) + mock backend (`src/mocks/…`), mọi nút phải làm việc thật — xem nhánh PRO làm mẫu.
- Modifier class đặt dạng `is-…` để không trùng class component (luật X1).
- Khu hoặc route mới (folder có `layout.tsx` riêng, vd. `app/btc/(native)/`): thêm `loading.tsx` và `error.tsx` cùng lúc;
  đường dẫn sai rơi vào `app/not-found.tsx`. Chi tiết: `docs/ui-rules.md` mục 2.
- Khu nội bộ mới thì khai `AREA_ROLES` (`"ANY_ADMIN"` nếu mọi tài khoản nội bộ được vào, màn bên trong lọc theo quyền) và
  thêm đường dẫn vào `matcher` của `src/proxy.ts`. Màn cần quyền thì khai `perm` ở mục NAV (`src/lib/navigation.ts`);
  nút cần quyền bọc `<Access perm=... hide>` (`src/components/layout/Access.tsx`).

## Code TypeScript: đặt tên và comment

Áp dụng cho code mới và code đang sửa; không sửa hàng loạt file cũ chỉ để đổi tên hay dịch comment.

- **Interface có tiền tố `I`** + PascalCase: `IEventSummary`, `ISessionUser`, `IMatCard`. `type`, `class`, enum, component
  React không thêm `I` (`EventStatus`, `ApiError`, `EventsView`). Đổi tên interface đang dùng thì sửa hết chỗ import
  trong cùng commit.
- **Comment tiếng Việt tóm tắt ngay trên** mỗi hàm, hook, component, interface, `type`, store và hằng export: 1–2 dòng
  nói nó làm gì, nhận gì, trả gì, khi nào báo lỗi. Không chép lại tên. Ví dụ:
  `// Lấy danh sách giải của BTC; lỗi mạng thì TanStack Query tự thử lại tối đa 2 lần`.
- Comment trong thân hàm tối đa 2–3 dòng, chỉ nói **vì sao** (không kể lại code làm gì).
- Thuật ngữ kỹ thuật, tên file, tên hàm, mã lỗi giữ tiếng Anh (`refresh token`, `queryKey`, `NEXT_PUBLIC_REAL_SERVICES`).
