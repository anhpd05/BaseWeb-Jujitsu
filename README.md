# ViMMA Web (Next.js)

Giao diện hệ thống thi đấu Jujitsu, dựng từ `../VIMMA_Jujitsu_UI_Final_v1`, đã thu gọn phạm vi theo
`../Docs/thay-doi-quan-trong/quyet-dinh-thu-gon-business-va-dong-bo-ui-2026-10-19.md`.
Next.js App Router, TypeScript, TanStack Query, Zustand, axios. Backend là NestJS (repo `BE-Jujitsu`, gọi qua gateway
`https://api.anhpddev.com`). Bản triển khai: https://anhpddev.com. Chức năng chính (giải, CLB, VĐV, đăng ký, sơ đồ,
lịch, trận, kết quả, phiếu điểm, cửa hàng, tài khoản, vai trò) gọi BE thật; `src/mocks` chỉ còn trả lời các màn chưa
có route ở BE (xem mục [Còn thiếu](#còn-thiếu)).

**Bài tập lớn cuối kỳ — Lập trình Web nâng cao:**

- [Báo cáo BTL](docs/bao-cao-btl.md): đề tài, chức năng, kiến trúc, phân quyền, giao diện, phân công.
- [Yêu cầu kỹ thuật](docs/yeu-cau-ky-thuat.md): 8 nhóm yêu cầu của đề và minh chứng từng tiêu chí.
- [Kiểm thử và hiệu năng](docs/kiem-thu-va-hieu-nang.md): ảnh Lighthouse trước/sau, kết quả test và coverage.

```bash
npm install
npm run dev      # http://localhost:3000  (tự chuyển tới /login)
npm run build
npm run lint     # tsc --noEmit + kiểm tra quy tắc UI
npm run lint:ui  # chỉ kiểm tra quy tắc UI
npm test                # Vitest + React Testing Library
npm run test:coverage   # coverage V8, ngưỡng 50% (statements, functions, lines)
```

Chạy với BE thật: chép `.env.example` thành `.env.development.local` rồi đặt `NEXT_PUBLIC_API_URL=` (để trống),
`DEV_API_PROXY_TARGET=https://api.anhpddev.com`, `NEXT_PUBLIC_REAL_SERVICES=identity` (chi tiết ở mục
[Nối API thật](#nối-api-thật)).

## Tài khoản demo

| Vai trò | Vào bằng | Khu |
|---|---|---|
| Khách (chưa đăng nhập) | Không cần tài khoản | `/lich-thi-dau`, `/bang-dau`, `/ket-qua` |
| Người hâm mộ (`FAN`) | Tự đăng ký ở `/dang-ky`; tài khoản test `user@gmail.com`, `user1@gmail.com` (mật khẩu ghi ở README của `BE-Jujitsu`) | Mua hàng, nhiệm vụ trên app mobile |
| Quản trị cao nhất (`SUPER_ADMIN`) | `admin@gmail.com`, đăng nhập vai trò “Admin CMS” hoặc “Ban tổ chức” | Mọi màn `/btc`, `/admin`, `/headjudge` |
| Quản lí sự kiện (vai trò tự tạo `ADMIN_ANHPD`) | `anhpd@gmail.com` | Màn BTC theo quyền: giải, sơ đồ, trận, kết quả, điều chỉnh huy chương, xuất Excel |
| Nhân viên (`STAFF`) | `doc.fe.staff.766891@gmail.com` | Chỉ màn được cấp quyền (hiện chưa cấp quyền nào) |
| Thử phân quyền | `test.perm.competition@vimma.vn` (chỉ xem competition), `test.perm.none@vimma.vn` (không quyền competition) | Kiểm tra ẩn nút, chặn 403 |
| Trọng tài chính | Tài khoản có role `HEAD_REFEREE` hoặc `SUPER_ADMIN` | `/headjudge` |
| Giám định | Mã PIN của sàn, không cần tài khoản | `/judge/login` |

Mật khẩu tài khoản nội bộ không ghi trong repo công khai: nhóm gửi kèm báo cáo, hoặc tạo tài khoản mới ở
`/admin/cmsAdmins` bằng tài khoản `SUPER_ADMIN`. Quyền cấp theo vai trò ở `/admin/cmsRoles`.

## Dữ liệu mẫu (seed)

Chạy trong repo `BE-Jujitsu` (cần BE chạy ở máy dev, nối DB chung qua Tailscale; hướng dẫn trong README của BE):

```bash
npx nx run identity:seed                       # vai trò hệ thống + tài khoản SUPER_ADMIN (SEED_SUPER_ADMIN_* trong .env)
node scripts/competition-demo-data.mjs         # đoàn, VĐV, đăng ký, duyệt cho giải Đại hội (id 9)
node scripts/competition-demo-schedule.mjs     # bốc thăm, công bố sơ đồ, xếp lịch 3 ngày, nhập kết quả
```

Các script chỉ gọi API admin như BTC thao tác trên CMS và chạy lại không tạo trùng.

## Giao diện

Theme Đại hội Thể thao toàn quốc lần thứ X - 2026 (nền navy, dải 6 màu; token ở `src/styles/tokens-dai-hoi.css`), bố cục
theo file thiết kế `VIMMA-Jujitsu-MMA-Full.html` (góc vuông, Barlow Condensed). `npm run lint` kiểm tra cả quy tắc UI
(màu/font/bo góc chỉ qua token) bằng `scripts/check-ui.mjs`.

## Trạng thái

4 vai trò dựng trên kiến trúc feature + design system: Ban tổ chức, Quản trị hệ thống, Trọng tài chính, Giám định.

Phạm vi đã thu gọn:

- **Không có tài khoản CLB/HLV/VĐV.** BTC nhập hồ sơ CLB, VĐV và đăng ký thi đấu thay CLB
  (`/btc/athletes`, `/btc/register`); đăng ký vào `PENDING`, BTC xác nhận ở `/btc/approval` → `CONFIRMED`.
  CLB vẫn là dữ liệu (đơn vị của VĐV, tổng sắp huy chương theo CLB). Lịch, bảng đấu, kết quả xem ở trang công khai
  (`/lich-thi-dau`, `/bang-dau`, `/ket-qua`).
- **Nhánh PRO chỉ ở Admin CMS** (theo file thiết kế VIMMA, 2026-11): hệ thống giải (league), event PRO đơn ngày với
  thẻ đấu, võ sĩ PRO, bảng xếp hạng — dịch vụ competition, gọi BE thật khi `NEXT_PUBLIC_REAL_SERVICES` có
  `competition/admin/pro`, không có thì dùng mock `src/mocks/competition/pro.ts`. Giải phong
  trào vẫn là một mô hình: giải → ngày thi đấu → thảm → trận; bàn trọng tài và bảng giám định không có công tắc TTTC/PRO.
- **Hai khu nội bộ, chung tài khoản nội bộ**, chuyển khu ở thanh bên:
  - `/btc`: tổ chức giải (giải, hạng cân, CLB, VĐV, nhập/xác nhận đăng ký, khóa danh sách, sơ đồ) và
    vận hành thi đấu (lịch, cân, trận, hồ sơ trọng tài, trọng tài của giải, phân công, kết quả).
  - `/admin`: thương mại (đơn hàng, sản phẩm), nội dung (thông báo theo giải, video gắn giải/trận/VĐV), hệ thống (tài khoản nội bộ, vai trò).
- **Vai trò & quyền** theo Docs: `SUPER_ADMIN`, `ADMIN` (BTC), `STAFF`, `HEAD_REFEREE`, `FAN`; quyền nhóm theo service
  sở hữu (identity, competition, scoring, commerce), mỗi quyền là một endpoint.
- **Thương mại (cửa hàng, BE commerce thật):** fan đặt hàng trên app; đơn `PENDING_PAYMENT` (giữ hàng 15 phút) →
  `PAID` khi IPN cổng SePay báo đã thu tiền → BTC duyệt, giao, báo đã giao trên CMS → `COMPLETED`. Hủy đơn đã trả →
  `REFUND_PENDING` → BTC chuyển khoản hoàn rồi xác nhận `REFUNDED`. Hợp đồng: `BE-Jujitsu/Docs/api-commerce.md`. Màn
  mua hàng của fan nằm ở app mobile, không ở repo này.

## Kiến trúc

```
src/
├── app/                      # Chỉ routing + layout. Page mỏng, chỉ ghép component của feature
│   ├── layout.tsx            # Font, Providers
│   ├── login/ lich-thi-dau/ ket-qua/          # đăng nhập, trang công khai
│   ├── btc/(native)/…        # Ban tổ chức: tổ chức giải + vận hành thi đấu (AppLayout)
│   ├── headjudge/(native)/…  # Trọng tài chính: màn có shell
│   ├── headjudge/(full)/…    # màn toàn màn hình: trình chiếu 1–3, tablet, observer
│   ├── judge/(full)/…        # Giám định: ghép trận, bảng chấm (toàn màn hình)
│   └── admin/(native)/…      # Quản trị hệ thống: thương mại, nội dung, hệ thống
│
├── components/
│   ├── ui/                   # DESIGN SYSTEM — không chứa nghiệp vụ, chỉ nhận props
│   └── layout/               # AppLayout (khung khu nội bộ), Sidebar (menu trái), Topbar (thanh trên),
│                             # PageStates (màn chờ / lỗi / 404 cho loading.tsx, error.tsx, not-found.tsx)
│
├── features/                 # Nghiệp vụ, mỗi thư mục tự chứa
│   ├── events/ categories/ registration/ dashboard/   # giải, nội dung, nhập + xác nhận đăng ký, tổng quan
│   ├── clubs/ athletes/ announcements/                # CLB (dữ liệu, không tài khoản), VĐV mọi CLB, thông báo của giải
│   ├── brackets/ matches/ schedule/ weigh-in/         # sơ đồ, trận, lịch sàn, cân
│   ├── results/ referees/                             # kết quả, hồ sơ trọng tài + trọng tài của giải + phân công
│   ├── public-site/          # lịch + kết quả công khai theo ?eventId
│   ├── live-scoring/         # vận hành sàn: store realtime (đồng hồ, giám định, điểm), bàn điều khiển, trình chiếu
│   ├── judge-board/          # giám định: ghép PIN, bảng chấm
│   ├── auth/                 # đăng nhập, đổi mật khẩu tài khoản nội bộ
│   └── cms/                  # khu admin: sản phẩm, đơn hàng, video, tài khoản, vai trò
│
├── api/<service>/<feature>.ts   # Chỉ hàm gọi BE, mỗi feature 1 file: identity/auth.ts, competition/events.ts…
├── lib/
│   ├── http/                 # Axios dùng chung cả web: custom.axios.ts (instance, token, refresh, interceptor, mock
│   │                         # adapter, client từng service), errors.ts (ApiError, retry), index.ts (import qua đây)
│   └── …                     # format ngày/tên, navigation, cn
├── store/                    # Zustand: session.ts (phiên của tab), toast.ts (thông báo nổi)
├── context/                  # React Context: AuthContext.tsx (AuthProvider bọc khung khu, useAuth() → { area, user })
├── types/                    # Kiểu dùng chung, tên <app>.<module>.ts: gateway.http.ts, identity.auth.ts, web.ui.ts;
│                             # domain.ts (giải, VĐV, trận…)
├── mocks/                    # Backend giả: seed.ts (dữ liệu), engine.ts (luật thi đấu), weigh, referees, cms
├── proxy.ts                  # Chặn khu nội bộ trên server trước khi trả trang (Next 16: middleware → proxy)
└── styles/                   # tokens*.css (màu, font), design.css (CSS dùng chung), dai-hoi.css (theme), <màn>.css (CSS riêng từng màn)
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
- Feature dùng feature khác chỉ qua `index.ts` của nó (ví dụ dashboard dùng `FightRow`, `useMatches` của matches).
- UI không import `mocks/` hay `lib/mock-db` trực tiếp; chỉ `api.ts` được làm việc đó.

### Dữ liệu và state

- **Dữ liệu server**: TanStack Query. Key theo feature (`registrationKeys`, `categoryKeys`…). Mutation xong thì invalidate các query liên quan.
- **State toàn cục giao diện**: Zustand trong `src/store/` (phiên, thông báo) và `features/events/store.ts` (giải đang làm việc).
- **State ít đổi, bọc xuyên suốt một khu**: React Context trong `src/context/` (`useAuth()`: khu đang dùng + tài khoản).
- **State cục bộ** (bộ lọc, modal đang mở, trang): `useState` trong component.
- Đích không bật BE thật trả lời bằng backend giả `src/mocks/<service>/` (chạy trong trình duyệt, đi qua adapter của axios); dùng khi chạy web không có BE.
- **Live scoring** (đồng hồ, giám định, điểm từng hiệp) là store Zustand `features/scoring/live-scoring/store.ts`; kết nối socket.io tới scoring ở `features/scoring/live-scoring/socket.ts`.

### Nối API thật

Mọi request đi qua axios trong `src/lib/http/custom.axios.ts` (instance, access token, refresh, interceptor, client từng
service); `src/api/<service>/*.ts` import client từ `@/lib/http`. Đích nào có BE thật thì ghi vào
`NEXT_PUBLIC_REAL_SERVICES` (vd. `identity`); đích còn lại vẫn trả lời bằng `src/mocks`. Ghi `<đích>/<tiền tố>` để chỉ
các path bắt đầu bằng tiền tố đó gọi BE thật. Đã bỏ mock, luôn gọi BE bất kể biến này (danh sách cố định ở
`ALWAYS_REAL_PATHS` trong `custom.axios.ts`): mọi `/admin/...` của competition trừ PRO, các route công khai (giải, hạng
mục, lịch, sơ đồ, kết quả), `/admin/...` của commerce và scoring (tra phiếu, xuất lịch sử điểm). Hợp đồng:
`BE-Jujitsu/Docs/api-competition.md`, `api-commerce.md`, `api-scoring.md`. Chạy `npm run dev` với BE thật:
tạo `.env.development.local` có `NEXT_PUBLIC_API_URL=` (để trống), `NEXT_PUBLIC_REAL_SERVICES=identity`,
`DEV_API_PROXY_TARGET=https://api.anhpddev.com`; Next chuyển `/api/*` tới gateway nên cookie refresh của admin
(`SameSite=Strict`) vẫn chạy trên `localhost`. Đổi hợp đồng một service thì sửa `src/api/<service>/*.ts` và route mock
tương ứng trong `src/mocks/<service>/`.

**Chặn 2 lớp.** `src/proxy.ts` chạy trên server Next trước mỗi request vào `/btc`, `/admin`, `/headjudge`: đọc cookie
`vijj_admin_at`, kiểm JWT (identity thật: chữ ký bằng JWKS `/api/identity/.well-known/jwks.json` qua `jose`, `iss`
`identity`, `aud` `vijj-api`; identity mock: token giả của `src/mocks/identity/tokens.ts`) và vai trò theo `AREA_ROLES`;
sai thì chuyển về `/login?next=…` (sai vai trò thêm `reason=forbidden`; `kid` của token không có trong JWKS thêm
`reason=key-mismatch`). Gateway + BE vẫn kiểm JWT ở mọi request API. JWKS lấy từ `NEXT_PUBLIC_API_URL`; để trống khi
`npm run dev` thì lấy qua `http://localhost:$PORT/api/*` của chính dev server, tức cùng đường rewrites với lúc trình
duyệt đăng nhập, nên sửa `DEV_API_PROXY_TARGET` mà chưa chạy lại dev server cũng không bị proxy kiểm bằng khóa của
identity khác (rewrites chỉ đọc env lúc khởi động: vẫn phải chạy lại để đổi BE thật sự). Production có identity thật
bắt buộc đặt `NEXT_PUBLIC_API_URL`; thiếu thì proxy bỏ qua bước kiểm này.
Màn chiếu/tablet ở sân (`OPEN_HEADJUDGE_SCREENS`) và `/judge` (PIN) không bị chặn. Không tải được JWKS thì proxy cho qua
và ghi log. `/login` có `next` thì thử khôi phục phiên (cookie access hết hạn sau ~15 phút, cookie refresh còn) rồi tự
quay lại trang cũ. Chống lặp theo từng trang đích (`src/features/identity/auth/auto-return.ts`): cùng `next` bị đẩy về
lần nữa trong 10 giây mà chưa vào được khu thì báo lỗi; vào được khu thì `AuthProvider` xóa mốc. Với `key-mismatch` thì
báo server web chưa nhận ra khóa (identity vừa đổi khóa: thử lại sau 30 giây; dev: chạy lại `npm run dev`). Không còn
phiên (refresh token hết hạn, bị thu hồi, hoặc cookie của BE khác sau khi đổi `DEV_API_PROXY_TARGET`: identity trả 401
và xóa cookie) thì báo cần đăng nhập lại.

## Design system (`components/ui`)

| Component | Dùng cho |
|---|---|
| `Button`, `IconButton`, `LinkButton` | Nút (variant: default, primary, dark, ok, danger, ghost; `fill`, `size`, `icon`, `loading`) |
| `Badge`, `WarnChip`, `Tag` | Trạng thái, cảnh báo, nhãn hạng cân |
| `Card`, `CardHeader`, `CardBody`, `CardFooter` | Khối nội dung |
| `PageHeader` | Tiêu đề màn (eyebrow, H1, phụ đề, nút, nút quay lại) |
| `SignatureBand` | Dải số liệu dưới tiêu đề mỗi màn |
| `KpiStrip` | Hàng chỉ số |
| `Table`, `Tr`, `PersonCell`, `CategoryCell` | Bảng |
| `Pager`, `usePagination` | Phân trang phía client |
| `Field`, `FormGrid`, `Input`, `Textarea`, `Select`, `SearchInput`, `Segmented`, `FilterBar`, `FilterItem` | Form và bộ lọc |
| `Tabs` | Tab có đếm số |
| `Modal` | Hộp thoại (Esc / bấm nền để đóng) |
| `Alert`, `EmptyState`, `KeyValue`, `Help` | Thông báo, trạng thái rỗng, danh sách khóa–giá trị |
| `Toaster` (+ `useToast` ở `@/store/toast`) | Thông báo nổi thả xuống ở đầu trang (`ok` / `err`, có nút đóng); còn hiện sau `router.push` và F5 |
| `ImageUpload`, `DocumentPreview` | Ảnh CCCD, ảnh 3×4 |
| `Icon` | 54 icon của thiết kế (`components/ui/icons.ts`) |

## Thêm một màn mới

1. Tạo hoặc mở feature trong `src/features/`: `api.ts` (DTO + endpoint, ghi chú `// GET /...`), `model.ts`, `hooks.ts`, `components/<Màn>View.tsx`. Chỉ dùng `components/ui`; thiếu thì thêm component vào design system.
2. Tạo `src/app/<vai trò>/(native)/<màn>/page.tsx` (page mỏng) và thêm nav vào `NAV` trong `src/lib/navigation.ts`. Màn toàn màn hình đặt trong nhóm `(full)` (không có AppLayout).
3. Màn con (chi tiết, tạo/sửa) thêm regex tiêu đề vào `SUB_PAGES`; nếu cần giữ mục cha sáng trên thanh bên thì thêm vào `NAV_PARENT`.
4. So ảnh chụp với `../VIMMA_Jujitsu_UI_Final_v1/screenshots/desktop` ở khổ 1440×900.

## URL

| URL | Màn |
|---|---|
| `/login` | Đăng nhập tài khoản nội bộ (chọn khu, email + mật khẩu, kiểm qua identity) |
| `/dang-ky` | Người hâm mộ đăng ký tài khoản |
| `/btc/<màn>`, `/admin/<màn>`, `/headjudge/<màn>`, `/judge/<màn>` | Các vai trò (khóa màn lấy từ `NAV` trong `src/lib/navigation.ts`) |
| `/lich-thi-dau?eventId=…`, `/bang-dau?eventId=…&cat=…`, `/ket-qua?eventId=…` | Trang công khai. Lịch không có `eventId` lấy giải công khai đầu tiên, tự làm mới 5 giây, luôn gọi BE thật; bảng đấu (chỉ sơ đồ đã công bố) và kết quả bắt buộc có `eventId`. Giải bật “ẩn khỏi trang công khai” không hiện ở cả ba trang |

URL không có trong cây `src/app` trả về 404. Khu nội bộ chưa đăng nhập hoặc sai vai trò bị `src/proxy.ts` chuyển về
`/login` (xem “Chặn 2 lớp” ở trên).

## Còn thiếu

- PRO (league, event, võ sĩ, bảng xếp hạng) chỉ gọi BE thật khi bật `competition/admin/pro` trong
  `NEXT_PUBLIC_REAL_SERVICES`.
- Hồ sơ VĐV công khai đếm huy chương theo kết quả trận, chưa áp điều chỉnh huy chương của BTC.
- Luật Jujitsu chưa chốt: engine chấm điểm đang là engine MMA.
- Quy trình đăng ký khi BTC nhập thay CLB mới giữ `PENDING → CONFIRMED`; ai được chuyển từng trạng thái, có thêm trạng thái hay không còn chưa chốt.
- **Vé chưa dựng.** Cần thêm ở khu admin: loại vé theo ngày thi đấu (giá, số lượng), đơn vé (hoàn tiền do commerce chạy khi ngày thi đấu bị hủy; admin xử lý tay đơn `REFUND_FAILED`), soát vé QR cho STAFF.
  Thanh toán dùng lại cổng SePay của cửa hàng; cấp vé, hoàn tiền khi hủy ngày thi đấu cần lịch thi đấu bên competition.
- Ảnh võ sĩ ném ngã (`vo-si-nem-nga-tach-nen.png`) chưa copy vì README thiết kế ghi cần kiểm tra quyền sử dụng.
