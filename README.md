# ViMMA Web (Next.js)

Giao diện hệ thống thi đấu Jujitsu, dựng từ `../VIMMA_Jujitsu_UI_Final_v1` (5 vai trò, 48 màn, 62 modal).
Next.js App Router, TypeScript, TanStack Query, Zustand. Dữ liệu hiện là dữ liệu mẫu trong bộ nhớ, chưa có API.

```bash
npm install
npm run dev      # http://localhost:3000  (tự chuyển tới /login)
npm run build
npm run lint     # tsc --noEmit
```

## Trạng thái

Toàn bộ 5 vai trò đã dựng trên kiến trúc feature + design system (không còn mã prototype sinh tự động).
Giao diện khớp ảnh thiết kế 1440×900 (lệch điểm ảnh thường < 1%).

## Kiến trúc

```
src/
├── app/                      # Chỉ routing + layout. Page mỏng, chỉ ghép component của feature
│   ├── layout.tsx            # Font, Providers
│   ├── login/ lich-thi-dau/ ket-qua/          # đăng nhập, trang công khai
│   ├── btc/(native)/…        # Ban tổ chức (AppShell)
│   ├── clb/(native)/…        # Câu lạc bộ (AppShell + đổi mật khẩu)
│   ├── headjudge/(native)/…  # Trọng tài chính: màn có shell
│   ├── headjudge/(full)/…    # màn toàn màn hình: trình chiếu 1–3, tablet, observer
│   ├── judge/(full)/…        # Giám định: ghép trận, bảng chấm (toàn màn hình)
│   └── admin/(native)/…      # Admin CMS (legacy)
│
├── components/
│   ├── ui/                   # DESIGN SYSTEM — không chứa nghiệp vụ, chỉ nhận props
│   └── layout/               # AppShell, Rail (thanh bên), Topbar
│
├── features/                 # Nghiệp vụ, mỗi thư mục tự chứa
│   ├── events/ categories/ registration/ dashboard/   # giải, nội dung, hồ sơ đăng ký (BTC + CLB), tổng quan
│   ├── clubs/ announcements/ brackets/ matches/       # đơn vị, thông báo, sơ đồ, trận
│   ├── schedule/ weigh-in/ results/ referees/         # lịch sàn, cân, kết quả, trọng tài + phân công
│   ├── docs/                 # sitemap bàn giao
│   ├── athletes/ club-portal/                         # VĐV của CLB; dashboard, giải, thông báo, bảng đấu của CLB
│   ├── public-site/          # lịch + kết quả công khai theo ?eventId
│   ├── live-scoring/         # vận hành sàn: store realtime (đồng hồ, giám định, điểm), bàn điều khiển, trình chiếu
│   ├── judge-board/          # giám định: ghép PIN, bảng chấm
│   ├── auth/                 # đăng nhập, đổi mật khẩu
│   └── cms/                  # CMS/PRO/thương mại (admin)
│
├── lib/                      # format ngày/tên, http client, mock-db, navigation, session, cn
├── types/domain.ts           # Kiểu domain (Event, Category, Athlete, Registration, Match…)
├── mocks/                    # Backend giả: seed.ts (dữ liệu), engine.ts (luật thi đấu), weigh, referees, cms
└── styles/                   # tokens.css (màu, font), design.css (CSS thiết kế), hover.css
```

### Cấu trúc một feature

```
features/registration/
├── api.ts          # Gọi "backend". Định nghĩa DTO (hợp đồng API). Hiện đọc mock-db
├── model.ts        # Hàm thuần: DTO → dữ liệu hiển thị (cảnh báo, nhãn, định dạng). Dễ test
├── filters.ts      # Logic lọc thuần
├── hooks.ts        # TanStack Query: useRegistrations, useRegistrationActions (toast + refetch)
├── components/     # ApprovalView, ReviewModal, RemoveModal, …
└── index.ts        # Public API — nơi duy nhất feature khác được import
```

### Quy tắc phụ thuộc

- `app/` → `features/*` (qua `index.ts`) → `components/ui`, `lib`, `types`.
- `components/ui` không import `features`, không gọi API.
- Feature dùng feature khác chỉ qua `index.ts` của nó (ví dụ dashboard dùng `PendingRegistrationsCard` của registration).
- UI không import `mocks/` hay `lib/mock-db` trực tiếp; chỉ `api.ts` được làm việc đó.

### Dữ liệu và state

- **Dữ liệu server**: TanStack Query. Key theo feature (`registrationKeys`, `categoryKeys`…). Mutation xong thì invalidate các query liên quan.
- **State toàn cục giao diện**: Zustand (`features/events/store.ts`: giải đang làm việc).
- **State cục bộ** (bộ lọc, modal đang mở, trang): `useState` trong component.
- Mọi `api.ts` dùng **chung một bộ dữ liệu** (`lib/mock-db.ts`, riêng CMS là `mocks/cms.ts`), nên thao tác ở màn này hiện đúng ở màn khác. Hàm đọc của api trả về bản sao để React Query nhận ra thay đổi.
- **Live scoring** (đồng hồ, giám định, điểm từng hiệp) là store Zustand `features/live-scoring/store.ts` đóng vai kênh realtime; khi có backend thì thay bằng WebSocket/SSE với cùng các action. Tải lại trang sẽ về trạng thái ban đầu.

### Nối API thật

Chỉ sửa thân các hàm trong `features/*/api.ts`, dùng `http()` trong `lib/http.ts` (đặt `NEXT_PUBLIC_API_URL`).
Giữ nguyên kiểu DTO trả về thì component và hook không phải đổi. Khi xong thì xóa `mocks/` và `lib/mock-db.ts`.

## Design system (`components/ui`)

| Component | Dùng cho |
|---|---|
| `Button`, `IconButton`, `LinkButton` | Nút (variant: default, primary, dark, ok, danger, ghost; `fill`, `size`, `icon`, `loading`) |
| `Badge`, `WarnChip`, `Tag` | Trạng thái, cảnh báo, nhãn hạng cân |
| `Card`, `CardHeader`, `CardBody`, `CardFooter` | Khối nội dung |
| `PageHeader` | Tiêu đề màn (tem đỏ, eyebrow, H1, phụ đề, nút) |
| `SignatureBand`, `Belt`, `Stamp` | Dải tối dưới tiêu đề mỗi màn |
| `KpiStrip` | Hàng chỉ số |
| `Table`, `Tr`, `PersonCell`, `CategoryCell` | Bảng |
| `Pager`, `usePagination` | Phân trang phía client |
| `Field`, `FormGrid`, `Input`, `Textarea`, `Select`, `SearchInput`, `Segmented`, `FilterBar`, `FilterItem` | Form và bộ lọc |
| `Tabs` | Tab có đếm số |
| `Modal` | Hộp thoại (Esc / bấm nền để đóng) |
| `Alert`, `EmptyState`, `KeyValue`, `Help` | Thông báo, trạng thái rỗng, danh sách khóa–giá trị |
| `ToastProvider`, `useToast` | Thông báo nổi |
| `ImageUpload`, `DocumentPreview` | Ảnh CCCD, ảnh 3×4 |
| `Icon` | 54 icon của thiết kế (`components/ui/icons.ts`) |

## Thêm một màn mới

1. Tạo hoặc mở feature trong `src/features/`: `api.ts` (DTO + endpoint, ghi chú `// GET /...`), `model.ts`, `hooks.ts`, `components/<Màn>View.tsx`. Chỉ dùng `components/ui`; thiếu thì thêm component vào design system.
2. Tạo `src/app/<vai trò>/(native)/<màn>/page.tsx` (page mỏng) và thêm nav vào `NAV` trong `src/lib/navigation.ts`. Màn toàn màn hình đặt trong nhóm `(full)` (không có AppShell).
3. Màn con (chi tiết, tạo/sửa) thêm regex tiêu đề vào `SUB_PAGES`; nếu cần giữ mục cha sáng trên thanh bên thì thêm vào `NAV_PARENT`.
4. So ảnh chụp với `../VIMMA_Jujitsu_UI_Final_v1/screenshots/desktop` ở khổ 1440×900.

## URL

| URL | Màn |
|---|---|
| `/login` | Đăng nhập (chọn vai trò, không cần mật khẩu) |
| `/btc/<màn>`, `/clb/<màn>`, `/headjudge/<màn>`, `/judge/<màn>`, `/admin/<màn>` | Các vai trò (khóa màn lấy từ `NAV` trong `src/lib/navigation.ts`) |
| `/lich-thi-dau?eventId=…`, `/ket-qua?eventId=…` | Trang công khai. Lịch không có `eventId` hiển thị dữ liệu demo; kết quả bắt buộc có `eventId` |

URL không có trong cây `src/app` trả về 404. Vào thẳng URL là vào luôn màn đó, chưa có đăng nhập thật (`lib/session.ts` cố định tài khoản CLB demo).

## Còn thiếu

- Chưa có API, đăng nhập thật, phân quyền; mọi `api.ts` đang đọc dữ liệu mẫu trong bộ nhớ.
- Chưa có unit test (nên bắt đầu với các file `model.ts` và `filters.ts`, đều là hàm thuần).
- Luật Jujitsu chưa chốt: engine chấm điểm đang là engine MMA (xem trang Sitemap › "Chưa chốt nghiệp vụ").
- Ảnh võ sĩ ném ngã (`vo-si-nem-nga-tach-nen.png`) chưa copy vì README thiết kế ghi cần kiểm tra quyền sử dụng.
