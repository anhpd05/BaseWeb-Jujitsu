# Plan tổng: Võ sĩ PRO + VĐV công khai + Nhiệm vụ & Xu (BE, web, app)

Ngày: 2026-12-09. Mục tiêu: **web (và app) đủ tính năng thật để demo lúc đi thi.**

Plan này thay cho `plan-be-vo-si-pro.md` và `plan-nhiem-vu.md`.

Mã nguồn đã đọc:

| Repo | Commit |
|---|---|
| BE `BE-Jujitsu` | `main` @ `ab9816e` |
| web `BaseWeb-Jujitsu` | `a2046b1` |
| app `jujistu-app` | `eef6bda` |

## 1. Đã chốt (09/12)

| Câu hỏi | Chốt |
|---|---|
| Phạm vi | Làm cả 4 phần: (A) võ sĩ PRO đủ nhánh cho web, (B) API công khai VĐV, (C) Nhiệm vụ + Xu ở BE + web CMS, (D) ghép app |
| Nhiệm vụ & Xu đặt ở đâu | Service **identity** |
| Xu đổi được gì | **Không**, chỉ để hiển thị (không dính quy định khuyến mại) |
| Nhiệm vụ "Dự đoán chung kết" | **Bỏ** (dự đoán ngoài phase 1, ADR-0019 của app) |

Mình tự quyết các điểm nhỏ sau (đổi được nếu bạn muốn khác):

- **Huy chương:** vàng = thắng chung kết, bạc = thua chung kết, đồng = thua bán kết (2 HCĐ). Sơ đồ vòng tròn thì tính
  theo thứ hạng 1/2/3.
- **Kiểm `ref` của nhiệm vụ** (id video, id VĐV): phase 1 chỉ kiểm dạng và không cho trùng trong kỳ. Không gọi chéo
  service.
- **Đai, cột mốc, giải ngoài hệ thống** trong app: BE không có dữ liệu, app **ẩn** các phần này.
- **Nhiệm vụ mua hàng (`BUY_PRODUCT`)** cần commerce báo sang identity qua RabbitMQ. Làm **cuối cùng**; nếu không kịp
  thì tắt nhiệm vụ này ở CMS, demo vẫn đủ.

## 2. Ràng buộc môi trường (ảnh hưởng thứ tự làm)

- **Máy này chưa có `.env` của BE**, nên chưa nối được DB chung trên VPS (qua Tailscale).
  - `migration-generate` cần DB để so schema, và rule cấm viết migration tay. Vì vậy **migration chỉ sinh được khi bạn
    có `.env`**.
  - Trước bước đó, mình viết entity, service, controller, test đơn vị (repo giả, không cần DB), rồi chạy lint, build,
    typecheck.
- **Push `main` của BE là deploy lên VPS.** Code làm trên nhánh `feat/demo-vo-si-nhiem-vu`, qua PR; migrate DB chung
  phải báo nhóm trước.
- **An toàn khi demo:** web giữ mock cho mọi phần mới và chỉ gọi BE thật khi bật cờ env. BE chưa deploy hoặc lỗi thì
  vẫn demo được bằng mock.
  - Hiện `ALWAYS_REAL_PATHS` ép mọi `/admin/*` của competition gọi BE thật. Mình thêm ngoại lệ cho `/admin/pro`; bật BE
    thật bằng `NEXT_PUBLIC_REAL_SERVICES=competition/admin/pro`.
  - Nhiệm vụ bật bằng `identity/admin/missions`.

## 3. Phần A — Võ sĩ PRO đủ nhánh (BE competition + web CMS)

Web đã có đủ 5 màn PRO chạy mock (`src/features/pro`, `src/mocks/competition/pro.ts`):

- `/admin/adLeague`: hệ thống giải;
- `/admin/adEvents`: event PRO + thẻ đấu;
- `/admin/adFighters`: võ sĩ PRO;
- `/admin/adRanking`: xếp hạng;
- `/admin/adDash`: tổng quan.

Giao diện **không vẽ lại**.

### A1. BE — 4 feature mới trong `apps/competition/src/features/`

| Feature | Bảng | Ghi chú |
|---|---|---|
| `pro-leagues` | `pro_leagues`: `name`, `kind` enum(`PRO_EVENT`,`PRO_ROAD`,`AMATEUR_MULTI`,`AMATEUR_REGION`), `season`, `is_active`, `archived_events` | |
| `pro-fighters` | `pro_fighters`: `full_name`, `nickname`, `division`, `unit` (chuỗi tự do), `corner` enum(`RED`,`BLUE`), `rank`, `base_win/loss/draw`, `is_active` | Thành tích trả ra = gốc + kết quả trên thẻ đấu |
| `pro-events` | `pro_events`: `league_id`, `name`, `start_at` (giờ VN), `venue`, `status` enum. `pro_bouts`: `event_id`, `red_fighter_id`, `blue_fighter_id`, `card_order`, `is_main_event`, `winner` enum(`RED`,`BLUE`,`DRAW`), `method` enum(`KO`,`TKO`,`SUBMISSION`,`DECISION`,`DRAW`) | Không dùng chung bảng `matches` (bảng đó gắn sơ đồ phong trào và đã bỏ hòa) |
| `pro-rankings` | `pro_rank_tables`: `code`, `label`, `published_at`, `updated_on`. `pro_rank_rows`: `table_id`, `fighter_id` (SET NULL), `name`, `unit`, `points`, `move`. `pro_rank_counted_bouts`: bảng nối, xóa hẳn | Điểm luật (thắng 40, khóa siết +20) để ở `common/constants.ts` |

**API** đặt dưới `/admin/pro/...`, đúng hợp đồng mock hiện tại (`src/api/competition/pro.ts`) nhưng response dạng
snake_case. Quyền `PRO_*` thêm vào `libs/contracts/src/lib/permissions.ts`.

| Method | Path |
|---|---|
| GET, POST, PATCH, DELETE | `/admin/pro/leagues`, `/:id` |
| GET, POST, PATCH, DELETE | `/admin/pro/fighters`, `/:id` |
| GET, POST, PATCH, DELETE | `/admin/pro/events`, `/:id` |
| POST, DELETE | `/admin/pro/events/:id/bouts`, `/bouts/:boutId` |
| POST | `/admin/pro/events/:id/bouts/:boutId/move` |
| PUT | `/admin/pro/events/:id/bouts/:boutId/result` |
| GET | `/admin/pro/rankings`, `/admin/pro/point-rules` |
| POST | `/admin/pro/rankings/:id/recalculate`, `/publish` |
| PATCH | `/admin/pro/rankings/:id/rows/:rowId` |
| POST, DELETE | `/admin/pro/rankings/:id/rows`, `/rows/:rowId` |

**Luật giữ nguyên như mock** (mã lỗi tiếng Anh, web dịch):

- Xóa võ sĩ đang có trên thẻ đấu → 409 `FIGHTER_IN_USE`.
- Xóa league còn event → 409 `LEAGUE_IN_USE`.
- Xóa event đã có kết quả → 409 `EVENT_HAS_RESULTS`.
- Event đã kết thúc không thêm trận → 409 `EVENT_ENDED`.
- Hai góc là cùng một võ sĩ → 400 `SAME_FIGHTER`.
- Võ sĩ đã có trận khác trong event → 409 `FIGHTER_ALREADY_ON_CARD`.
- Chỉ một main event, luôn đứng cuối thẻ.
- Kết quả hòa phải đi với hình thức Hòa → 400 `DRAW_MISMATCH`.
- Xóa trận đã có kết quả → 409 `BOUT_HAS_RESULT`.
- Xóa kết quả đã tính vào bảng xếp hạng → 409 `RESULT_COUNTED`.
- Sửa thành tích thấp hơn số trận đã ghi → 400 `RECORD_BELOW_CARD`.
- Thêm võ sĩ đã có trong bảng → 409 `ROW_EXISTS`.

Hàm thuần (tính thành tích, sắp thẻ đấu, tính lại điểm) đặt cuối file service; spec ở `*.service.spec.ts`.

### A2. Web

1. **`src/api/competition/pro.ts`:**
   - đổi path sang `/admin/pro/...`;
   - thêm interface response snake_case và hàm đổi sang kiểu hiện có;
   - id giữ `string` ở web (`String(id)`), nên `ProPages.tsx`, `FightCardModal.tsx`, `SystemDashboard.tsx` không đổi;
   - `corner` `RED`↔`red`.
2. **`src/mocks/competition/pro.ts`:** đổi route sang `/admin/pro/...` và trả snake_case, cùng hợp đồng BE. Mock là bản
   dự phòng khi demo.
3. **`custom.axios.ts`:** `/admin/pro` không còn bị ép gọi BE thật; bật bằng env (mục 2).
4. **Quyền:**
   - thêm `PERMS.PRO_*` vào `src/lib/permissions.ts`;
   - gắn `perm` cho các mục menu PRO trong `navigation.ts`;
   - mỗi màn bọc `<Access perm=..._LIST>`, nút bọc `<Access perm=... hide>` (theo `AthletesView`).
5. **Mã lỗi** ở A1 thêm vào `src/lib/http/errors.ts`, câu tiếng Việt lấy từ mock.

## 4. Phần B — API công khai VĐV (BE competition, cho tab Võ sĩ của app)

Thêm controller công khai vào feature `athletes` (`@Public`):

| Method | Path | Trả về |
|---|---|---|
| GET | `/public/athletes?search=&discipline=&page=&limit=` | `id`, `full_name`, `club_name`, `avatar_url`, `division` (hạng mục gần nhất), `disciplines[]` (mã loại hình), `gold_medals`, `has_profile` |
| GET | `/public/athletes/:id` | `club_name`, `age`, `avatar_url`, `first_year`/`last_year`, `stats` (trận, thắng, thắng khóa siết), `medals`, `career[]` (giải → hạng mục, huy chương, thắng–thua, `is_live`, `has_video`, `matches[]`), `rivals[]` (3 người) |

- **Chỉ VĐV có đăng ký `CONFIRMED`** ở giải `is_public` mới hiện. Có ít nhất một trận `FINISHED` thì `has_profile`.
- **Huy chương** theo luật ở mục 1. Viết một hàm thuần trong `brackets`, rồi `export` cho `athletes` dùng (feature
  khác gọi qua module, không vòng).
- **`has_video`:** đếm video Mongo có `athleteId` hoặc `matchId`.
- **Không bao giờ trả** `cccd`, ảnh CCCD, `dob`.

## 5. Phần C — Nhiệm vụ & Xu (BE identity + web CMS)

### C1. BE — `apps/identity/src/features/missions/` + `wallet/`

| Bảng | Cột chính |
|---|---|
| `missions` | `code` unique, `title`, `icon`, `reward`, `target`, `period` enum(`DAILY`,`WEEKLY`), `action` enum(`LOGIN`,`WATCH_VIDEO`,`WATCH_LIVE`,`READ_RULES`,`VIEW_ATHLETE`,`BUY_PRODUCT`), `tracking` enum(`CLIENT`,`SYSTEM`), `display_order`, `is_active` |
| `user_missions` | `user_id`, `mission_id`, `period_key` (`2026-12-09` / `2026-W50`), `progress`, `status` enum(`IN_PROGRESS`,`CLAIMABLE`,`CLAIMED`), `claimed_at`, `seen_refs` jsonb; unique(`user_id`,`mission_id`,`period_key`) |
| `coin_transactions` | `user_id`, `amount`, `reason` enum(`MISSION`,`STREAK`,`ADMIN_ADJUST`), `ref`; unique(`user_id`,`reason`,`ref`) |
| `users` (thêm cột) | `coin_balance` int ≥ 0 |
| `login_streaks` | `user_id` unique, `day` 0..7, `last_claimed_on` |

**API fan** (`@UserRoute`):

| Method | Path |
|---|---|
| GET | `/me/missions?period=DAILY\|WEEKLY` (kèm `resets_at`, `week_done`/`week_total`) |
| POST | `/me/missions/:code/progress` `{ ref }` |
| POST | `/me/missions/:code/claim` |
| GET | `/me/wallet` |
| GET | `/me/streak` |
| POST | `/me/streak/claim` |

**API admin:**

| Method | Path | Quyền |
|---|---|---|
| GET, POST, PATCH, DELETE | `/admin/missions`, `/:id` | `MISSIONS_*` |
| GET | `/admin/users/:id/wallet` | `USERS_WALLET_VIEW` |

**Luật chính:**

- Mốc ngày/tuần theo giờ VN, tuần bắt đầu thứ Hai.
- Số Xu thưởng lấy từ bảng `missions`, không nhận từ client.
- Nhận thưởng trong transaction + khóa dòng + unique của sổ Xu. 409 `MISSION_NOT_CLAIMABLE`,
  `STREAK_ALREADY_CLAIMED`.
- `progress` chỉ cho nhiệm vụ `tracking = CLIENT`. `ref` trùng trong kỳ thì không cộng. Giới hạn 30 lần/phút/người
  bằng Redis `INCR` + `EXPIRE`.
- `LOGIN` được cộng khi đăng nhập/refresh lần đầu trong ngày (gọi trong identity).
- Chuỗi 7 ngày `10,10,20,20,30,30,100`; bỏ lỡ một ngày thì về 0.
- Nhiệm vụ có người đã nhận thì không xóa được: 409 `MISSION_IN_USE`, phải tắt.
- Spec cho: mốc ngày/tuần, chuỗi bị đứt, nhận thưởng 2 lần cùng lúc, `ref` trùng.

**`BUY_PRODUCT` (làm cuối):** commerce phát `order.paid` qua RabbitMQ (outbox) → identity nhận, dùng `order_code` làm
`ref`. Hợp đồng sự kiện khai ở `libs/contracts`, tên queue ở `libs/constants`.

### C2. Web CMS — màn mới `/admin/missions`

- `src/api/identity/missions.ts` + `src/mocks/identity/missions.ts` (cùng hợp đồng).
- `src/features/cms/missions/`:
  - `PageHeader` → `SignatureBand` (đang bật / ngày / tuần / tổng Xu thưởng mỗi ngày);
  - `.toolbar` (Tabs Ngày/Tuần + tìm kiếm) → `.panel` với `Table`;
  - `SchemaFormModal` thêm/sửa, `ConfirmDialog` xóa, nút bật/tắt.
- Page mỏng `src/app/admin/(native)/missions/page.tsx`; mục menu nhóm "Nội dung" có `perm`; `PERMS.MISSIONS_*`; mã
  lỗi; `<Access>`.
- Mock seed sẵn 6 nhiệm vụ của app (bỏ "Dự đoán") để demo ngay.

## 6. Phần D — App `jujistu-app`

**Nhiệm vụ & Xu:**

1. `paths.ts`: thêm `MISSION_API_PATHS`, `WALLET_API_PATHS`.
2. `features/missions/services/mission-service.ts`: gọi API, đổi sang `MissionDefinition` / `MissionProgress` /
   `StreakDay`.
3. **Ví Xu:** `useWallet()` đặt ở `src/shared` (Home và Missions cùng dùng), thay cho `useState(12_500)` trong
   `MainNavigator`; `onEarn` thành invalidate.
4. **`useMissions`:**
   - dùng `useQuery` / `useMutation`, giữ kiểu trả về, thêm `isLoading` / `isError` / `refetch`;
   - đồng hồ đếm theo `resets_at`;
   - bỏ nhiệm vụ "Dự đoán".
5. **Bấm nhiệm vụ `todo` mở nội dung thật** theo `action`: videos, athletes, luật, shop.
6. **Ghi tiến độ ở nơi xảy ra:** videos (xem đủ 30 giây), `AthleteJourneyScreen` (khi mở), livestream (sau 5 phút).
   Gọi kiểu bắn rồi bỏ qua, lỗi không chặn người xem.
7. **Chưa đăng nhập:** hiện lời mời đăng nhập. Màn hình có trạng thái đang tải và lỗi.

**Tab Võ sĩ:**

8. `features/athletes/services/athlete-service.ts`, gọi `/api/competition/public/athletes`. `useAthleteList` /
   `useAthleteProfile` dùng `useQuery`, giữ kiểu trả về.
9. Ẩn đai và cột mốc khi không có dữ liệu; VĐV nổi bật = nhiều HCV nhất; bộ lọc loại hình đổi sang mã `disciplines`
   của BE.
10. Kiểm tra: `npm run verify`.

## 7. Thứ tự làm

| # | Việc | Cần DB? |
|---|---|---|
| 1 | Nhánh `feat/demo-vo-si-nhiem-vu` ở BE, web, app | — |
| 2 | **Web trước**, chạy bằng mock: A2 (đổi hợp đồng mock + API + quyền + lỗi) và C2. Demo được ngay cả khi BE chưa xong | Không |
| 3 | BE A1: quyền → 4 feature → spec → lint/test/build/typecheck | Không |
| 4 | BE B: API công khai VĐV + hàm huy chương + spec | Không |
| 5 | BE C1: missions, wallet, streak, admin → spec → lint/test/build/typecheck | Không |
| 6 | App D: service + hook + ví + ghi tiến độ → `npm run verify` | Không |
| 7 | **Bạn có `.env`:** `migration-generate` cho competition và identity → báo nhóm → `migrate` → chạy BE local, thử Swagger, nhập dữ liệu mẫu bằng API | **Có** |
| 8 | Web bật env gọi BE thật → kiểm lại các màn; app chạy Android với BE | Có |
| 9 | `BUY_PRODUCT` qua RabbitMQ (commerce → identity) | Có |
| 10 | Rà `vn-law-check` (dữ liệu VĐV công khai, theo dõi hành vi xem video cho nhiệm vụ) và bảo mật (`hunt-idor`, `hunt-race-condition`, `hunt-business-logic`) | — |
| 11 | PR từng repo; BE merge `main` = deploy | — |

## 8. Kiểm tra khi xong

- **BE:** `npx nx sync:check`, `npx nx run-many -t lint test build typecheck` xanh.
- **Web:**
  - `npm run lint` sạch;
  - mở `/admin/adLeague`, `adEvents`, `adFighters`, `adRanking`, `adDash`, `/admin/missions` ở desktop 1440×900 và
    mobile 375, console không lỗi;
  - thao tác: thêm/sửa/xóa võ sĩ, thêm trận + ghi kết quả → thành tích đổi, tính lại điểm xếp hạng, thêm/tắt nhiệm vụ;
  - tài khoản thiếu quyền không thấy nút.
- **App:** `npm run verify` xanh; nhận thưởng 2 lần chỉ cộng 1 lần; xem cùng một video 2 lần chỉ tính 1.

## 9. Rủi ro

- **Migration** phụ thuộc bạn có `.env`/Tailscale. Chưa có thì BE chưa chạy thật, demo dùng mock web.
- **Khối lượng lớn** (khoảng 10 bảng mới, 3 repo). Nếu thiếu thời gian, ưu tiên cho demo web: 2 → 3 → 5 → 7, rồi tới
  B và app.
- **Xem video để nhận Xu** là app tự báo, nên có thể bị gian lận. Chấp nhận được vì Xu không đổi ra gì.
