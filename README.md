# ViMMA Web (Next.js)

Giao diện hệ thống thi đấu Jujitsu, dựng từ `../VIMMA_Jujitsu_UI_Final_v1`, đã thu gọn phạm vi theo
`../Docs/thay-doi-quan-trong/quyet-dinh-thu-gon-business-va-dong-bo-ui-2026-10-19.md`.
Next.js App Router, TypeScript, TanStack Query, Zustand. Dữ liệu hiện là dữ liệu mẫu trong bộ nhớ, chưa có API.

```bash
npm install
npm run dev      # http://localhost:3000  (tự chuyển tới /login)
npm run build
npm run lint     # tsc --noEmit + kiểm tra quy tắc UI
npm run lint:ui  # chỉ kiểm tra quy tắc UI
```

## Giao diện

Theo file thiết kế `VIMMA-Jujitsu-MMA-Full.html` (nền tối, góc vuông, Barlow Condensed). Trước khi làm giao diện đọc
[`docs/ui-rules.md`](docs/ui-rules.md) và [`docs/design-tokens.md`](docs/design-tokens.md). `npm run lint` kiểm tra cả
quy tắc UI (màu/font/bo góc chỉ qua token) bằng `scripts/check-ui.mjs`.

## Trạng thái

4 vai trò dựng trên kiến trúc feature + design system: Ban tổ chức, Quản trị hệ thống, Trọng tài chính, Giám định.

Phạm vi đã thu gọn:

- **Không có tài khoản CLB/HLV/VĐV.** BTC nhập hồ sơ CLB, VĐV và đăng ký thi đấu thay CLB
  (`/btc/athletes`, `/btc/register`); đăng ký vào `PENDING`, BTC xác nhận ở `/btc/approval` → `CONFIRMED`.
  CLB vẫn là dữ liệu (đơn vị của VĐV, tổng sắp huy chương theo CLB). Lịch, bảng đấu, kết quả xem ở trang công khai
  (`/lich-thi-dau`, `/bang-dau`, `/ket-qua`).
- **Nhánh PRO chỉ ở Admin CMS** (theo file thiết kế VIMMA, 2026-11): hệ thống giải (league), event PRO đơn ngày với
  thẻ đấu, võ sĩ PRO, bảng xếp hạng — dịch vụ competition, hiện là mock (`src/mocks/competition/pro.ts`). Giải phong
  trào vẫn là một mô hình: giải → ngày thi đấu → thảm → trận; bàn trọng tài và bảng giám định không có công tắc TTTC/PRO.
- **Hai khu nội bộ, chung tài khoản nội bộ**, chuyển khu ở thanh bên:
  - `/btc`: tổ chức giải (giải, hạng cân, CLB, VĐV, nhập/xác nhận đăng ký, khóa danh sách, sơ đồ) và
    vận hành thi đấu (lịch, cân, trận, hồ sơ trọng tài, trọng tài của giải, phân công, kết quả).
  - `/admin`: thương mại (đơn hàng, sản phẩm), nội dung (thông báo theo giải, video gắn giải/trận/VĐV), hệ thống (tài khoản nội bộ, vai trò).
- **Vai trò & quyền** theo Docs: `SUPER_ADMIN`, `ADMIN` (BTC), `STAFF`, `HEAD_REFEREE`, `FAN`; quyền nhóm theo service
  sở hữu (identity, competition, scoring, commerce), mỗi quyền là một endpoint.
- **Thương mại:** đơn shop theo saga 2 của Docs: `PENDING_PAYMENT` → `PAID` (IPN VNPay thành công) hoặc → `CANCELLED`
  (IPN lỗi / hết hạn giữ hàng 10 phút). Commerce chuyển mọi trạng thái; CMS chỉ xem. Màn mua vé/mua hàng của fan
  chưa có trong repo này; phân công CMS / Fan App và hình thức demo chưa chốt.

## Kiến trúc

```
src/
├── app/                      # Chỉ routing + layout. Page mỏng, chỉ ghép component của feature
│   ├── layout.tsx            # Font, Providers
│   ├── login/ lich-thi-dau/ ket-qua/          # đăng nhập, trang công khai
│   ├── btc/(native)/…        # Ban tổ chức: tổ chức giải + vận hành thi đấu (AppShell)
│   ├── headjudge/(native)/…  # Trọng tài chính: màn có shell
│   ├── headjudge/(full)/…    # màn toàn màn hình: trình chiếu 1–3, tablet, observer
│   ├── judge/(full)/…        # Giám định: ghép trận, bảng chấm (toàn màn hình)
│   └── admin/(native)/…      # Quản trị hệ thống: thương mại, nội dung, hệ thống
│
├── components/
│   ├── ui/                   # DESIGN SYSTEM — không chứa nghiệp vụ, chỉ nhận props
│   └── layout/               # AppShell, Rail (thanh bên), Topbar
│
├── features/                 # Nghiệp vụ, mỗi thư mục tự chứa
│   ├── events/ categories/ registration/ dashboard/   # giải, nội dung, nhập + xác nhận đăng ký, tổng quan
│   ├── clubs/ athletes/ announcements/                # CLB (dữ liệu, không tài khoản), VĐV mọi CLB, thông báo của giải
│   ├── brackets/ matches/ schedule/ weigh-in/         # sơ đồ, trận, lịch sàn, cân
│   ├── results/ referees/                             # kết quả, hồ sơ trọng tài + trọng tài của giải + phân công
│   ├── docs/                 # sitemap bàn giao
│   ├── public-site/          # lịch + kết quả công khai theo ?eventId
│   ├── live-scoring/         # vận hành sàn: store realtime (đồng hồ, giám định, điểm), bàn điều khiển, trình chiếu
│   ├── judge-board/          # giám định: ghép PIN, bảng chấm
│   ├── auth/                 # đăng nhập, đổi mật khẩu tài khoản nội bộ
│   └── cms/                  # khu admin: sản phẩm, đơn hàng, video, tài khoản, vai trò
│
├── lib/                      # format ngày/tên, http client, mock-db, navigation, cn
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
| `/btc/<màn>`, `/admin/<màn>`, `/headjudge/<màn>`, `/judge/<màn>` | Các vai trò (khóa màn lấy từ `NAV` trong `src/lib/navigation.ts`) |
| `/lich-thi-dau?eventId=…`, `/bang-dau?eventId=…&cat=…`, `/ket-qua?eventId=…` | Trang công khai. Lịch không có `eventId` hiển thị dữ liệu demo; bảng đấu (chỉ sơ đồ đã công bố) và kết quả bắt buộc có `eventId`. Giải bật “ẩn khỏi trang công khai” không hiện ở bảng đấu/kết quả |

URL không có trong cây `src/app` trả về 404. Vào thẳng URL là vào luôn màn đó, chưa có đăng nhập thật.

## Còn thiếu

- Chưa có API, đăng nhập thật, phân quyền; mọi `api.ts` đang đọc dữ liệu mẫu trong bộ nhớ.
- Chưa có unit test (nên bắt đầu với các file `model.ts` và `filters.ts`, đều là hàm thuần).
- Luật Jujitsu chưa chốt: engine chấm điểm đang là engine MMA (xem trang Sitemap › "Chưa chốt nghiệp vụ").
- Quy trình đăng ký khi BTC nhập thay CLB mới giữ `PENDING → CONFIRMED`; ai được chuyển từng trạng thái, có thêm trạng thái hay không còn chưa chốt.
- **Vé chưa dựng.** Cần thêm ở khu admin: loại vé theo ngày thi đấu (giá, số lượng), đơn vé (hoàn tiền do commerce chạy khi ngày thi đấu bị hủy; admin xử lý tay đơn `REFUND_FAILED`), soát vé QR cho STAFF.
  Làm được trên dữ liệu mẫu theo cùng mẫu với đơn shop; thanh toán, cấp vé, hoàn tiền thật cần service commerce và IPN VNPay.
- Màn `cmsDemo` (dashboard mẫu) và `cmsError` (trang lỗi mẫu) còn giữ, chưa quyết định bỏ.
- Ảnh võ sĩ ném ngã (`vo-si-nem-nga-tach-nen.png`) chưa copy vì README thiết kế ghi cần kiểm tra quyền sử dụng.
