# Học toàn bộ hệ thống ViJJ / VIMMA — Web, Backend, App mobile

Mục tiêu: nói được **từng luồng đi đường nào, qua file nào, quy tắc gì, vì sao thiết kế vậy**, và trả lời được câu "thầy hỏi vặn".
Mỗi luồng có 5 phần: **Mục tiêu → Đường đi → File → Quy tắc/thuật ngữ → Câu hay bị hỏi**.

## 0. Đọc trước: mức tin cậy của từng phần

| Ký hiệu | Nghĩa |
|---|---|
| ✅ | Đã đọc code hoặc chạy thật trong phiên làm việc này (nhánh `fix/btc-bugs`, đã merge vào master) |
| 🟡 | Lấy từ tài liệu của nhóm (`README`, `Docs/api-*.md`, `docs/*.md`) — hợp đồng đáng tin, chưa đọc từng dòng code |
| ❓ | Không có tài liệu hay code trên máy này — đừng khẳng định với thầy |

> ✅ **App mobile đã đọc code thật** (`C:\Users\Microsoft\Documents\ReactNative\jujistu-app`, React Native CLI): xem **Phần C**. Chưa chạy app
> trên máy/emulator. Có 3 điểm cần nhớ: build `production` chưa có `apiBaseUrl`; **không có push FCM** dù BE đã có `send_push`; vé, thông báo,
> video, kết quả và tổng sắp trong app vẫn là dữ liệu tĩnh/mock.

Tài liệu nhóm đã có sẵn (thư mục `web_jujitsu/`, ngoài repo web): `TAI-LIEU-LUONG-FE-BE.md`, `KE-HOACH-HOC-FE-BE.md`. File này **tổng hợp + mở rộng** (thêm app, thuật ngữ, lập trình viên cần nói gì).

---

## 1. Bản đồ tổng

```
                         ┌─────────────────────────── Client ───────────────────────────┐
                         │ WEB Next.js 16 (repo này)         APP mobile (jujistu-app, RN CLI) │
                         │  /btc /admin  (nội bộ, có đăng nhập)   fan: xem lịch, mua hàng,│
                         │  /headjudge /judge (sân, PIN)          nhiệm vụ & Xu, thông báo│
                         │  /lich-thi-dau /bang-dau /ket-qua      đẩy (FCM)               │
                         │  /dang-ky (fan đăng ký)                                       │
                         └──────────────┬──────────────────────────┬─────────────────────┘
                                        │ HTTPS /api/*             │ HTTPS /api/*
                                  nginx (HTTPS, cache 5 s, rate limit)
                                        ▼
                           API GATEWAY :3000  (không có nghiệp vụ)
                           request-id → CORS → kiểm JWT bằng JWKS → xóa x-user-* → proxy → timeout 10 s
        ┌───────────────┬──────────────────┬───────────────────┬────────────────────────┐
        ▼               ▼                  ▼                   ▼
  identity :3001   competition :3002   commerce :3004    scoring (writer 3005 / live 3003 / venue sân)
  Postgres+Redis   Postgres+Mongo      Postgres+Redis    Mongo+Redis
        ▲               ▲ ▲   ▲               ▲                 │
        │               │ │   └─E2 outbox─────┘                 │
        │               │ └──S1 TCP 4002◄──────────────────────┤ (scoring → competition)
        │               └────E1 RabbitMQ◄───────────────────────┘ (trận đã xong)
        └ JWKS (khóa công khai) cho gateway + mọi service kiểm chữ ký token
  Máy chủ SÂN (laptop): scoring-venue + Redis cục bộ ◄──LAN──► tablet giám định / bàn / màn chiếu
        └──── kênh V (HTTPS, header x-venue-key) ────► gateway ──► scoring writer
```

**Bốn "người dùng" của hệ thống** (đừng nhầm):

| Ai | Vào đâu | Đăng nhập bằng |
|---|---|---|
| BTC / Admin / Super Admin / Staff (tài khoản **nội bộ**, bảng `admins`) | Web `/btc`, `/admin` | email + mật khẩu → identity `POST /admin/auth/login` |
| Trọng tài chính (`HEAD_REFEREE`) | Web `/headjudge` | như trên, riêng `SUPER_ADMIN`/`HEAD_REFEREE` mới vào |
| Giám định (J1/J2/J3) | Web `/judge` trên tablet ở sân | **PIN** ghép ghế với laptop sân, **không có tài khoản** |
| Fan (người hâm mộ, bảng `users`) | **App mobile** + web `/dang-ky` + trang công khai | email + mật khẩu → identity `POST /auth/login` |

> Không có tài khoản CLB / HLV / VĐV: BTC nhập hồ sơ và đăng ký thay CLB (quyết định thu gọn phạm vi 19/10/2026).

---

## 2. Từ điển thuật ngữ (đọc 1 lần, tra lại khi cần)

### 2.1 Web / Next.js / React
| Từ | Nghĩa ngắn gọn (nói được với thầy) |
|---|---|
| **App Router** | Cách Next.js tạo route từ thư mục `src/app/<đường dẫn>/page.tsx`. File đặc biệt: `layout.tsx` (khung), `loading.tsx` (đang tải), `error.tsx` (lỗi), `not-found.tsx` (404) |
| **Route group `(native)` / `(full)`** | Thư mục đặt trong ngoặc **không** xuất hiện trên URL; chỉ để chọn layout. `(native)` = có Sidebar/Topbar; `(full)` = toàn màn hình (TV, tablet) |
| **`proxy.ts`** | Tên mới của `middleware` trong Next 16. Chạy **trên server trước khi trả trang**, chặn `/btc /admin /headjudge` nếu chưa đăng nhập |
| **SSR / prefetch / dehydrate / hydrate** | Server dựng HTML sẵn có dữ liệu (SEO, nhanh). `dehydrate` đóng gói cache TanStack Query gửi kèm HTML; `HydrationBoundary` bên client nhận lại, khỏi gọi API lần đầu |
| **TanStack Query** | Thư viện quản lý **dữ liệu từ server**: cache, loading, error, refetch. Khóa `queryKey` định danh dữ liệu |
| **`isLoading` / `isPending` / `isError`** | `isLoading` = đang tải lần đầu thật; `isPending` = chưa có dữ liệu (query bị tắt cũng pending mãi) → màn dùng `isLoading` |
| **invalidate** | Báo cache "cũ rồi" → tự tải lại. Sau mutation phải invalidate để màn khác đổi theo |
| **mutation** | Thao tác ghi (POST/PATCH/DELETE). **Không bao giờ retry** (tránh ghi hai lần); query mới retry (429/503/504/mạng, tối đa 2 lần) |
| **Zustand** | Store state toàn cục nhẹ (phiên, toast, giải đang chọn, trạng thái chấm điểm trực tiếp) |
| **React Context** | State ít đổi, bọc cả khu (`AuthContext` → `useAuth()`) |
| **`useSyncExternalStore`** | Hook đọc nguồn ngoài React (vd cookie) an toàn với SSR: có `getServerSnapshot` riêng |
| **`key` của React** | Định danh phần tử trong danh sách; trùng key làm mất dòng (bug "thành viên trùng tên") |
| **axios interceptor** | Hàm chặn mọi request/response: gắn Bearer token, bắt 401 để refresh |
| **mock adapter** | Thay phần gửi mạng của axios bằng "backend giả" chạy trong trình duyệt (`src/mocks`) |
| **a11y** | Truy cập được: `aria-label`, Tab + Enter/Space, `focus-visible` |
| **design token** | Biến CSS `var(--red)`; màu/font **chỉ** qua token, cấm hex trong TSX |

### 2.2 Xác thực / bảo mật
| Từ | Nghĩa |
|---|---|
| **JWT** | Chuỗi `header.payload.chữ ký` chứa claim (`sub` ai, `type`, `roles`, `perms`, `exp`) |
| **RS256 + JWKS** | Ký bằng khóa **riêng** (identity giữ), kiểm bằng khóa **công khai** lấy ở `/.well-known/jwks.json`. Gateway/service kiểm được mà không cần hỏi identity. `kid` = mã khóa |
| **access token** | JWT sống **15 phút**, gửi mỗi request (`Authorization: Bearer`) |
| **refresh token** | Chuỗi dài sống **7 ngày** dùng đổi access token mới. Admin: cookie **HttpOnly**; fan/app: trong body, app tự cất Keychain/Keystore |
| **HttpOnly / Secure / SameSite=Strict** | JS không đọc được / chỉ HTTPS / không gửi khi đi từ site khác (chống CSRF) |
| **xoay vòng refresh (rotation)** | Mỗi lần refresh cấp token mới, cái cũ vô hiệu. Dùng lại cái cũ (**REUSE**) → xóa phiên. **GRACE 15 s**: hai tab refresh cùng lúc không bị đăng xuất |
| **RBAC / `perms`** | Quyền theo vai trò; mỗi quyền = `method + path` của một endpoint admin, nằm trong claim `perms` của token |
| **guard** | Lớp kiểm trước controller (NestJS). Mặc định **chặn**; route phải khai `@Public`/`@UserRoute`/`@AdminRoute` |
| **bcrypt + dummy hash** | Băm mật khẩu; luôn chạy 1 lần `compare` kể cả email không tồn tại để không lộ email có tồn tại hay không |
| **rate limit / khóa đăng nhập** | 5 lần sai / 15 phút → khóa 10 phút, trả 429 + `Retry-After` (Lua trong Redis) |
| **CSRF / XSS / IDOR** | Giả mạo request / chèn script / đổi id để xem dữ liệu người khác (đơn của người khác → 404, không phải 403) |
| **idempotency key** | Mã duy nhất mỗi lần bấm "Đặt hàng"; gửi lại cùng mã → BE trả đúng đơn cũ, không tạo đơn thứ hai |

### 2.3 Backend / hạ tầng
| Từ | Nghĩa |
|---|---|
| **Microservice / bounded context** | Mỗi service sở hữu một mảng nghiệp vụ **và DB riêng**; không truy vấn chéo DB |
| **Nx monorepo** | Một repo nhiều app (`apps/`) + thư viện dùng chung (`libs/`); `nx graph`, `nx run-many -t lint test build` |
| **NestJS** | Framework Node: module → controller (HTTP) → service (nghiệp vụ) → entity (bảng) |
| **TypeORM / migration** | ORM cho Postgres. Đổi schema = sinh file **migration**, `synchronize:false` (không tự sửa DB) |
| **Redis / TTL / Lua script** | Kho khóa–giá trị trong RAM; TTL = thời gian sống; Lua chạy **nguyên tử** (không request nào chen giữa) |
| **MongoDB** | Lưu tài liệu linh hoạt: phiếu điểm, thông báo, nội dung |
| **RabbitMQ / quorum queue / DLQ** | Hàng đợi tin nhắn bất đồng bộ; DLQ = hàng chứa tin lỗi không xử lý được; cấm `nack` requeue vô hạn |
| **transactional outbox (E2)** | Ghi sự kiện vào bảng cùng transaction với dữ liệu, rồi tiến trình riêng gửi đi → không mất tin |
| **saga / bước bù trừ** | Luồng nhiều bước: bước sau lỗi thì chạy bước hoàn tác (vd đặt đơn → thanh toán → hoàn tiền) |
| **S1 / S2 / E1 / E2 / V / W1** | Danh sách **đóng** các kênh giữa service (xem bảng ở mục B2) |
| **IPN / webhook (W1)** | SePay **gọi ngầm** về BE báo "đã thu tiền" — nguồn sự thật của việc đã trả tiền, không phải trang `success` |
| **soft delete** | Xóa mềm: đánh dấu đã xóa, không mất hàng |
| **snake_case ↔ camelCase** | BE trả `snake_case`; FE đổi sang camelCase ở `src/api/...` (`wire.ts`) |
| **UTC ↔ giờ VN** | BE lưu/trả ISO UTC (`...Z`); FE đổi sang `+07:00` khi hiển thị, gửi lên thì kèm múi giờ |
| **idempotent** | Gọi nhiều lần cho cùng kết quả như gọi một lần |

### 2.4 Nghiệp vụ Jujitsu / thi đấu
| Từ | Nghĩa |
|---|---|
| **Giải (event)** | Một giải; trạng thái `UPCOMING → LIVE → ENDED` (enum `events_status_enum` ở BE); cờ `is_public` (ẩn khỏi trang công khai) |
| **Nội dung / hạng mục (category)** | Một bảng đấu = **loại hình** (Fighting, Jiu-Jitsu Gi…) × giới × nhóm tuổi × hạng cân. Vd "Fighting trẻ Nam 55kg" |
| **Loại hình (discipline)** | Môn/nội dung thi (danh mục `/admin/disciplines`) |
| **Đăng ký (registration)** | `PENDING` → `CONFIRMED` (xác nhận) / `DISQUALIFIED` (loại). Cá nhân hoặc **đồng đội** (trưởng đội + 1–20 thành viên cùng CLB) |
| **Snapshot** | Bản chụp hồ sơ VĐV lúc được duyệt, riêng cho giải; sửa snapshot không đổi hồ sơ gốc |
| **Khóa danh sách (lock)** | Chốt danh sách của hạng mục để được bốc thăm. Chưa khóa thì không bốc được |
| **Bốc thăm / sơ đồ (bracket)** | Xếp VĐV vào nhánh. `KO` = loại trực tiếp (cây), `RR` = vòng tròn. 2–256 người. `none → draft → published` |
| **BYE** | Suất miễn đấu khi số người lẻ; trận BYE không có trong lịch |
| **Sàn / thảm (mat/slot)** | Nơi đấu; lịch: **ngày → sàn → trận** |
| **Trận (match/bout)** | `bout` = số thứ tự trận; trạng thái có `FIGHTING` (đang đấu), `FINISHED` |
| **Góc đỏ / góc xanh (corner)** | Hai bên của trận; `win_corner` ghi bên thắng |
| **Cân (weigh-in)** | Cân VĐV theo ngày; **chốt cân (commit)** rồi mới đấu |
| **Trọng tài chính (head referee)** | Điều khiển trận: đồng hồ, hiệp, duyệt phiếu |
| **Giám định (judge) J1/J2/J3** | Chấm điểm trên tablet, ghép ghế bằng PIN |
| **Phiếu điểm (score sheet)** | Điểm một giám định chấm cho một hiệp: `oob` ra biên, `minus` trừ điểm, `warn` cảnh cáo, `plus2` +2, `td` takedown, `str` đòn đánh, `fin` KO/TKO/SUB |
| **KO / TKO / SUB / W.O / DQ** | Hạ đo ván / dừng trận kỹ thuật / khóa siết đầu hàng / bỏ cuộc / loại |
| **OT (overtime)** | Hiệp phụ |
| **Tổng sắp huy chương** | Xếp CLB theo vàng → bạc → đồng; **đồng hạng**: cùng số HC thì cùng hạng, người sau nhảy hạng (1-1-3) |
| **PRO** | Nhánh giải chuyên nghiệp: league, event đơn ngày, võ sĩ PRO, xếp hạng (Admin CMS) |
| **Xu / nhiệm vụ / chuỗi đăng nhập** | Gamification cho fan: làm nhiệm vụ nhận Xu; đăng nhập đủ chuỗi 7 ngày nhận thưởng |

---

# PHẦN A — WEB (BaseWeb-Jujitsu)

## A1. Kiến trúc thư mục ✅🟡
```
src/
├─ app/            chỉ routing + metadata, page mỏng (gọi 1 View của feature)
├─ components/ui   design system, KHÔNG nghiệp vụ, KHÔNG gọi API
├─ components/layout  AppLayout, Sidebar, Topbar, PageStates (loading/lỗi/404), Access (ẩn/hiện theo quyền)
├─ features/<service>/<feature>/   api(hợp đồng) · model(hàm thuần) · filters · hooks(TanStack) · components · index.ts
│     commerce/shop · competition/{events,categories,clubs,athletes,registration,brackets,schedule,weigh-in,
│     matches,referees,results,dashboard,public-site,announcements,content} · identity/{auth,accounts,missions} ·
│     pro · scoring/{live-scoring,judge-board}
├─ api/<service>/*.ts   chỉ hàm gọi BE + đổi snake→camel
├─ lib/http/       axios: token, refresh, interceptor, mock adapter, client từng service
├─ store/          Zustand: session, toast, unsaved (mới)
├─ context/        AuthContext
├─ mocks/          backend giả chạy trong trình duyệt
├─ proxy.ts        chặn route phía server
└─ styles/         tokens-dai-hoi.css (màu/font), design.css (chung), <màn>.css
```
**Quy tắc phụ thuộc:** `app → features (qua index.ts) → ui/lib/types`. `ui` không import `features`. Feature A dùng feature B **chỉ qua `index.ts` của B**. UI không import `mocks` — chỉ `api.ts` được làm việc đó.

**Mẫu một feature** (học kỹ trên `registration` rồi áp dụng cho cái khác):
`api/competition/x.ts` (DTO + endpoint, comment `// GET /…`) → `model.ts` (hàm thuần, dễ test) → `filters.ts` → `hooks.ts` (queryKey + `useQuery` + `useApiMutation` toast + invalidate) → `components/*View.tsx` → `index.ts` → `app/btc/(native)/<màn>/page.tsx` + mục `NAV` ở `lib/navigation.ts`.

**Câu hay hỏi**
- *Vì sao page mỏng?* → tách routing khỏi nghiệp vụ; test được feature mà không cần Next.
- *`model.ts` khác `hooks.ts`?* → model là hàm thuần (nhận DTO → trả dữ liệu hiển thị), hooks có side effect (gọi API, cache).
- *Vì sao UI không import mock?* → để thay mock bằng BE thật mà không sửa UI.

## A2. Luồng ĐĂNG NHẬP / PHIÊN (nội bộ) ✅🟡 ⭐ hay bị hỏi nhất

**Đường đi (gõ lại được trên giấy):**
```
LoginView → api/identity/auth.login → identity.post('/admin/auth/login')
  → axios interceptor (chưa có token) → next.config rewrite /api/* → gateway → identity AdminAuthController
  → AuthService: khóa? → findAccountByEmail → bcrypt.compare (luôn chạy) → LoginAttempts (Lua) → SessionService (Lua) → TokenService.signAccessToken
  ← body { access_token, expires_in:900 }  +  Set-Cookie vijj_admin_rt (HttpOnly, path /api/identity/admin/auth, SameSite=Strict, Secure)
FE: saveAccessToken (bộ nhớ + cookie vijj_admin_at, Max-Age = expires_in − 30 s)
  → GET /admin/me → { id,email,roles[],permissions[] } → Zustand session → AuthProvider vẽ khu → proxy.ts lần mở trang sau
```
**Vì sao 2 cookie?** `rt` HttpOnly chống XSS đánh cắp. `at` do JS ghi (không HttpOnly) **chỉ để `proxy.ts` ở server đọc được** — proxy không đọc được bộ nhớ trình duyệt.

**Trạng thái `session`** (`store/session.ts`): `undefined` = chưa biết (đang khôi phục) / `null` = chưa đăng nhập / object = đã đăng nhập → `AuthProvider` có 4 khung hiển thị theo đó.

**F5:** access token mất khỏi bộ nhớ, cookie `rt` còn → `restoreSession()` refresh + `/admin/me` (một promise dùng chung).

**401 giữa chừng** (`lib/http/custom.axios.ts`): interceptor bắt 401 → `refreshAccessToken()` dùng `refreshInFlight` (3 request cùng 401 chỉ refresh **một** lần, các request khác chờ) → gửi lại; cờ `retriedAfterRefresh` chống lặp vô hạn; `sentAccessToken` để biết request có mang token không.

**403 `PERMISSION_DENIED`:** FE tải lại `/admin/me` (tối đa 1 lần / 5 s) để cập nhật quyền vừa bị đổi.

**Đăng xuất:** `logout()` không bao giờ ném lỗi; `endedByUser` để không tự khôi phục lại; về `/login` trơn (hết hạn thì có `?next=`).

**`/login?next=…&reason=…`:** `next` giữ trang đang mở; `reason=forbidden` (sai vai trò) / `key-mismatch` (server web chưa nhận ra khóa — identity vừa đổi khóa); `auto-return.ts` chống vòng lặp tự quay về (cùng trang đích trong 10 s thì báo lỗi).

**Câu hay hỏi (đáp án ngắn)**
1. *Access token để đâu, sao không HttpOnly?* → bộ nhớ + cookie JS ghi để `proxy.ts` đọc; F5 không phải refresh ngay. Refresh token mới HttpOnly.
2. *3 request cùng 401?* → refresh 1 lần (`refreshInFlight`).
3. *Hai tab refresh cùng lúc?* → BE có GRACE 15 s trả lại token đời hiện tại; FE gộp trong 1 tab.
4. *Sai email / sai mật khẩu / bị khóa trả mã gì?* → cùng `401 INVALID_CREDENTIALS` (không lộ). Khóa bởi 5 lần sai → `429` + `Retry-After`.
5. *Identity trả 503 khi khôi phục phiên?* → không đăng xuất, hiện "Thử lại".

## A3. Luồng BẢO VỆ ROUTE 2 LỚP + PHÂN QUYỀN ✅🟡

**Lớp 1 — `proxy.ts`** (matcher `/btc|/admin|/headjudge`): không cookie `vijj_admin_at` → `/login?next=`. Có → `jose.jwtVerify` (RS256, `iss=identity`, `aud=vijj-api`, `type=admin`, khóa từ JWKS, timeout 1,5 s). Kết quả: `valid` / `invalid` (xóa cookie) / `unknown-key` (→ `reason=key-mismatch`) / **`unavailable`** (không tải được JWKS → **cho qua**, để gateway quyết) → rồi `areaAllows(area, roles)`.

**`AREA_ROLES`** (`lib/navigation.ts`): `btc` và `admin` = `"ANY_ADMIN"` (mọi tài khoản nội bộ vào được, màn bên trong lọc theo quyền); `headjudge` = `SUPER_ADMIN`/`HEAD_REFEREE`; `judge` = `null` (PIN). **Mở không cần đăng nhập:** `display1/2/3`, `observer`, `tablet` (`OPEN_HEADJUDGE_SCREENS`) vì chạy trên TV/tablet ở sân.

**Lớp 2 — quyền chi tiết** (`lib/permissions.ts`, `Access.tsx`): `PERMS` là bản copy mã quyền của BE. `SUPER_ADMIN` qua mọi thứ. `NAV[].perm` ẩn mục menu; `<Access perm hide>` ẩn nút (không `hide` thì hiện `PageForbidden`); `useCan(perm)` cho logic.

> **FE chỉ ẩn/hiện cho đẹp; BE mới thật sự chặn.** `AccessTokenGuard` so `method + path` của route với `perms` trong token → 403.

**Vì sao proxy cho qua khi JWKS lỗi?** Không khóa cả web chỉ vì identity tạm lỗi; gateway/BE vẫn kiểm mọi request API, nên proxy chỉ là lớp UX.

**Thêm màn nội bộ mới cần chạm:** `app/<khu>/…` (page + `loading.tsx` + `error.tsx`), `AREA_ROLES`, `matcher` của `proxy.ts`, `NAV` + `perm`, `PERMS`, `<Access>`; BE: `ALL_PERMISSIONS` + `@AdminRoute`.

## A4. Luồng HTTP, lỗi, retry ✅🟡
- `serviceClient('competition')` → `/api/competition/...`; `venueClient` gọi **laptop sân qua LAN** (`NEXT_PUBLIC_VENUE_URL`), **không** qua gateway, không token.
- Đích thật hay giả do `NEXT_PUBLIC_REAL_SERVICES` (vd `identity,competition/admin,competition/pro`) + `ALWAYS_REAL_PATHS` (đường công khai luôn thật). Không khớp → `mockAdapter` (import động `@/mocks/server`, trả JSON dạng chữ để giống mạng thật).
- Dev (`NEXT_PUBLIC_API_URL` trống): `/api/*` của dev server `rewrites` sang `DEV_API_PROXY_TARGET` — đọc **lúc khởi động**, đổi `.env.development.local` phải chạy lại `npm run dev`. Làm vậy để cookie `SameSite=Strict` chạy được trên localhost.
- **Lỗi:** `ApiError { kind, retriable, status, code }`. Lỗi nghiệp vụ: `message` là **MÃ CHỮ HOA** (`EVENT_HAS_CATEGORIES`) → FE đổi sang câu Việt (`messageForCode`); lỗi validate 400: mảng câu tiếng Anh. Gateway tự trả `{statusCode, code, message, requestId, service}` — báo lỗi kèm `requestId` để tìm log.
- **Quy ước dữ liệu BE:** snake_case, id số nguyên (fan: `us_…`), giờ ISO UTC; danh sách `{items,total,page,limit}` (limit ≤ 100) → FE `fetchAllPages`; PATCH chỉ gửi trường đổi (rỗng → 400 `EMPTY_UPDATE`); xóa mềm trả 204.
- **`useApiMutation`** (`lib/query.ts`): toast thành công/lỗi + `onSettled` invalidate.

## A5. Backend giả `src/mocks` 🟡
`mocks/http.ts` (`route("GET /events/:id", handler)`) → `mocks/server.ts` (giả gateway: delay 120/380 ms, tách `/api/<service>`, khớp route, kiểm token trừ `public`) → `identity/` · `competition/` (`seed.ts` dữ liệu, `engine.ts` luật thi đấu — hiện là engine **MMA**) · `commerce/` · `scoring/`.
Dữ liệu mock **mất khi F5**. Mock là **đặc tả hợp đồng** cho BE khi chưa viết.

## A6. Design system & quy tắc UI ✅
Theme Đại hội Thể thao toàn quốc X – 2026 (nền navy, dải 6 màu, góc vuông, Barlow Condensed). Bố cục trang nội bộ: `PageHeader → SignatureBand → .toolbar(Tabs + Tìm) → .panel`. Component dùng chung: `Button, Badge, Card, Table (+clickableRow), Pager/usePagination, Field/Input/Select/SearchInput, Tabs, Modal, ConfirmDialog, Alert, EmptyState, Toaster, ImageUpload, Icon`.
**Quy tắc cứng** (ép bằng `npm run lint` = `tsc` + `scripts/check-ui.mjs`): màu/font chỉ qua token; cấm hex/rgb trong TSX; cấm bo góc; mỗi màn một `<h1>`; vùng bấm ≥ 24 px; modifier class `is-…`; interface tiền tố `I`; comment tiếng Việt trên mỗi hàm/hook/component.
**Tương phản AA:** chữ màu nhỏ dùng token `*Tx`; nền đỏ có chữ trắng dùng `--redSolid`; không dùng `--ghost` cho chữ.

## A7. Luồng NGHIỆP VỤ BTC (11 bước theo đúng thứ tự thi đấu) ✅🟡

> Thứ tự: **Giải → Nội dung/Hạng cân → CLB → VĐV → Nhập đăng ký (PENDING) → Xác nhận (CONFIRMED) → Khóa danh sách → Bốc thăm → Lịch sàn → Cân → Trận → Chấm điểm → Kết quả/Huy chương → Công khai.**

### Bảng tổng
| # | Feature (`features/competition/…`) | Route `/btc/…` | API chính (`/api/competition/…`) | Điểm phải hiểu |
|---|---|---|---|---|
| 1 | `events` | `events`, `events/new`, `events/[id]` | `/admin/events` | Ẩn khỏi công chúng = PATCH `is_public:false`; kết thúc = `status:ENDED`; xóa giải còn hạng mục → 409 `EVENT_HAS_CATEGORIES` |
| 2 | `categories` | `weights`, `lock` | `/admin/events/:id/categories`, `/bulk`, `/lock` `/unlock`, `/admin/disciplines` | Hạng mục = loại hình × giới × tuổi × cân; tên trùng bị từ chối; **giới `X`** = đồng đội hỗn hợp; **khóa danh sách** để bốc thăm |
| 3 | `clubs`, `athletes` | `clubs`, `athletes` | `/admin/clubs`, `/admin/athletes` | CLB chỉ là dữ liệu; VĐV thuộc 1 CLB, **chọn CLB lúc tạo, sửa không đổi**; xóa CLB còn VĐV → 409 `CLUB_IN_USE` |
| 4 | `registration` | `register`, `approval` | `/admin/events/:id/registrations/{individual,team}`, `approve`, `reject`, `disqualify`, `approve-all` | Xem mục dưới |
| 5 | `brackets` | `draw`, `draw/[catId]/config`, `confirm` | `…/bracket`, `/setup`, `/redraw`, `/slots`, `/corners`, `/publish` | Điều kiện: đã khóa, chỉ CONFIRMED, 2–256 người |
| 6 | `schedule` | `schedule`, `schedule/preview` | `GET/PUT …/schedule`, `POST …/schedule/publish`, `…/days` | Ngày → sàn → trận; **công bố lịch** đánh số trận + đặt `slot_id`, `queue_position` |
| 7 | `weigh-in` | `weighList`, `weighList/[day]` | `…/weigh-in/days[/:day]`, `/entries`, `/commit` | Cân theo ngày, **chốt cân** |
| 8 | `matches` | `matches` | `…/matches`, `PUT /admin/matches/:id/result` | BTC nhập tay kết quả; **không nhập** trận còn trong hàng chờ sàn (kết quả sân sẽ đè) |
| 9 | `referees` | `refCatalog`, `referees`, `assign` | `/admin/referees`, `/admin/events/:id/referees`, `…/referee-assignment`, `/matches/:id/referee-draw` | Hồ sơ TT chung ≠ TT của giải; bốc thăm trọng tài cho trận |
| 10 | `results`, `dashboard` | `standings`, `dash` | `…/results` | Tổng sắp huy chương theo CLB (có đồng hạng); KPI |
| 11 | `public-site` | `/lich-thi-dau`, `/bang-dau`, `/ket-qua` | `/public/events/…` | Chỉ giải `is_public`; bảng đấu chỉ sơ đồ đã công bố |

### Luồng ĐĂNG KÝ → DUYỆT → KHÓA (trọng tâm, hay hỏi nhất) 🟡
- **Nhập thay CLB:** `POST …/registrations/individual {category_id, athlete_id}` hoặc `/team {category_id, lead_athlete_id, member_athlete_ids[1–20, cùng CLB]}`. Vào trạng thái `PENDING`.
- **BE kiểm theo thứ tự:** giải chưa `ENDED` → hạng mục tồn tại & đúng loại → **chưa khóa** → VĐV tồn tại & active → giới tính khớp → **tuổi = (năm bắt đầu giải theo giờ VN − năm sinh)** nằm trong khoảng → chưa đăng ký hạng mục này (409 `ALREADY_REGISTERED`). BE **không** kiểm cửa sổ `registration_open/close` khi BTC nhập.
- **`approve`** (lần đầu **chụp snapshot**), **`reject`** (chỉ PENDING), **`disqualify`** (kể cả khi đã khóa, **không sửa sơ đồ** → BTC ghi thắng cho đối thủ), **`approve-all`** (chỉ hạng mục chưa khóa; `approved < total` = còn sót ở hạng mục đã khóa).
- **Gỡ:** `DELETE` = gỡ (CLB vẫn thấy `removed:true` + lý do; đang là góc của trận → 409 `REGISTRATION_IN_BRACKET`: loại + bốc lại trước); `DELETE …/cancel` = hủy PENDING nhập nhầm (biến mất hẳn).
- **Đội:** mọi thao tác theo **id trưởng đội**, áp cả đội; gọi theo id thành viên → 400 `REGISTRATION_IS_TEAM_MEMBER`.
- **FE:** `useRegistrationMutation` toast + invalidate `["registrations"]` **và `["categories"]`** (vì số total/approved/pending nằm trong danh sách hạng mục do BE tính). ✅ Vừa sửa: key thành viên `` `${i}-${m.name}` `` (trùng tên không mất dòng); tab "Theo VĐV" có tìm kiếm + phân trang.

### Luồng SƠ ĐỒ 🟡
`GET …/bracket` (chưa bốc: **200 thân rỗng**, FE xử `IBracketResponse | ""`) → `GET …/bracket/setup` (cảnh báo luật, vd tránh cùng CLB) → `POST …/bracket {type: KO|RR, avoid_same_club}` → `POST …/redraw` → `PUT …/slots` (xếp tay KO) / `PUT …/corners` (đổi góc RR) → `POST …/publish`. Sau **publish**, trận được xếp sàn; đổi góc trận RR đã nằm trong lịch công bố → 409 `BRACKET_SCHEDULED`. Còn **mock**: xuất Excel sơ đồ, huy chương (`saveMedalAdjustments`) — nút chỉnh huy chương đã ẩn đến khi BE hỗ trợ.

### Luồng LỊCH / CÂN / TRẬN 🟡
Lịch công bố xong thì **chỉ trận trong lịch đã công bố** mới mở/chấm được (S1 báo `MATCH_NOT_PUBLISHED`). Lịch nháp dùng kéo–thả (`@dnd-kit`); ✅ vừa thêm: **rời trang khi chưa lưu thì hỏi**, **Hủy nháp có hộp xác nhận**.

### Luồng KẾT QUẢ & TỔNG SẮP ✅
`features/competition/results/results-groups.ts` → `withShare` tính hạng + tỉ lệ. ✅ Vừa sửa: **đồng hạng** — cùng (vàng, bạc, đồng) thì cùng hạng, người sau nhảy hạng (1-1-3-3-5); có test.

## A8. Luồng CHẤM ĐIỂM TRỰC TIẾP (trọng tài chính / màn chiếu / giám định) ✅🟡

**3 vai, 3 loại màn:**
| Vai | Route | Làm gì |
|---|---|---|
| Trọng tài chính / bàn | `/headjudge/scoreSystem`, `/headjudge/headJudge` | Bấm giờ, hiệp, OT, nghỉ, y tế, takedown; **duyệt/từ chối** ghép ghế; duyệt phiếu |
| Màn chiếu / TV | `/headjudge/display1,2,3`, `observer`, `tablet` | Chỉ hiển thị đồng hồ + điểm; **không cần đăng nhập** |
| Giám định J1/J2/J3 | `/judge/pairing` (PIN) → `/judge/judgeBoard` | Chấm phiếu của ghế mình và gửi |

**Hai chế độ:**
1. **Mock/dev:** `features/scoring/live-scoring/store.ts` là **Zustand giả vai server realtime** (đồng hồ `RUNNING/PAUSED/IDLE/STOPPED`, `rem`, `t0`; hiệp; OT; y tế; takedown; phiếu `scoring→sent→approved|skipped`; log). F5 là mất.
2. **Venue (thật):** `socket.ts` nối **Socket.IO** tới laptop sân (`VENUE_URL`). Venue giữ trạng thái trận; mỗi tab nhận sự kiện `state` → ghi vào `useLive`. Vai kết nối: `desk | display | pending | judge`; trạng thái nối: `connecting | online | offline | denied`; **đồng hồ**: `nowMs()` = giờ laptop (đo `skewMs` mỗi lần nhận `state`) để mọi màn chạy khớp nhau. Lệnh dùng tên sự kiện MMA (`timer_start`, `submit_pin`, `approve_judge`, `score_update`…), venue trả ack `{ok, code}`. `outbox` = tình trạng hàng lệnh **đang chờ đồng bộ lên cloud**.

**Quy tắc điểm** (`model.ts`): `technical = 2·plus2 + td + str`; `zeroReason`: ra biên ≥ 3 lần hoặc bị trừ điểm ≥ 2 lần → ghi lý do; `judgePoints = win ?? winningPoints(red, blue)`; `scoringKey` = `"OT"` hoặc số hiệp. ⚠️ **Luật Jujitsu chưa chốt — engine đang là MMA.**

**Phía BE scoring (kênh V, header `x-venue-key` ≥ 32 ký tự, không JWT)** 🟡:
1. `GET /venue/day-package?eventId&day` — lấy gói ngày từ competition (S1).
2. `POST /venue/matches/:id/open {openId, match}` — **S1 `match.start` trước, ghi Mongo sau**; trận đã FINISHED → 409 `MATCH_ALREADY_FINISHED`.
3. `PUT /venue/matches/:id/rounds/:round` — lưu phiếu đã duyệt một hiệp vào Mongo (không gọi competition); gửi lại thì ghi đè.
4. `POST /venue/matches/:id/finish` — ghi kết quả Mongo → gửi **E1** (RabbitMQ `competition.match-finished`); 200 khi RabbitMQ đã xác nhận, **503 thì sân gửi lại**.
5. `POST /venue/matches/:id/abort` — S1 `match.abort` rồi xóa phiếu chỉ khi đúng `openId` và chưa có kết quả.

**`openId`** = mã **một lần mở trận** do laptop sinh. Lệnh cũ tới muộn mang `openId` cũ → 409 `STALE_OPEN_ID`. Kết quả đầu tiên của một lần mở là cố định: gửi lại y hệt = 200, khác = 409 `RESULT_ALREADY_RECORDED`.

**Quy ước lỗi cho sân:** 4xx = lỗi nghiệp vụ, **không gửi lại**; 502 = lệch hợp đồng; 5xx khác = **gửi lại đúng lệnh**.

**Câu hay hỏi:** *Mất Internet ở sân?* → tablet nói chuyện với laptop sân qua **LAN**, laptop xếp thao tác vào hàng đợi cục bộ rồi đồng bộ lên cloud khi có mạng (outbox). *Vì sao màn chiếu không cần đăng nhập?* → chạy trên TV/máy chiếu, không có người gõ mật khẩu; chỉ đọc, không ghi. *`venueClient` khác `serviceClient`?* → venue đi thẳng LAN, không qua gateway, không JWT.

## A9. Khu ADMIN CMS (`/admin/…`) 🟡
| Nhóm | Màn | API |
|---|---|---|
| Cửa hàng | `cmsProducts`, `cmsProductNew`, `cmsOrders`, `cmsOrders/[id]` | `/api/commerce/admin/…` |
| Nội dung | `ann` (thông báo theo giải), `cmsVideos` | `/admin/events/:id/announcements`, `/admin/videos` |
| Nhiệm vụ & Xu | `missions` | `/admin/missions` |
| Hệ thống | `cmsAdmins`, `cmsRoles` | `/admin/admins`, `/admin/roles`, `/admin/permissions` |
| PRO | `adEvents`, `adFighters`, `adRanking`, `adReferees` | `/admin/pro/…` (mặc định vẫn mock trừ khi bật `competition/pro`) |

Mẫu dùng chung: `AdminList`, `AdminDetail`, `SchemaFormModal` (form sinh từ schema). ✅ Vừa sửa: id không phải số ở `adReferees/[id]` → `notFound()` thay vì gọi API với `NaN`.

## A10. Trang CÔNG KHAI + SEO + SSR ✅🟡
`/` (chuyển tới `/lich-thi-dau`), `/giai/[eventId]`, `/lich-thi-dau`, `/bang-dau`, `/ket-qua`, `sitemap.ts`, `robots.ts`, `llms.txt`.
- **SSR prefetch:** `lib/server/public-prefetch.ts` (`server-only`) lấy dữ liệu bằng `fetch` + `revalidate` **5 s** (khớp cache nginx 5 s), nhồi vào TanStack Query bằng **đúng `queryKey` của hook**, `dehydrate` → `PublicHydrate` (`HydrationBoundary`) → HTML đầu đã có nội dung; client làm mới mỗi 5 s.
- BE chưa cấu hình / lỗi → `getJson` trả `null`, trang vẫn dựng trạng thái trống, **không làm hỏng build**.
- Giải `is_public=false` → 404 (không lộ giải ẩn có tồn tại).
- Lịch công khai có `schedule-viewer` (đồng hồ re-render mỗi giây, `memo` thẻ sàn).
- ✅ Vừa sửa: nút "Về bàn điều hành" chỉ hiện khi **đã đăng nhập** (`useSyncExternalStore` đọc cookie).

## A11. Fan trên web: `/dang-ky` + Nhiệm vụ 🟡
`features/identity/auth/register.ts` (+ test) → `POST /api/identity/auth/register`. `features/identity/missions` (`MissionsList`) → **admin** CRUD nhiệm vụ. Phía fan dùng nhiệm vụ nằm ở **app** (mục C7).

## A12. Test / lint / CI ✅
- `npm run lint` = `tsc --noEmit` + `scripts/check-ui.mjs` (hiện còn 4 lỗi R2 bo góc **có sẵn từ master** ở `design.css`, không phải do thay đổi mới).
- `npm test` (vitest + jsdom + Testing Library): **24 file / 106 test** qua (có `validate`, `filters`, `results-groups`, `PageStates`, `ResultsTallyTab`, `DashboardView`…).
- Docs nộp bài: `docs/bao-cao-btl.md`, `yeu-cau-ky-thuat.md`, `kiem-thu-va-hieu-nang.md`, `hosting.md`.

## A13. Các lỗi đã sửa (để kể với thầy) ✅ — chi tiết ở `docs/hoc-sua-loi-btc.md`
| Nhóm | Sửa gì | File chính |
|---|---|---|
| Trạng thái tải/lỗi | `queryGate(...queries)`: lỗi → `PageError` có Thử lại; đang tải → `PageLoading`; không còn trang trắng hay số 0 | `components/layout/PageStates.tsx` |
| Chưa có giải | `NoEventState` ("Chưa có giải đấu nào" + nút Tạo giải) | `events/components/NoEventState.tsx` |
| Bàn phím | `clickableRow` (Tab + Enter/Space), `aria-label` ô lọc, viền focus | `ui/Table.tsx`, `design.css` |
| Kiểm dữ liệu | SĐT VN, CCCD 12 số, ngày sinh ≤ hôm nay, năm sinh TT, trim tên | `lib/validate.ts` (+test) |
| Xác nhận | Khóa đăng ký hỏi lại; Hủy nháp lịch hỏi lại; rời trang chưa lưu có cảnh báo | `WeightsView`, `ScheduleView`, `store/unsaved.ts` |
| Hiển thị | Ngày giữ năm + giờ; nút lọc ghi số bộ lọc; ngày trận đủ năm | `ApprovalView`, `matches/model.ts` |
| Logic | Lọc giờ "từ ≤ đến"; "Xóa bộ lọc" xóa cả lọc CLB; id sai → 404; đồng hạng huy chương | `MatchesView`, `AthletesView`, `app/…/[id]/page.tsx`, `results-groups.ts` |
| Phân quyền hiển thị | Ẩn "Về bàn điều hành" với khách | `PublicFrame.tsx` |
| Chưa làm có chủ đích | Phân trang/STT cho `events` (chờ `Pager` của Quân), thêm ô **đai** (module 6, là tính năng) | — |

---

# PHẦN B — BACKEND (`BE_Web/BE-Jujitsu`)

## B1. Công nghệ & cấu trúc 🟡
Node 24, TypeScript, **NestJS 11**, **Nx 24**; Postgres 17 (TypeORM) + MongoDB 8 (Mongoose) + Redis 7.4 + RabbitMQ 4.4 + Socket.IO; JWT RS256 + JWKS; thanh toán **SePay**; nginx + certbot; Docker Compose; Google Cloud asia-southeast1.
```
apps/  gateway · identity · competition · commerce · scoring
libs/  guards (auth.guard, jwks.verifier, admin-route-scanner) · configuration (redis, typeorm, swagger, env) ·
       contracts (error-body, permissions ~1200 dòng) · middlewares (request-logger) · constants · decorators · interceptors · messaging · utils
mỗi app: core/ (database, health, admin-routes) · common/ · features/<tên>/{controller,service,entities,dto}
```
**Quy ước:** import `@org/<lib>/<file>` (không có `index.ts`); hợp đồng là `abstract class` (giữ được lúc chạy, `interface` thì mất); không lớp repository riêng; mọi lời gọi ra ngoài có **timeout**, **chỉ retry ở một tầng**; luồng nhiều bước có **saga/bước bù trừ**.
**CI/CD:** push `main` → lint, test, build, image → Coolify deploy lên VPS thật (`api.aixstar.bond`). Trước commit: `npx nx run-many -t lint test build typecheck` và `npx nx sync:check`. Đổi schema: sửa entity → `migration-generate` → `nx test` (chạy migration lên `*_test`).

## B2. Bảng giao tiếp giữa service (danh sách ĐÓNG) 🟡
| Mã | Kiểu | Hướng | Mục đích |
|---|---|---|---|
| S1 | TCP đồng bộ, timeout 3 s (cổng 4002) | scoring writer → competition | Mở/hủy trận, lấy gói ngày; không xác thực → chỉ mạng nội bộ |
| S2 | TCP đồng bộ 3 s | commerce → competition | Hỏi trạng thái ngày thi đấu (vé) |
| E1 | RabbitMQ | scoring → competition | Trận đã chốt kết quả; competition ghi và đẩy người thắng sang trận kế |
| E2 | RabbitMQ + outbox | competition → commerce | Ngày thi đấu bị hủy/đổi lịch |
| V | HTTPS + `x-venue-key` | laptop sân → gateway → scoring writer | Đồng bộ thao tác chấm điểm |
| W1 | Webhook | SePay → gateway → commerce | IPN thanh toán |

**E1 xử lý lỗi:** nghiệp vụ → `nack(false,false)` vào DLQ; hạ tầng → `reject(true)` thử lại; **cấm nack requeue vô hạn**.

## B3. GATEWAY 🟡
`main.ts` (5 bước theo thứ tự `app.use`): `request-logger` (sinh `x-request-id` **mới**, bỏ mã client gửi) → CORS có credentials → `access-token-check` (kiểm chữ ký JWT bằng JWKS; sai → 401, không tải được JWKS → 503) → **xóa mọi `x-user-*` client gửi** (chống giả mạo danh tính) → proxy `/api/<service>/**` (timeout 10 s; 503 khi service tắt, 504 khi quá giờ).
- `bodyParser:false`: gateway không đọc body, để proxy chuyển nguyên.
- Gateway **không kiểm quyền**, chỉ kiểm chữ ký; quyền do guard từng service.
- `TRUST_PROXY_HOPS` đặt **số hop** (không `true`) để lấy đúng IP thật (dùng cho khóa đăng nhập).
- `SERVICE_ROUTES` + `stripName` (identity vẫn prefix `api`).

## B4. IDENTITY (service có nghiệp vụ nhiều nhất) ✅🟡 ⭐⭐
**Dữ liệu:** `users` (fan, id `us_…`), `admins`, `roles`, `permissions` (+ bảng nhiệm vụ & sổ cái Xu). **Redis:** phiên, khóa đăng nhập, cache hồ sơ 1 giờ.

**Route:**
| Nhóm | Route | Guard |
|---|---|---|
| Fan | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`; `GET, PATCH /me` | `@Public` / `@UserRoute` |
| Admin | `POST /admin/auth/login` (refresh qua cookie), `GET /admin/me` | `@Public` / `@AdminRoute` |
| Fan nhiệm vụ | `GET /me/missions?period=`, `POST /me/missions/:code/progress`, `/claim`, `GET /me/wallet`, `GET /me/streak`, `POST /me/streak/claim` | `@UserRoute` |
| Công khai | `GET /.well-known/jwks.json` | `@Public` |

**Đăng nhập (`loginWithPassword`):** kiểm khóa → `findAccountByEmail` (`lower(email)`, `select passwordHash`) → **luôn 1 lần `bcrypt.compare`** (hash giả khi không có email) → `LoginAttemptsService` (Lua: 5 lần/15 phút → khóa 10 phút, khóa theo `loại + email + IP`) → `SessionService.createSession` → `TokenService.signAccessToken`.

**Phiên (Redis + Lua):** tạo/xoay/kết thúc nguyên tử; tối đa **5 phiên**/tài khoản; trạng thái refresh: `ROTATED / GRACE(15 s) / REUSE / DENIED / INVALID`; refresh sống **7 ngày**, xoay **không** kéo dài hạn. Refresh luôn đọc Postgres (không cache) → tài khoản vừa bị khóa không lấy được token mới.

**Access token chứa:** `sub, type, sid`; admin thêm `roles, perms`; **không** có tên/email. Đổi quyền phải chờ token mới (tối đa 15 phút) — FE bù bằng cách tải lại `/admin/me` khi gặp 403.

**Phân quyền (`libs/guards`):** `AccessTokenGuard` mặc định chặn; route phải khai `@Public()` / `@UserRoute()` / `@AdminRoute('<MÃ>'|'ANY_ADMIN'|'SUPER_ADMIN')`; quên → **403 `ROUTE_ACCESS_NOT_DECLARED`**. Admin token gọi route fan (và ngược lại) → bị chặn do so `user.type`. Lúc khởi động `AdminRouteScanner` đối chiếu route với danh mục quyền; lệch thì **app không chạy**. `PermissionSyncService` ghi danh mục vào bảng `permissions` (quyền bị bỏ khỏi danh mục **không bị xóa**).

**Nhiệm vụ & Xu (fan):** nhiệm vụ theo kỳ (`DAILY`…), mỗi nhiệm vụ có `progress` và `status` (đến `CLAIMED` khi nhận thưởng); `reportProgress(code, ref)` báo đã làm một lần; `claimMission` trả `{reward, balance}`; ví Xu + giao dịch gần nhất; **chuỗi 7 ngày** (`STREAK_REWARDS`) → `claimStreak`. Xu **chỉ để hiển thị**, không đổi được gì.

## B5. COMPETITION 🟡
13 feature: `clubs, athletes, disciplines, events, categories, registrations, brackets, matches (consumer E1 + TCP S1), schedules (TCP gói ngày), referees, event-referees, videos, announcements (Mongo + FCM)`, `athlete-profiles` (công khai), `pro` (leagues, events, bouts, fighters, rankings, point-rules).
- **Route công khai** (`@Public`, chỉ giải `is_public`): `GET /public/events`, `/public/events/:id`, `…/categories`, `…/announcements`, `…/schedule`. Giải ẩn/không có → **404 `EVENT_NOT_FOUND`**.
- **Lịch công khai** trả `days[] → slots[] → matches[]`, `live_match_ids` (đang `FIGHTING`), `not_published:true` khi chưa công bố; góc chưa có người → `red/blue = null` kèm `red_feeder_bout` ("Thắng trận #x").
- **Tuổi** tính theo **năm bắt đầu giải theo giờ VN**; xóa là **xóa mềm**; PATCH chỉ trường đổi.
- ⚠️ BE **chưa có** route công khai cho **kết quả/sơ đồ/trận** (README doc ghi; FE có phần còn mock — xem commit `fix(results): load podiums and medal tally from the real results API`, kiểm lại hiện trạng trước khi trả lời chắc).

## B6. COMMERCE (cửa hàng) 🟡
**Máy trạng thái đơn:** `PENDING_PAYMENT (giữ hàng 15 phút) → PAID → APPROVED → SHIPPING → DELIVERED → COMPLETED`; nhánh hủy: chưa trả → `CANCELLED` (hàng về kho ngay); đã trả mà hủy → `REFUND_PENDING → REFUNDED` (admin bắt buộc nhập **mã giao dịch hoàn**); IPN tới đơn đã hủy cũng → `REFUND_PENDING`. Job `ExpirePendingOrdersJob` hủy đơn quá hạn (`CANCELLED` bởi `SYSTEM`).
**Quy tắc:** giỏ ở **Redis**, hết hạn 30 ngày; phí ship cố định **30.000đ** (chỉ tính khi có hàng); tối đa 99 cái/món, **50 món**; kho chỉ trừ lúc **đặt đơn** (giỏ không giữ hàng); `Idempotency-Key` **bắt buộc** khi đặt đơn.
**Mã lỗi:** `OUT_OF_STOCK`, `VARIANT_NOT_FOR_SALE`, `CART_EMPTY`, `CART_FULL`, `ORDER_STATUS_INVALID`, `ORDER_PAYMENT_EXPIRED`, `PRODUCT_HAS_SALES` (không xóa sản phẩm đã bán — ngừng bán thay thế).
**Vé (tickets):** chưa dựng (không có ở BE lẫn FE).

## B7. SCORING 🟡
Một codebase, **ba vai**: `writer` (3005, ghi điểm + kênh V), `live` (3003, Socket.IO phát điểm cho hàng nghìn người xem, **chưa có**), `venue` (tại sân, Redis cục bộ + đồng hồ + PIN, **chưa có trong repo BE này**). Dữ liệu Mongo `match_scores`. CMS tra phiếu: `GET /admin/events/:id/scores?bout=` (quyền `MATCH_SCORES_VIEW`). `Docs/core-cham-diem.md` là tài liệu của **hệ cũ `mma-be` (Sails)**, chỉ tham chiếu thiết kế.

## B8. Năng lực thiết kế (số hay bị hỏi) 🟡
~800.000 tài khoản; 16.000 user đồng thời; 12.000 kết nối xem điểm trực tiếp; ~1.070 req/s đọc lịch tại nginx → ~210 req/s tới service nhờ cache 5 s; mở bán vé ~2.000 req/s tại nginx → tối đa 400 req/s vào thanh toán; chấm điểm 16 thao tác/s/giải (4 thảm × 4 giám định); mô hình **N+1** = 12 instance. **Đây là ước tính thiết kế, kiểm chứng bằng load test** — đừng nói như số đo thật.
**Chống bán vượt vé:** Postgres giữ chỗ có thẩm quyền + Redis chặn sớm + rate limit nginx + webhook idempotent + đối soát định kỳ.

---

# PHẦN C — APP MOBILE `jujistu-app` (người hâm mộ) ✅

> Đã đọc code thật tại `C:\Users\Microsoft\Documents\ReactNative\jujistu-app` (67 commit, nhánh `master`): lớp mạng, xác thực,
> điều hướng, shop, giải đấu, VĐV, nhiệm vụ và README từng feature. Chưa chạy app trên máy/emulator.
> Muốn đối chiếu với BE, đọc cùng `BE-Jujitsu/Docs/api-commerce-user.md`.

## C0. Công nghệ và "cái gì thật, cái gì giả"

| Hạng mục | Giá trị (`package.json`) |
|---|---|
| Nền tảng | **React Native CLI 0.87.1** (không phải Expo), React 19.2.3, TypeScript 6, Android + iOS, `com.jujistu.app` |
| Điều hướng | `@react-navigation/native` 7 + `native-stack` |
| Dữ liệu server | **TanStack Query 5** (cùng thư viện với web) |
| Style | **NativeWind 4** (Tailwind trên RN) + token theme riêng (`shared/theme`) |
| Lưu token | **`react-native-keychain`** (Keychain iOS / Keystore Android) |
| Thanh toán | **`react-native-webview`** (trang SePay) |
| Video | `react-native-video`; animation `reanimated` + `worklets` |
| Chất lượng | `npm run verify` = prettier + eslint + `architecture:check` + `tsc` + jest; husky + commitlint (commit chuẩn conventional) |
| Môi trường | `JUJISTU_ENV=development|staging|production` (`src/shared/config/appConfig.ts`, sai tên thì ném lỗi ngay) |

**Mức thật/giả theo từng feature** (quan trọng khi bị hỏi "app đã nối BE chưa"):

| Feature | Dữ liệu | Ghi chú |
|---|---|---|
| `auth` | ✅ **BE thật** (identity) | email + mật khẩu; **không OTP** (BE không có) |
| `shop` | ✅ **BE thật** (commerce) | sản phẩm, giỏ, đơn, SePay |
| `missions` | ✅ **BE thật** (identity) | nhiệm vụ, ví Xu, chuỗi đăng nhập |
| `athletes` | ✅ **BE thật** (competition `/public/athletes`) | hồ sơ công khai |
| `tournaments` | 🟡 **nửa thật**: danh sách giải + **lịch** thật; tab **Kết quả** và **Tổng sắp** vẫn là dữ liệu tĩnh | `REMOTE_TABS = ['Lịch thi đấu']` |
| `home` | tĩnh (`home-content.ts`) | chỉ ghép các mục, không có state từ server |
| `videos` | tĩnh (`video-content.ts`) + player thật | chưa gọi `/admin/videos` của BE |
| `tickets` | **mock** (nút trả tiền là một cái timer; vé lưu trong bộ nhớ) | BE cũng chưa có vé |
| `notifications` | **mock** (`notification-content.ts`) | **không có FCM / push thật** trong code app |

> ⚠️ **`production` chưa có địa chỉ API**: `apiBaseUrl: null` (chỉ `development` và `staging` trỏ `https://api.anhpddev.com`). Khi không có
> URL, `http-client` rơi về `mock-api.ts`, mà mock này chỉ có đáp án dựng sẵn cho auth và system. Nên bản build production hiện **chưa dùng được các feature thật**.
> Cũng cần nói rõ: BE doc dùng `api.aixstar.bond`, app dùng `api.anhpddev.com` — hai tên miền của cùng nhóm, hỏi lại cái nào là chính thức.

## C1. Kiến trúc thư mục và luật phụ thuộc (giống tinh thần web)

```
src/
├─ app/          chỉ khởi động + điều hướng + providers (KHÔNG chứa màn hình của feature)
│   ├─ bootstrap/ navigation/ (RootNavigator, MainNavigator, AuthNavigator, routes, use-require-auth) providers/ (AppProviders, ApiAccessTokenBridge)
├─ features/<x>/ screens · components · hooks · services · data · types · index.ts   (x = auth home videos tournaments athletes tickets shop missions notifications)
├─ ui/           atoms · molecules · organisms · templates  (design system, không nghiệp vụ)
└─ shared/       config · services/api (HTTP, token, refresh) · theme · logger (có redact) · errors · hooks
```
**Luật (AGENTS.md, ép bằng `npm run architecture:check` trong CI):**
- Luồng dữ liệu bắt buộc: **Screen → feature hook → feature service → `apiRequest` → BE.** Màn hình/component **không** gọi `fetch`, không import service, không biết `queryKey`/`queryFn`.
- Hook giữ TanStack Query (cache key, invalidate); service là hàm async thuần: gọi endpoint, **parse DTO `snake_case` sang model của feature** (UI không phụ thuộc dạng snake_case của BE).
- Feature chỉ được import chính nó + `ui` + `shared`; **feature không import feature khác**; `app` gọi feature qua `@jujistu/features/<x>` (file `index.ts`), không import sâu. Điều hướng giữa feature đi bằng callback `on*` do `MainNavigator` nối.
- Mọi đường dẫn API nằm một chỗ: `shared/services/api/paths.ts` (`AUTH_API_PATHS`, `COMMERCE_API_PATHS`, `MISSION_API_PATHS`, `TOURNAMENT_API_PATHS`, `ATHLETE_API_PATHS`).
- ADR đáng nhớ: **0020** (email + mật khẩu với identity API, **thay thế ADR-0007** passwordless OTP vì BE không có OTP — kiểm lại trên Swagger ngày 08/12/2026), **0009** (splash chờ đúng tín hiệu sẵn sàng, không delay cố định), **0013** (ranh giới hooks cho API), **0019** (đường nối dữ liệu mock cho các màn chưa có BE).

**So với web:** cùng ý tưởng `features/*` + hook + service/api + TanStack Query, nhưng app dùng `fetch` (không axios), React Navigation (không App Router), Keychain (không cookie), và **không có Zustand/Context toàn cục** — trạng thái đăng nhập suy ra từ `tokenManager` + cache `currentUser` của Query.

## C2. Khởi động và điều hướng ✅

- `RootNavigator`: một **stack gốc** có `Main` và (chỉ khi **chưa đăng nhập**) `Auth` (animation `slide_from_bottom`). **Khách vẫn vào `Main` xem được**; hành động cần tài khoản gọi `useRequireAuth().requireAuth(action)` → chưa đăng nhập thì `navigate(Auth → Login)`, đăng nhập rồi mới chạy `action`.
- **Màn khởi động** chỉ biến mất khi đủ 5 điều kiện: `!isInitializing`, `loadingReady`, đã hiện tối thiểu `MIN_LOADING_VISIBLE_MS = 4000` ms, `navigationReady`, `destinationReady`; sau đó mờ dần 240 ms (ADR-0009).
- `MainNavigator`: **5 tab dưới** — Trang chủ, Shop, Giải đấu, VĐV, Nhiệm vụ (`bottom-navigation-items.ts`). Tab do `activeTab` state quản lý; tab đã mở được giữ nguyên (`visited` set + pane ẩn) nên không mất trạng thái. Ngoài tab là các màn stack: `ShopCheckout`, `ShopOrders`, `ShopOrderDetail`, `TournamentDetail`, `AthleteJourney`, `Tickets`, `MyTickets`, `Videos`, `VideoPlayer`.
- `HomeScreen` **không biết điều hướng đi đâu**: chỉ phát `onPressProduct`, `onPressAthlete`... và `MainNavigator` quyết định (đổi tab hoặc `navigate`). Chuông thông báo → `handleNotificationTarget` ánh xạ `target` sang tab/màn.

## C3. Luồng ĐĂNG NHẬP / TOKEN trên app ✅ (đối chiếu với web ở A2)

**Đăng nhập** (`features/auth/hooks/sign-in.ts`, dùng chung cho `useLogin` và `useRegister`):
```
LoginScreen → useLogin → signIn() 
  → auth-service.login: POST /api/identity/auth/login {email,password}   (header bỏ token + bỏ xử lý 401)
  → parseTokenData → tokenManager.saveTokens({accessToken, refreshToken})  → Keychain service "com.jujistu.auth" (JSON)
  → getCurrentUser: GET /api/identity/me → parseUserProfile (full_name → displayName)
  → queryClient.setQueryData(currentUser)  → useAuthSession báo "authenticated" → rời stack Auth
  (lỗi ở bước /me → clearTokens: không bao giờ giữ nửa phiên)
```
- **Đăng ký:** `POST /auth/register {email,password,full_name,phone?}` → BE trả hồ sơ **không có token** → app **tự đăng nhập ngay** bằng chính thông tin đó (không OTP). Ô đồng ý chính sách **không tích sẵn** (Luật 91/2025/QH15, NĐ 356/2025).
- **Khởi động lại app:** `useAuthSession` đọc token từ Keychain (`tokenChecked`, `hasToken`) → nếu có thì `useCurrentUser(enabled: hasToken)` → `isInitializing` cho tới khi xong; trạng thái `initializing | authenticated | guest`.
- **Đăng xuất:** `useLogout` xóa token và cache **trong `onSettled`**, kể cả khi server báo lỗi (`clearAuthCache` đặt user = null, vì xóa query thì observer đang mount bị cũ).
- **Xóa tài khoản:** `deleteAccount()` **cố ý ném lỗi** (BE chưa có route cho fan); UI chưa bấm tới được — không báo thành công giả.

**Xử lý 401 và refresh** (`http-client.ts` + `ApiAccessTokenBridge.tsx` + `refresh-token.ts`):
```
request → 401 → (không phải request "skip" và còn quyền retry) → unauthorizedHandler
  → refreshAccessToken(refreshFn)   ← SINGLE-FLIGHT: biến inflightRefresh, nhiều request 401 cùng lúc chỉ gửi MỘT refresh
  → POST /auth/refresh {refresh_token}  → saveTokens(cặp MỚI, thay cặp cũ — BE xoay vòng)
  → retry đúng request cũ MỘT lần (performApiFetch(..., false))
  → refresh lỗi → clearTokens + ném lỗi, KHÔNG lặp
```
`login`, `register`, `refresh` gửi hai header cờ (`x-skip-access-token`, `x-skip-unauthorized-handler`) để không đính token và không rơi vào vòng 401 → refresh → 401.

| | Web admin | App fan |
|---|---|---|
| Cất refresh token | cookie **HttpOnly** (`vijj_admin_rt`) | **Keychain/Keystore**, trong body response |
| Cất access token | bộ nhớ + cookie `vijj_admin_at` (cho `proxy.ts`) | cùng Keychain (JSON hai token) |
| Gộp refresh đồng thời | `refreshInFlight` (axios) | `inflightRefresh` (fetch) — **cùng ý tưởng** |
| Chặn route | `proxy.ts` + guard BE | `useRequireAuth` (chỉ UX) + guard BE |
| Gọi route công khai | không token | `skipAuth: true` |

> ⚠️ Mình **chưa kiểm** đường cập nhật giao diện sau khi refresh thất bại (token bị xóa nhưng `hasToken` trong `useAuthSession` còn cũ tới lần mở app sau) — hỏi/đọc lại trước khi khẳng định app "tự đăng xuất đúng".

## C4. Lớp mạng dùng chung (`shared/services/api`) ✅
- `apiRequest` dùng **`fetch`**, timeout **30 s** (`API_TIMEOUT_MS`) bằng `AbortController` (gộp với signal của caller); `204` → `undefined`; body object → `JSON.stringify`; `FormData` giữ nguyên.
- Lỗi → `normalizeHttpError`: 400/409/422 → `ValidationError`, 401 → `AuthenticationError`, 403 → `ForbiddenError`, 404 → `NotFoundError`, 429 → `RateLimitError`, ≥500 → `ServerError`; rớt mạng → `NetworkError`. (Giống `ApiError.kind` của web.)
- Log có **redact**: header `Authorization` in ra là `Bearer [REDACTED]` (`logger/redact.ts`).
- `QueryClient` (`query-client.ts`): `staleTime` **5 phút**, query **retry 2**, **mutation không retry**, `refetchOnWindowFocus: false` (RN không có tab trình duyệt), `refetchOnReconnect: true`. Cùng quy tắc "mutation không retry" như web.
- `paths.ts` còn khai `USER_API_PATHS` (`/api/users/profile`) và `SYSTEM_API_PATHS` (`/api/system/app-version`): đây là đường dẫn cho mock; BE identity dùng `/api/identity/me`. Đừng nhầm.

## C5. Luồng MUA HÀNG (code thật) ✅
```
ShopScreen → useShop → GET /commerce/public/products?limit=100 (skipAuth; lọc + tìm KIẾM chạy trên client)
  chip lọc theo tag HOT/POPULAR/NEW (API không có danh mục)
  ShopProductCard → ShopProductSheet (chọn biến thể + số lượng) hoặc "thêm nhanh" nếu chỉ 1 biến thể
  → PUT /commerce/me/cart/items/:variantId {quantity}   ← số lượng TUYỆT ĐỐI, 0 = bỏ; trả cả giỏ → UI vẽ lại từ response
  ShopCartSheet (tổng tiền do server tính) → ShopCheckoutScreen (form giao hàng)
  → POST /commerce/me/orders  + header Idempotency-Key  → đơn PENDING_PAYMENT
  → POST /commerce/me/orders/:code/checkout → HTML tự submit form SePay → nạp vào WebView
  → WebView điều hướng tới URL chứa "/payments/sepay/return/" → đóng WebView → POLL GET /me/orders/:code
```
**`useShopCheckout`** (máy trạng thái `form → opening → paying{html} → confirming → result{order}`):
- **Idempotency-Key** do app sinh **một lần** cho mỗi lần mở màn (`ord-<thời gian base36>-<ngẫu nhiên>`, nằm trong `useRef`); đơn đã tạo được cache trong `order.current` → **thử lại thanh toán dùng lại đơn cũ, không bao giờ tạo đơn thứ hai** (kể cả khi lần đầu tạo xong mà mở thanh toán lỗi).
- Body đặt đơn chỉ có `delivery_info` (**không gửi `variant_ids`** → luôn đặt cả giỏ).
- **Polling:** `POLL_MS = 2000`, `POLL_TRIES = 15` (≈ **30 giây**); một lần poll lỗi không phải lỗi cuối; dừng khi `status` khác `PENDING_PAYMENT`; dừng cả khi màn bị đóng (`alive` ref). Xong thì invalidate giỏ + danh sách đơn.
- `handleNavigation(url)`: chỉ xử lý khi URL chứa `RETURN_MARKER = '/payments/sepay/return/'` **và** bước đang là `paying` (tránh chạy hai lần).
- Mở từ đơn có sẵn (`orderCode`): `ShopOrderDetailScreen` → "Thanh toán lại" → cùng `ShopCheckoutScreen`; đơn không còn `PENDING_PAYMENT` thì hiện luôn kết quả.
- **Đơn:** `ShopOrdersScreen` (`GET /me/orders?page&limit=20`) → `ShopOrderDetailScreen` (trạng thái, món, giao hàng, **đồng hồ đếm ngược** `PendingCountdown`, hủy khi chưa trả, nút "Đã nhận hàng" khi `DELIVERED`).
- `getProduct` (GET `/public/products/:id`) có trong service nhưng **chưa màn nào dùng** vì danh sách đã đủ trường.
- Cần native module WebView: cài xong phải build lại app.

**Đối chiếu BE:** khớp từng bước với `api-commerce-user.md` (mục 3–7); hằng số 2 giây / 30 giây giống gợi ý của BE.

## C6. Giải đấu và VĐV ✅
**Giải (`tournament-service.ts`):** `GET /competition/public/events` (không token) → `parseTournament`:
- `status`: `UPCOMING → upcoming`, `LIVE → live`, `ENDED → done`. ⚠️ Trạng thái giải ở BE là **`UPCOMING / LIVE / ENDED`** (enum Postgres `events_status_enum`), không có `ONGOING`.
- Ngày tính theo **UTC+7** (`vnDate`: cộng 7 giờ trước khi cắt `YYYY-MM-DD`), vì BE trả UTC.
- API **không có** cấp độ, ngày kết thúc, loại hình, đơn vị tổ chức → app **đoán cấp độ từ tên giải** bằng regex (`quốc gia`, `quốc tế|asiad`, `mở rộng`, `clb`, `trẻ`) — có comment `shortcut`; `disciplines`, `organizer` để trống; `hasFullDetail: false`.
- **Lịch:** `GET /competition/public/events/:id/schedule` → `ngày → sàn → trận` → mỗi trận một dòng, nhãn `FINISHED → "ĐÃ XONG"`, `FIGHTING → "ĐANG ĐẤU"`, còn lại `"CHƯA ĐẤU"`; góc chưa có người hiện **"Chưa xác định"**; sắp theo giờ; tab ngày hiện `dd/MM` và "N sàn". Chưa công bố lịch thì ngày rỗng.
- Tab **Kết quả** / **Tổng sắp**: dữ liệu tĩnh (`buildResults`, `buildMedalTable`); `use-tournament-detail` nhận `today` và `nowMinutes` tiêm được để test không phụ thuộc giờ thật.

**VĐV (`athlete-service.ts`):** `GET /competition/public/athletes` + `/public/athletes/:id`. Code đọc **mỗi trang 100, tối đa 10 trang** (`PAGE_SIZE=100`, `MAX_PAGES=10`); README feature còn ghi "một trang 100" nhưng commit `7fc4981` đã sửa thành "load every page" — **tin code**. Chip loại hình lấy từ mã loại hình của BTC; "spotlight" = VĐV nhiều HCV nhất; chưa có đai, ảnh, mốc sự nghiệp nên hero ẩn; **API không bao giờ trả CCCD hay ngày sinh** (bảo vệ dữ liệu cá nhân). Mở hồ sơ → tính một bước nhiệm vụ "xem VĐV".

## C7. Nhiệm vụ, Xu, chuỗi đăng nhập ✅
- Gọi: `GET /identity/me/missions?period=DAILY|WEEKLY`, `GET /me/wallet`, `GET /me/streak`, `POST /me/missions/:code/progress {ref}`, `POST /me/missions/:code/claim`, `POST /me/streak/claim` (`mission-service.ts`, parse chặt: sai kiểu thì ném "Malformed …").
- **Máy trạng thái (server là nguồn sự thật):** `IN_PROGRESS → CLAIMABLE → CLAIMED`; trên UI `todo → claimable → claimed` (nhiệm vụ do server tự đếm hiện `pending`). Mọi lần nhận thưởng/ghi tiến độ đều **refetch** nhóm query `['missions']`.
- **Hai kiểu theo dõi** (`tracking`): `SYSTEM` (server tự đếm, vd đăng nhập, mua hàng) và `CLIENT` (app báo). Báo bằng `trackMission(action, ref)` trong `shared/hooks/use-track-mission.ts`: **fire-and-forget**, lỗi/khách chưa đăng nhập/nhiệm vụ đã xong đều im lặng; lấy danh sách DAILY + WEEKLY, tìm nhiệm vụ `CLIENT` còn `IN_PROGRESS` đúng `action` (`WATCH_VIDEO`, `VIEW_ATHLETE`, `WATCH_LIVE`) rồi `POST progress`. `ref` được làm sạch: chỉ `[A-Za-z0-9_.:-]`, tối đa **64 ký tự**; server bỏ qua `ref` đã đếm. Nó nằm ở `shared` vì feature không được import feature khác.
- Điểm được đếm ở: mở hồ sơ VĐV, và **xem video đủ 30 giây** trong player. Nhiệm vụ chưa có màn (luật, live) thì **bấm một lần = một bước mỗi ngày**.
- Ví Xu dùng chung giữa Home và Nhiệm vụ qua `MainNavigator`. **Xu chỉ hiển thị**, chưa đổi được gì. Lần gọi đầu tiên mỗi ngày của `listMissions` đã tính là "đăng nhập hôm nay".
- Khách chưa đăng nhập: màn hiện lời mời đăng nhập, **không gọi gì**.

## C8. Video, vé, thông báo (chưa nối BE) ✅
- **Video:** `VideoLibraryScreen` (tìm kiếm + tab thể loại) → `VideoPlayerScreen` → `useVideoPlayback` giữ `paused/muted/rate/buffering/progress/error`; **tạm dừng khi app rời foreground** (`AppState`); nút thử lại tăng `reloadKey` để player mount lại sạch. Dữ liệu tĩnh.
- **Vé:** chọn suất → khu → ghế/số lượng → `TicketConfirmSheet` → "trả tiền" (chỉ là timer) → vé lưu trong `ticket-store` (bộ nhớ) → `MyTicketsScreen`. Có chủ ý hiện giá, tóm tắt đơn, điều kiện hủy **trước** khi trả (Luật 122/2025). Khi BE có vé: đặt lời gọi vào một service, giữ nguyên màn.
- **Thông báo:** chuông ở Home mở bottom sheet; `hasUnread` xóa khi mở; chọn mục → báo `target` ra ngoài. **Không có FCM, không có đăng ký token thiết bị** (tìm `firebase`/`messaging` trong `src`, `package.json`, `build.gradle` không thấy). Trong khi BE (`announcements`) đã có `send_push` bắn FCM → **đây là chỗ chưa nối giữa BE và app**.

## C9. Điều cần nói thẳng với thầy về app
1. App nối BE thật cho **đăng nhập, shop, nhiệm vụ, VĐV, giải (danh sách + lịch)**; còn **vé, thông báo, video, kết quả, tổng sắp là dữ liệu tĩnh/mock** có chủ đích (ADR-0019, mỗi màn có "mock seam").
2. **Build `production` chưa có `apiBaseUrl`** → cần điền trước khi ra bản phát hành.
3. **Không có push (FCM)** dù BE đã có.
4. **Xóa tài khoản** chưa làm được vì BE chưa có route, dù luật yêu cầu (Luật 91/2025 Điều 14).
5. Sau khi refresh thất bại, đường cập nhật giao diện chưa được kiểm (mục C3).

---

# PHẦN D — 5 LUỒNG XUYÊN SUỐT (vẽ được trên giấy)

### D1. Admin đăng nhập → vào `/btc/dash`
`LoginView → login() → gateway → identity → bcrypt/Lua/JWT → cookie rt + body at → saveAccessToken → /admin/me → session → proxy.ts (jwtVerify bằng JWKS + areaAllows) → AppLayout → DashboardView (queryGate đủ dữ liệu)` ✅

### D2. Một VĐV từ đăng ký đến huy chương
`/btc/clubs` (tạo CLB) → `/btc/athletes` (hồ sơ) → `/btc/register` (PENDING) → `/btc/approval` (CONFIRMED + snapshot) → `/btc/lock` (khóa) → `/btc/draw` (KO/RR → publish) → `/btc/schedule` (xếp sàn, publish) → `/btc/weighList` (cân, chốt) → `/headjudge/scoreSystem` + `/judge/judgeBoard` (chấm) → V: open/rounds/finish → E1 → competition ghi kết quả → `/btc/standings` (đồng hạng) → `/ket-qua` (công khai)` 🟡

### D3. Fan mua hàng trên app
Mục C5 (luồng mua hàng, code thật của app). Phía BTC: `/admin/cmsOrders` duyệt → giao → hoàn tất; hủy đơn đã trả → `REFUND_PENDING` → BTC chuyển khoản hoàn + nhập mã giao dịch → `REFUNDED`. 🟡

### D4. Chấm một trận tại sân (mất mạng vẫn chạy)
Laptop sân tải `day-package` (S1) → `open {openId}` (S1 `match.start` → Mongo) → tablet J1/J2/J3 nhập PIN → ghép ghế (bàn duyệt) → chấm → gửi phiếu → bàn duyệt → `rounds` (Mongo) → `finish` (Mongo + E1 RabbitMQ) → competition đẩy người thắng sang trận kế. Mất Internet: LAN vẫn chạy, laptop xếp **outbox** rồi đồng bộ lên khi có mạng; `outbox` hiện trên màn. 🟡

### D5. Trang công khai có dữ liệu ngay khi tải
Server (`public-prefetch`, `revalidate 5 s`) → `dehydrate` đúng `queryKey` → HTML có nội dung → `HydrationBoundary` → client làm mới 5 s. BE lỗi → `null`, trang trống nhưng **không hỏng build**. ✅

---

# PHẦN E — KẾ HOẠCH HỌC 7 NGÀY

| Ngày | Việc | Kết quả tự kiểm |
|---|---|---|
| 1 | Mục 1–2 (bản đồ + thuật ngữ) · chạy `npm run dev`, bấm hết `/btc`, `/admin`, `/headjudge`, `/judge/pairing` | Vẽ lại sơ đồ mục 1 không nhìn; giải thích 10 thuật ngữ bất kỳ |
| 2 | A1–A4 (kiến trúc FE, đăng nhập, proxy, HTTP) · DevTools Network xem login/refresh | Kể lại D1; trả lời 5 câu A2 |
| 3 | A5–A7 (mock, UI, 11 luồng BTC) — đi trọn một VĐV trên UI, mở Network | Kể D2 không nhìn tài liệu |
| 4 | A8–A10 (chấm điểm, admin CMS, công khai/SSR) | Kể D4, D5; giải thích `openId`, `outbox` |
| 5 | B1–B4 (BE: monorepo, gateway, identity) · đọc `auth.service.ts`, `session.scripts.ts`, spec | Trả lời: vì sao dummy hash, GRACE, REUSE, Lua |
| 6 | B5–B7 + C0–C9 (competition, commerce, scoring, **app**) | Kể D3; nói được app khác web ở đâu (bảng ở C3) |
| 7 | A13 (lỗi đã sửa) + câu hỏi dưới đây + ôn D1–D5 | Trả lời trơn 15 câu |

## Câu thầy hay hỏi (đáp án một dòng)
1. *Vì sao tách FE/BE nhiều service?* → mỗi bounded context có DB riêng, deploy/scale độc lập; chấm điểm cần tách khỏi đọc lịch.
2. *JWT RS256 khác HS256?* → RS256 ký khóa riêng, kiểm khóa công khai (JWKS) → gateway kiểm được không cần bí mật chung.
3. *Access token hết hạn giữa chừng?* → 401 → refresh 1 lần dùng chung → gửi lại.
4. *Quyền kiểm ở đâu?* → FE chỉ ẩn/hiện; gateway kiểm chữ ký; guard từng service so `method+path` với `perms`.
5. *Vì sao mutation không retry?* → tránh ghi trùng; query idempotent nên retry được.
6. *Vì sao `loading.tsx`/`error.tsx`?* → Next hiển thị khi route tải/lỗi; kèm `queryGate` cho lỗi dữ liệu.
7. *Mock ↔ thật?* → `NEXT_PUBLIC_REAL_SERVICES` + `ALWAYS_REAL_PATHS`; đổi env phải chạy lại dev.
8. *Đồng hạng huy chương?* → cùng (V,B,Đ) cùng hạng, người sau nhảy hạng (1-1-3).
9. *Hạng mục chưa khóa bốc thăm được không?* → Không; phải khóa, chỉ CONFIRMED, 2–256 người.
10. *Loại VĐV đã vào sơ đồ?* → `disqualify` không sửa sơ đồ → ghi thắng cho đối thủ; gỡ hồ sơ là góc trận → 409.
11. *Đặt hàng hai lần do mạng?* → `Idempotency-Key`.
12. *Trang `success` của SePay đã chắc trả tiền chưa?* → Chưa; chờ IPN, app polling.
13. *Mất mạng ở sân?* → LAN + outbox; V gửi lại khi 5xx, không gửi lại khi 4xx.
14. *Vì sao proxy cho qua khi JWKS lỗi?* → không khóa cả web vì identity tạm lỗi; gateway quyết.
15. *Bạn đã sửa gì?* → mục A13.

## Điểm lệch / chưa xong (nên tự nói trước khi bị hỏi)
- **App mobile**: chưa có push FCM; `production` chưa có `apiBaseUrl`; vé/thông báo/video/kết quả/tổng sắp còn tĩnh hoặc mock; xóa tài khoản chưa làm được vì BE chưa có route (chi tiết ở C9).
- **Luật Jujitsu chưa chốt**: engine chấm điểm đang là MMA (README FE).
- **Scoring live (3003) và venue tại sân**: chưa có trong repo BE; FE đã nối `socket.io-client` theo giao thức MMA.
- **Vé (tickets)**: chưa dựng cả FE lẫn BE.
- **Tài khoản nội bộ / vai trò / đổi mật khẩu**: FE có màn `cmsAdmins`, `cmsRoles`, `changePassword` nhưng tài liệu cũ ghi BE chưa có route tương ứng — **kiểm lại bản code hiện tại** trước khi khẳng định.
- **VNPay ↔ SePay**: README web cũ nhắc VNPay, README BE ghi **SePay** — SePay là đúng.
- **README FE** vẽ `features/registration/…`, code thật là `features/competition/registration/…`.
- **`npm run lint`** còn 4 lỗi bo góc `design.css` có từ master.
- Chưa làm có chủ đích: phân trang/STT `events` (chờ `Pager` của Quân), ô **đai** (module 6).
- Phần BE ở trên là 🟡 (đọc tài liệu + controller), **chưa chạy BE thật** trên máy này (cần `.env` + Tailscale).
