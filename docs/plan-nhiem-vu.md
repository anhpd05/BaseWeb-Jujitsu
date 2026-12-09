> **Đã thay bằng [plan-demo-vo-si-nhiem-vu.md](plan-demo-vo-si-nhiem-vu.md).** File này giữ để tham khảo.

# Plan: Nhiệm vụ & Xu (missions) — BE + app + web CMS

Ngày: 2026-12-09.

Đã đọc:

- app `ReactNative/jujistu-app` @ `eef6bda` (`src/features/missions`);
- BE `BE-Jujitsu` `main` @ `ab9816e`;
- web `BaseWeb-Jujitsu` @ `a2046b1`.

## 0. Cần chốt trước khi code

- **Phạm vi:** bản bàn giao 19/10 (`BE-Jujitsu/Docs/archive/thay-doi/quyet-dinh-thu-gon-...md`) ghi nhiệm vụ/Xu là đề
  xuất cũ, *chưa được xác nhận*, không tự thêm. Bạn yêu cầu làm, nhưng nên báo nhóm (Quân, anhpd) là đã đưa vào phạm vi.
- **Service sở hữu:** plan chọn **identity**, vì:
  - mọi nhiệm vụ gắn với tài khoản fan (`users`);
  - đăng nhập và chuỗi ngày diễn ra ở đó;
  - identity đã có Redis.

  Phương án khác là **commerce**: Xu giống ví, và có nhiệm vụ mua hàng. Đổi sau rất tốn, nên chốt ngay.
- **Xu có đổi được gì không** (giảm giá shop, quà)?
  - Nếu có thì dính quy định khuyến mại và bảo vệ người tiêu dùng (rà bằng `vn-law-check`).
  - Plan giả định phase 1: **Xu không đổi ra tiền hay hàng**, chỉ để hiển thị.
- **Nhiệm vụ "Dự đoán chung kết"** cần tính năng dự đoán. ADR-0019 của app đã đưa dự đoán ra ngoài phase 1, nên plan
  **bỏ** nhiệm vụ này.

## 1. Hiện trạng

| Nơi | Có gì |
|---|---|
| App | Màn `MissionScreen` + hook `useMissions`, toàn bộ là dữ liệu giả (`data/mission-content.ts`). Chi tiết bên dưới. |
| BE | Không có gì (đã tìm `mission`, `coin`, `wallet`, `streak` trong `apps/`, `libs/`, `Docs/`). |
| Web CMS | Không có màn nhiệm vụ. Các kết quả tìm "missions" đều là chữ `permissions`. |

Màn Nhiệm vụ trong app gồm:

- **Số dư Xu:** do `MainNavigator` giữ bằng `useState(12_500)`. Home cũng hiện số dư này. Thưởng đi qua `onEarn`.
- **Tab Hôm nay / Tuần này, đồng hồ đếm tới lúc làm mới:**
  - 5 nhiệm vụ ngày: đăng nhập 50, xem 2 video 100, dự đoán 80, xem livestream 5 phút 100 (hệ thống tự ghi), đọc luật
    Newaza 60;
  - 2 nhiệm vụ tuần: xem hành trình 5 VĐV 300, mua 1 sản phẩm 200;
  - thanh tiến độ tuần (`x/12`).
- **Trạng thái mỗi nhiệm vụ:** `todo` → `claimable` → `claimed`; `pending` là nhiệm vụ hệ thống tự ghi, không có nút.
  Bấm `todo` chỉ giả lập (chờ 1,1 giây rồi +1), **không mở nội dung thật**.
- **Chuỗi đăng nhập 7 ngày:** thưởng `10,10,20,20,30,30,100`, nút nhận hôm nay.
- **Kiểu trả về của hook đã cố định** (ADR-0019): khi có API, hook đổi sang TanStack Query, màn hình giữ nguyên.

## 2. BE (identity) — `features/missions/` + `features/wallet/`

### Bảng (Postgres `identity_db`, kế thừa `TimestampedEntity`, bảng mới nên dùng `enum`)

| Bảng | Cột chính |
|---|---|
| `missions` (danh mục, admin sửa) | `code` unique, `title`, `icon`, `reward`, `target`, `period` enum(`DAILY`,`WEEKLY`), `action` enum(`LOGIN`,`WATCH_VIDEO`,`WATCH_LIVE`,`READ_RULES`,`VIEW_ATHLETE`,`BUY_PRODUCT`), `tracking` enum(`CLIENT`,`SYSTEM`), `display_order`, `is_active` |
| `user_missions` | `user_id`, `mission_id`, `period_key` (`2026-12-09` hoặc `2026-W50`), `progress`, `status` enum(`IN_PROGRESS`,`CLAIMABLE`,`CLAIMED`), `claimed_at`, `seen_refs` jsonb (id video/VĐV đã tính, chặn đếm trùng); unique(`user_id`,`mission_id`,`period_key`) |
| `coin_transactions` (sổ Xu) | `user_id`, `amount`, `reason` enum(`MISSION`,`STREAK`,`ADMIN_ADJUST`), `ref` (id `user_missions` / ngày chuỗi); unique(`user_id`,`reason`,`ref`) để nhận 2 lần không cộng 2 lần |
| `users` (thêm cột) | `coin_balance` int ≥ 0. Cộng cùng transaction với dòng sổ Xu |
| `login_streaks` | `user_id` unique, `day` 0..7, `last_claimed_on` date |

Mốc ngày và tuần tính theo giờ VN (`Asia/Ho_Chi_Minh`); tuần bắt đầu thứ Hai. Hằng số (thưởng chuỗi, múi giờ) để ở
`common/constants.ts`.

### API fan (`@UserRoute`, gateway `/api/identity/...`)

| Method | Path | Việc |
|---|---|---|
| GET | `/me/missions?period=DAILY\|WEEKLY` | Danh sách nhiệm vụ đang bật kèm `progress`, `status`, `target`, `reward`, `action`; `resets_at`; `week_done`/`week_total` |
| POST | `/me/missions/:code/progress` `{ ref }` | Chỉ cho nhiệm vụ `tracking = CLIENT`. `ref` = id video/VĐV/bài luật; trùng `ref` trong kỳ thì không cộng; đủ `target` thì `CLAIMABLE` |
| POST | `/me/missions/:code/claim` | Khóa dòng (`FOR UPDATE`), `CLAIMABLE` → `CLAIMED`, ghi sổ Xu, trả `balance`. Sai trạng thái thì 409 `MISSION_NOT_CLAIMABLE` |
| GET | `/me/wallet` | `balance` + 20 giao dịch gần nhất |
| GET | `/me/streak` | 7 ngày (`done`/`today`/`locked`), `claimed_today` |
| POST | `/me/streak/claim` | Nhận thưởng hôm nay; bỏ lỡ 1 ngày thì chuỗi về 0; đã nhận thì 409 `STREAK_ALREADY_CLAIMED` |

### Nhiệm vụ do hệ thống ghi

- **`LOGIN`:** cộng khi `POST /auth/login` hoặc refresh thành công lần đầu trong ngày. Gọi thẳng `MissionsService`
  trong identity.
- **`BUY_PRODUCT`:**
  - commerce phát sự kiện `order.paid` qua RabbitMQ;
  - identity nhận rồi cộng tiến độ, dùng `order_code` làm `ref` nên nhận trùng không cộng 2 lần;
  - sự kiện khai ở `libs/contracts`, tên queue ở `libs/constants`;
  - commerce phát qua outbox (`rules/cau-truc-app.md`).
- **`WATCH_LIVE`:**
  - phase 1: app gửi `progress` khi đã xem đủ 5 phút (đếm tại chỗ);
  - `tracking` vẫn là `CLIENT`, app hiện như `pending` cho tới khi đủ.

### API admin (`@AdminRoute`, thêm vào `libs/contracts/.../permissions.ts`)

| Method | Path | Quyền |
|---|---|---|
| GET | `/admin/missions` | `MISSIONS_LIST` |
| POST / PATCH | `/admin/missions`, `/admin/missions/:id` | `MISSIONS_CREATE` / `MISSIONS_UPDATE` |
| DELETE | `/admin/missions/:id` | `MISSIONS_DELETE`. Chỉ xóa mềm; nhiệm vụ đã có người nhận thì tắt thay vì xóa (409 `MISSION_IN_USE`) |
| GET | `/admin/users/:id/wallet` | `USERS_WALLET_VIEW`: xem số dư, sổ Xu của một fan (hỗ trợ khiếu nại) |

### Chống gian lận và lỗi (nhận Xu là thao tác ghi, không đổi ra tiền)

- **Thưởng lấy từ bảng `missions`**, không nhận số Xu từ client.
- **`progress` có giới hạn:**
  - giới hạn tần suất bằng Redis `INCR` + `EXPIRE`, ví dụ 30 lần/phút/người;
  - `ref` phải có thật: video còn hiện, VĐV công khai. Kiểm qua TCP sang competition, **hoặc** phase 1 chỉ kiểm độ dài.
    Cần chốt.
- **Nhận thưởng** dùng transaction + khóa dòng + unique của sổ Xu, nên bấm 2 lần cùng lúc không cộng đôi.
- **Spec cho những chỗ dễ sai:** mốc ngày/tuần theo giờ VN, chuỗi bị đứt, nhận thưởng 2 lần cùng lúc, `ref` trùng.

### Migration

Sửa entity → `npx nx run identity:migration-generate --name=AddMissionsAndWallet` → `npx nx test identity` →
**báo nhóm** → `npx nx run identity:migrate` (DB chung). Danh mục 6 nhiệm vụ đầu nhập bằng API admin sau khi chạy,
không viết SQL seed.

## 3. App (`jujistu-app`)

1. **`src/shared/services/api/paths.ts`:** thêm `MISSION_API_PATHS` (`missions`, `progress(code)`, `claim(code)`,
   `wallet`, `streak`, `streakClaim`).
2. **`src/features/missions/services/mission-service.ts`** (theo mẫu `shop/services`): gọi API, đổi snake_case sang
   `MissionDefinition` / `MissionProgress` / `StreakDay`. Trạng thái `IN_PROGRESS` → `todo`; nhiệm vụ `SYSTEM` chưa
   xong → `pending`.
3. **Ví Xu dùng chung:**
   - thay `useState(INITIAL_COIN_BALANCE)` trong `MainNavigator` bằng `useWallet()` (`useQuery` của `/me/wallet`, đặt ở
     `src/shared` vì Home và Missions cùng dùng);
   - `onEarn` đổi thành invalidate query ví;
   - giữ prop `coins`/`onEarn` để màn hình không đổi.
4. **`useMissions`:**
   - `useQuery` cho danh sách và chuỗi; `useMutation` cho nhận nhiệm vụ và nhận chuỗi;
   - toast và rung giữ nguyên;
   - đồng hồ đếm tính từ `resets_at`, hết giờ thì refetch;
   - thêm `isLoading`, `isError`, `refetch` vào kiểu trả về.
5. **Bấm nhiệm vụ `todo` phải mở nội dung thật**, bỏ chờ giả 1,1 giây. Hook trả `action` của nhiệm vụ, app chuyển
   `action` thành màn (giống `NotificationTarget`):
   - `WATCH_VIDEO`, `WATCH_LIVE` → videos;
   - `VIEW_ATHLETE` → athletes;
   - `READ_RULES` → màn/link luật;
   - `BUY_PRODUCT` → shop.
6. **Ghi tiến độ ở đúng chỗ xảy ra:**
   - videos gọi `progress(WATCH_VIDEO, videoId)` khi xem đủ thời lượng tối thiểu (hằng số, ví dụ 30 giây);
   - `AthleteJourneyScreen` gọi `progress(VIEW_ATHLETE, athleteId)` khi mở;
   - livestream gọi sau 5 phút.

   Gọi kiểu bắn rồi bỏ qua: lỗi không chặn người xem.
7. **Chưa đăng nhập:** màn Nhiệm vụ hiện lời mời đăng nhập thay danh sách; API trả 401 thì không hiện toast lỗi.
8. **Màn hình:** thêm trạng thái đang tải và lỗi + thử lại; ẩn nhiệm vụ "Dự đoán".
9. **Kiểm tra:**
   - `npm run verify`;
   - test hook với service giả (đổi trạng thái, đếm ngược);
   - chạy Android thật với BE: nhận thưởng 2 lần, xem video 2 lần cùng một video (chỉ tính 1), qua ngày mới thì làm
     mới.

## 4. Web CMS (`BaseWeb-Jujitsu`) — màn quản lý nhiệm vụ

Màn mới `/admin/missions`, nhóm "Nội dung". Theo `AGENTS.md`: màn mới đi qua API + mock backend, mọi nút làm việc
thật. Giao diện dùng component sẵn, không tạo theme mới (trang mới thì skill `hallmark`).

- `src/api/identity/missions.ts` (DTO + hàm gọi) và `src/mocks/identity/missions.ts` (route mock cùng hợp đồng).
  Khi BE xong thì bật bằng `NEXT_PUBLIC_REAL_SERVICES=identity/admin/missions`.
- `src/features/cms/missions/`: `hooks.ts`, `components/MissionsView.tsx`, gồm:
  - `PageHeader`, `SignatureBand` (đang bật, ngày, tuần, tổng Xu thưởng/ngày);
  - `.toolbar` (Tabs Ngày/Tuần + tìm kiếm) → `.panel` với `Table`;
  - `SchemaFormModal` thêm/sửa: tiêu đề, icon, thưởng, mục tiêu, kỳ, hành động, cách ghi, thứ tự, bật;
  - `ConfirmDialog` xóa.
- `src/app/admin/(native)/missions/page.tsx` (page mỏng); nav `item("missions", "Nhiệm vụ", ..., PERMS.MISSIONS_LIST)`
  trong `navigation.ts`.
- Thêm `PERMS.MISSIONS_*` vào `src/lib/permissions.ts`; nút bọc `<Access perm=... hide>`.
- Mã lỗi `MISSION_IN_USE` vào `src/lib/http/errors.ts`.
- Không bắt buộc ở phase 1: xem ví Xu của một fan ở màn tài khoản fan.
- Kiểm tra: `npm run lint`, mở màn ở desktop + mobile, xem console, thử thêm/sửa/tắt/xóa.

## 5. Thứ tự làm

1. Nhóm chốt mục 0.
2. BE: quyền → entity + migration → `missions` + `wallet` + `login_streaks` service → API fan → API admin → spec.
   Sau đó `npx nx sync:check` + `npx nx run-many -t lint test build typecheck`.
3. Báo nhóm → migrate DB chung → chạy identity local, thử Swagger, nhập 6 nhiệm vụ.
4. App: service + ví dùng chung + `useMissions` → mở nội dung thật + ghi tiến độ ở videos/athletes → `npm run verify`
   → chạy thật.
5. Web CMS: màn `/admin/missions` (mock trước, rồi bật BE thật).
6. Sau cùng: `BUY_PRODUCT` qua RabbitMQ (commerce outbox → identity). Làm cuối vì chạm 2 service.
7. Rà pháp lý (`vn-law-check`) và bảo mật (`hunt-business-logic`, `hunt-race-condition` cho nhận thưởng, `hunt-idor`
   cho `/me/*` và `/admin/users/:id/wallet`).
8. Commit theo nhánh `feat/missions` ở từng repo, qua PR (push `main` của BE = deploy).

## 6. Màn giải đấu của app (đã xem, ngoài việc Nhiệm vụ)

`src/features/tournaments` vẫn là dữ liệu tĩnh. Có danh sách giải, và trang chi tiết gồm hero, thông tin, 3 tab:

- **Lịch:** phiên theo ngày, sàn, trạng thái.
- **Kết quả:** mỗi hạng mục có tóm tắt chung kết và người nhận vàng/bạc/đồng; bấm tên VĐV thì mở hồ sơ.
- **Bảng tổng sắp huy chương** theo đoàn.

So với BE:

| App cần | BE |
|---|---|
| Danh sách, thông tin giải | **Có:** `GET /public/events`, `/public/events/:id`, `/public/events/:id/categories` |
| Lịch | **Thiếu** route công khai. Admin có lưu/công bố lịch (`schedules`), chưa có `GET /public/events/:id/schedule` |
| Kết quả theo hạng mục (vàng/bạc/đồng, có id VĐV) | **Thiếu.** `brackets` mới tính người vô địch, chưa có bạc/đồng |
| Bảng tổng sắp | **Thiếu** |

Web công khai (`/lich-thi-dau`, `/bang-dau`, `/ket-qua`) cũng đang mock đúng mấy route này
(`/public/events/:id/schedule`, `/matches`, `/results`, `/public/categories/:id/bracket`, theo
`Docs/api-competition.md`). Một bộ API công khai kết quả/lịch ở competition sẽ dùng cho **cả app lẫn web**. Nên làm
thành việc riêng sau Nhiệm vụ, chung luật huy chương với hồ sơ VĐV trong `plan-be-vo-si-pro.md` (mục App mobile).
