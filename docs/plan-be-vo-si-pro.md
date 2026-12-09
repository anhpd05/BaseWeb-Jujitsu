> **Đã thay bằng [plan-demo-vo-si-nhiem-vu.md](plan-demo-vo-si-nhiem-vu.md).** File này giữ để tham khảo.

# Plan: BE cho nhánh PRO (võ sĩ PRO) + ghép web

> **Không phải việc đang làm.** "Nhiệm vụ" là feature `missions` của app, plan ở [plan-nhiem-vu.md](plan-nhiem-vu.md).
> Giữ file này để tham khảo: mục "App mobile" (API công khai VĐV) vẫn dùng được.

Ngày: 2026-12-09. Phạm vi đã chốt: **Võ sĩ PRO**, làm **2 đợt**. Thêm mục "App mobile": app dùng VĐV phong trào
(API công khai riêng), không dùng võ sĩ PRO.

## Hiện trạng

Đã đối chiếu lại với BE `main` tại `ab9816e` (09/12): BE thêm `registrations`, `brackets`, `matches`, `schedules`,
`referees`, `event-referees`, `videos` (MongoDB) và commerce; **vẫn chưa có gì về PRO**. VĐV giờ chặn xóa khi đã đăng ký
(409 `ATHLETE_IN_USE`).

| Phần | Web | BE (`BE-Jujitsu/apps/competition`) |
|---|---|---|
| VĐV phong trào `/btc/athletes` | gọi BE thật (`src/api/competition/athletes.ts`) | có `features/athletes`, CRUD `/admin/athletes` |
| Hệ thống giải (league) `/admin/adLeagues…` | mock `src/mocks/competition/pro.ts` | chưa có |
| Võ sĩ PRO `/admin/adFighters` | mock, `GET/POST/PATCH/DELETE /pro/fighters` | chưa có |
| Event PRO + thẻ đấu `/admin/adEvents` | mock, `/pro/events…/bouts…` | chưa có |
| Bảng xếp hạng `/admin/adRanking` | mock, `/pro/rankings…` | chưa có |

Ràng buộc trong mock (BE phải giữ):

- Thành tích võ sĩ = thành tích gốc (trước hệ thống) + kết quả các trận đã ghi trên thẻ đấu.
- Sửa võ sĩ gửi thành tích *tổng*: BE trừ phần đến từ thẻ đấu, lưu phần còn lại làm gốc; gốc < 0 thì 400.
- Không xóa võ sĩ đang có trên thẻ đấu (409). Không xóa league còn event (409). Không xóa event đã có kết quả (409).
- Thẻ đấu: hai võ sĩ khác nhau, một võ sĩ chỉ một trận mỗi event, event `ENDED` không thêm trận, chỉ một main event và
  main event luôn đứng cuối; kết quả hòa đi với hình thức `DRAW`.

Vì sao gộp league + võ sĩ + event vào đợt 1: id võ sĩ trên BE là số, thẻ đấu mock giữ id `F1`…; chỉ chuyển võ sĩ thì màn
Event PRO thêm trận sẽ lỗi, và thành tích võ sĩ cần dữ liệu trận.

## Đợt 1 — league, võ sĩ PRO, event PRO + thẻ đấu

### BE (competition)

Đường dẫn đặt dưới `/admin/pro/...`: gateway/guard coi là route admin, và web đã có `ALWAYS_REAL_PATHS` khớp `/admin`
nên tự gọi BE thật, không cần cờ env.

**Feature** (theo `rules/cau-truc-app.md`, mỗi feature có `context.md`):

- `features/pro-leagues/` — bảng `pro_leagues`
- `features/pro-fighters/` — bảng `pro_fighters`
- `features/pro-events/` — bảng `pro_events`, `pro_bouts` (thẻ đấu thuộc event, không tách feature)

**Entity** (kế thừa `TimestampedEntity`, xóa mềm; bảng mới nên cột giá trị cố định dùng `enum`):

| Bảng | Cột |
|---|---|
| `pro_leagues` | `id`, `name`, `kind` enum(`PRO_EVENT`,`PRO_ROAD`,`AMATEUR_MULTI`,`AMATEUR_REGION`), `season`, `is_active`, `archived_events` int (số event tổ chức trước hệ thống) |
| `pro_fighters` | `id`, `full_name`, `nickname` null, `division`, `unit`, `corner` enum(`RED`,`BLUE`) (viết hoa như `CORNERS` của `matches`; web đổi sang `red`/`blue`), `rank` int null, `base_win`/`base_loss`/`base_draw` int ≥ 0, `is_active` |
| `pro_events` | `id`, `league_id` → `pro_leagues` RESTRICT, `name`, `start_at` timestamp (giờ VN, web gửi `YYYY-MM-DDTHH:mm`), `venue`, `status` enum(`UPCOMING`,`LIVE`,`ENDED`) |
| `pro_bouts` | `id`, `event_id` → `pro_events`, `red_fighter_id`/`blue_fighter_id` → `pro_fighters` RESTRICT, `card_order` int, `is_main_event`, `winner` enum null(`RED`,`BLUE`,`DRAW`), `method` enum null(`DECISION`,`SUBMISSION`,`KO`,`TKO`,`DRAW`) |

Index: `pro_events(league_id)`, `pro_bouts(event_id)`, `pro_bouts(red_fighter_id)`, `pro_bouts(blue_fighter_id)`.

**API** (response snake_case như athletes/disciplines; không phân trang vì dữ liệu nhỏ, như disciplines):

| Method | Path | Quyền (thêm vào `libs/contracts/src/lib/permissions.ts`) |
|---|---|---|
| GET | `/admin/pro/leagues` (kèm `events` = archived + số event) | `PRO_LEAGUES_LIST` |
| POST / PATCH / DELETE | `/admin/pro/leagues`, `/admin/pro/leagues/:id` | `PRO_LEAGUES_CREATE/UPDATE/DELETE` (409 `LEAGUE_IN_USE`) |
| GET | `/admin/pro/fighters` (win/loss/draw đã cộng trận) | `PRO_FIGHTERS_LIST` |
| POST / PATCH / DELETE | `/admin/pro/fighters`, `/admin/pro/fighters/:id` | `PRO_FIGHTERS_CREATE/UPDATE/DELETE` (409 `FIGHTER_IN_USE`) |
| GET | `/admin/pro/events` (kèm `league_name`, `bouts[]` có `order`, tên đỏ/xanh, `division` của góc đỏ) | `PRO_EVENTS_LIST` |
| POST / PATCH / DELETE | `/admin/pro/events`, `/admin/pro/events/:id` | `PRO_EVENTS_CREATE/UPDATE/DELETE` (409 `EVENT_HAS_RESULTS`) |
| POST | `/admin/pro/events/:id/bouts` | `PRO_BOUTS_CREATE` |
| DELETE | `/admin/pro/events/:id/bouts/:boutId` | `PRO_BOUTS_DELETE` (409 khi đã có kết quả) |
| POST | `/admin/pro/events/:id/bouts/:boutId/move` `{dir}` | `PRO_BOUTS_MOVE` |
| PUT | `/admin/pro/events/:id/bouts/:boutId/result` `{result}` | `PRO_BOUTS_RESULT` |

Nghiệp vụ đáng chú ý:

- Thành tích võ sĩ: một truy vấn gộp `pro_bouts` có kết quả theo võ sĩ (QueryBuilder, tự lọc xóa mềm), cộng vào `base_*`.
- Thêm trận / đổi thứ tự / chọn main event chạy trong một transaction, đánh lại `card_order` 1..n.
- Viết spec cho 2 chỗ dễ sai: tính thành tích (gồm sửa thành tích tổng → gốc) và sắp thứ tự thẻ đấu/main event.
  Theo `rules/cau-truc-app.md` mục 2 luật 10 (chốt 08/12): hàm thuần `export function` ở cuối service, spec ở
  `<resource>.service.spec.ts`; không tạo file hàm thuần riêng.
- Thẻ đấu PRO **không** dùng bảng `matches`: `matches` gắn hạng mục/sơ đồ phong trào và đã bỏ hòa
  (`RemoveDrawAndNoContest`), còn PRO cần `DRAW`. Hình thức thắng dùng cùng tên với `MATCH_RESULT_TYPES` (`KO`, `TKO`,
  `SUBMISSION`, `DECISION`) cộng `DRAW`.

**Migration**: sửa entity → `npx nx run competition:migration-generate --name=AddProLeaguesFightersEvents` →
test → **báo nhóm** → `npx nx run competition:migrate` (DB chung trên VPS). Seed dữ liệu mẫu 10 võ sĩ, 5 league, 4 event
như mock bằng gọi API tay sau khi chạy (không viết SQL seed).

### Web / UI (BaseWeb-Jujitsu)

**Hiện trạng UI (đã mở `/admin/adFighters` chạy mock, 09/12):** màn đã đủ chức năng, có:

- tiêu đề, dải số liệu (tổng, đang thi đấu, số hạng cân, ngừng thi đấu);
- tab lọc theo hạng cân, ô tìm theo tên, biệt danh, đơn vị;
- thẻ võ sĩ hiện hạng, màu thẻ, thắng/thua/hòa;
- form thêm/sửa 10 trường, hộp xác nhận xóa, trạng thái rỗng và lỗi tải (`LoadFailed`).

Các màn cùng nhánh: `/admin/adLeague` (`LeaguesView`), `/admin/adEvents` (`ProEventsView` + `FightCardModal`),
`/admin/adRanking`, `/admin/adDash` (`SystemDashboard` đọc event + xếp hạng). Code ở `src/features/pro/`.

**Không vẽ lại giao diện.** Màn đã theo theme Đại hội X; việc UI chỉ là nối dữ liệu thật và cho đúng quyền, lỗi.

**Việc cần làm:**

1. **Lớp API** `src/api/competition/pro.ts`
   - Đổi path `/pro/{leagues,events,fighters}` → `/admin/pro/...`. `ALWAYS_REAL_PATHS` đã khớp `/admin` nên các path
     này tự gọi BE thật.
   - Thêm interface response snake_case (`IProFighterResponse`, `IProEventResponse`, `IProLeagueResponse`) và hàm đổi
     sang kiểu camelCase hiện có, theo mẫu `athletes.ts`.
   - **Giữ `id: string` ở web**: hàm đổi dùng `String(id)`. Lý do: Select và form đều trả chuỗi (`str(v.leagueId)`,
     `str(v.fighterId)`), nên `ProPages.tsx`, `FightCardModal.tsx`, `SystemDashboard.tsx` không phải sửa. Khi gửi
     body thì đổi `Number(...)`.
   - Đổi `corner` `RED/BLUE` ↔ `red/blue`. `start` giữ dạng `YYYY-MM-DDTHH:mm` (giờ VN).
2. **Quyền**: theo mẫu `AthletesView`.
   - Thêm các mã `PRO_*` vào `src/lib/permissions.ts` (`PERMS`).
   - Gắn `perm` cho mục nav `adLeague`, `adEvents`, `adFighters` trong `src/lib/navigation.ts`.
   - Bọc mỗi màn bằng `<Access perm={..._LIST}>`; nút Thêm, Sửa, Xóa, Thêm trận, Ghi kết quả bọc
     `<Access perm=... hide>`.
3. **Thông báo lỗi**: thêm mã lỗi BE vào `src/lib/http/errors.ts`, câu tiếng Việt lấy lại từ mock: `FIGHTER_IN_USE`,
   `LEAGUE_IN_USE`, `EVENT_HAS_RESULTS`, `EVENT_ENDED`, `BOUT_HAS_RESULT`, `FIGHTER_ALREADY_ON_CARD`,
   `SAME_FIGHTER`, `RECORD_BELOW_CARD`.
4. **Mock** `src/mocks/competition/pro.ts`: bỏ route leagues/events/fighters, giữ rankings.
   - Rankings còn tham chiếu võ sĩ mock (`F1`…). `POST /pro/rankings/:id/rows` đổi sang nhận
     `{fighterId, name, unit}` thay vì tra kho mock.
   - `RankingView` gửi kèm `name`/`unit` lấy từ danh sách `free` (1 chỗ trong `onSubmit`, và `useAddRankRow`).
   - "Tính lại điểm" ở đợt 1 không đếm được trận lưu trên BE. Chấp nhận tạm, sửa ở đợt 2.
5. **Đang tải**: các view PRO trả `null` lúc chờ, nên trang trắng chốc lát. Không bắt buộc; nếu sửa thì dùng
   `PageLoading` có sẵn ở `components/layout`, không tạo component mới.
6. **Chạy với BE**: tạo `.env.development.local` có `NEXT_PUBLIC_API_URL=` (để trống),
   `DEV_API_PROXY_TARGET=http://localhost:3100` (BE local) hoặc gateway VPS. Hiện chạy không có BE thì
   `GET /api/competition/admin/events` đã trả 404 trên console.

**Kiểm tra UI** (sau khi `npm run lint` sạch):

- Mở `/admin/adLeague`, `/admin/adEvents`, `/admin/adFighters`, `/admin/adRanking`, `/admin/adDash` ở desktop
  1440×900 và mobile 375; console không lỗi.
- Võ sĩ: thêm → hiện thẻ mới; sửa thành tích; xóa võ sĩ đang có trận → toast `FIGHTER_IN_USE`.
- Event: tạo event, thêm 2 trận + trận chính, đổi thứ tự, ghi kết quả. Quay lại màn võ sĩ thì thắng/thua tăng đúng.
- Tài khoản thiếu quyền `PRO_FIGHTERS_CREATE`: không thấy nút Thêm.
- F5 giữ dữ liệu (dữ liệu nằm trên BE, không phải mock).

## App mobile (`ReactNative/jujistu-app`) — tab Võ sĩ

Đã đọc ngày 09/12, app ở commit `eef6bda`.

**Tab Võ sĩ của app là VĐV phong trào, không phải võ sĩ PRO.** App không có màn nào dùng league, event PRO hay
bảng xếp hạng PRO (ADR-0019: bảng xếp hạng nằm ngoài phạm vi phase 1). Vì vậy các API `/admin/pro/...` ở trên **chỉ
phục vụ web CMS**. App cần một nhánh API riêng: **API công khai cho VĐV**, lấy từ `athletes` + `registrations` +
`matches` + `brackets` + `videos` mà BE đã có.

### App đang có gì (toàn bộ là dữ liệu tĩnh trong `src/features/athletes/data/athlete-content.ts`)

- **`AthleteListScreen`**, dùng hook `useAthleteList`:
  - thẻ VĐV nổi bật;
  - tìm theo tên hoặc CLB, bỏ dấu tiếng Việt;
  - lọc theo loại hình (Newaza Gi / Newaza NoGi / Fighting / Duo);
  - mỗi dòng có tên, đoàn/CLB, hạng mục, số HCV, đai;
  - VĐV chưa có hồ sơ thì hiện thông báo thay vì mở hồ sơ.
- **`AthleteJourneyScreen`**, dùng hook `useAthleteProfile`:
  - phần đầu: ảnh, đai, tuổi, CLB, số năm thi đấu;
  - số liệu: năm thi đấu, số trận, số thắng, số trận thắng khóa siết; số HCV/HCB/HCĐ;
  - hành trình theo năm: mỗi giải có hạng mục, huy chương, thành tích thắng–thua, có video không, đang diễn ra không,
    và các trận (vòng, thắng/thua, đối thủ, đoàn, hình thức thắng);
  - cột mốc (lên đai, bắt đầu tập);
  - đối thủ thường gặp: số lần gặp và thắng–thua đối đầu;
  - nút theo dõi (chỉ lưu tại chỗ).
- **Hook đã tách khỏi màn hình** (ADR-0019): khi có API, hook chuyển sang TanStack Query qua service của feature và
  giữ nguyên kiểu trả về, nên màn hình gần như không đổi. Đường dẫn API khai ở `src/shared/services/api/paths.ts`
  (hiện mới có identity và commerce).

### API cần thêm ở BE competition (feature `athletes`, controller công khai)

| Method | Path | Trả về |
|---|---|---|
| GET | `/public/athletes?search=&discipline=&page=&limit=` | `id`, `full_name`, `club_name`, `avatar_url`, `division` (hạng mục gần nhất: loại hình · giới · cân), `disciplines[]` (mã loại hình), `gold_medals`, `has_profile` |
| GET | `/public/athletes/:id` | thông tin đầu hồ sơ (`club_name`, `age`, `avatar_url`, `first_year`/`last_year`); `stats` (trận, thắng, thắng khóa siết); `medals` (vàng/bạc/đồng); `career[]` theo giải → `matches[]`; `rivals[]` (top 3) |

Cách tính:

- **Chỉ đưa ra công khai** VĐV có ít nhất một đăng ký `CONFIRMED` ở giải không bật "ẩn khỏi trang công khai".
- `has_profile`: VĐV có ít nhất một trận `FINISHED`.
- **Huy chương** (BE hiện chỉ tính người vô địch, trong `brackets.service`):
  - vàng = thắng chung kết; bạc = thua chung kết; đồng = thua bán kết;
  - sơ đồ vòng tròn thì tính theo thứ hạng;
  - cần nhóm chốt luật đồng; viết thành một hàm thuần dùng chung, có spec.
- **Trận** lấy từ `matches`:
  - tên vòng từ `round_number` so với số vòng của sơ đồ;
  - hình thức thắng = `result_type` + `win_method_desc` + `finish_round`;
  - trận chưa đấu là `pending`; giải đang diễn ra là `is_live`.
- **`has_video`**: có video (Mongo) gắn `athleteId` hoặc `matchId`.
- **Đối thủ**: gom các trận theo VĐV đối diện, lấy 3 người gặp nhiều nhất.
- **Không bao giờ trả** `cccd`, ảnh CCCD hay `dob` (chỉ trả `age`). Đây là dữ liệu cá nhân hiển thị công khai, cần rà
  theo Luật BVDLCN (skill `vn-law-check`): có căn cứ công bố thông tin VĐV thi đấu, VĐV xin gỡ được.

**BE chưa có dữ liệu cho mấy phần của app**: đai và số vạch, cột mốc, giải ngoài hệ thống (ví dụ giải quốc tế 2025
trong mock). Hai cách:

- (a) app ẩn các phần này, `belt` thành tùy chọn;
- (b) thêm cột `belt`, `belt_degrees` vào `athletes` và một bảng cột mốc.

Plan chọn (a) cho phase 1; cần nhóm chốt.

### App: ghép API

1. `paths.ts`: thêm `COMPETITION_API_PATHS.athletes`, `athlete(id)`.
2. `src/features/athletes/services/athlete-service.ts` (theo mẫu `shop/services`): gọi API, đổi snake_case sang
   `AthleteSummary` / `AthleteProfile`, `id` dùng `String(id)`.
3. **Hook** `useAthleteList` và `useAthleteProfile` chuyển sang `useQuery`, giữ nguyên kiểu trả về:
   - tìm kiếm và lọc chuyển lên server;
   - giữ lọc bỏ dấu tại chỗ cho danh sách đã tải;
   - thêm `isLoading` / `isError` / `refetch`.
4. **Màn hình**: thêm trạng thái đang tải và lỗi + thử lại (hiện chưa có vì dữ liệu tĩnh). Ẩn đai và cột mốc khi
   không có dữ liệu. Thẻ VĐV nổi bật lấy từ VĐV có nhiều HCV nhất, thay cho `FEATURED_ATHLETE_ID` cố định.
5. **Mã loại hình**: bộ lọc `Newaza Gi`… đang cố định chữ. Đổi sang mã `disciplines` của BE (lấy từ API hoặc bảng đổi
   mã → nhãn trong app).
6. `npm run verify` của app; chạy Android thật với BE, kiểm danh sách, tìm kiếm, lọc, mở hồ sơ, VĐV chưa có hồ sơ.

## Đợt 2 — bảng xếp hạng

- `features/pro-rankings/`: `pro_rank_tables` (`code`, `label`, `published_at`, `updated_on`), `pro_rank_rows`
  (`table_id`, `fighter_id` null → `pro_fighters` SET NULL, `name`, `unit`, `points`, `move`), `pro_rank_counted_bouts`
  (bảng nối `table_id`,`bout_id`, xóa hẳn).
- API `/admin/pro/rankings`, `/point-rules`, `recalculate`, `publish`, sửa điểm, thêm/gỡ dòng — đúng hợp đồng mock hiện
  tại. Điểm luật (`win 40`, `submission +20`) để ở `common/constants.ts`.
- Ràng buộc đợt 1 cần bổ sung: không xóa kết quả trận đã được tính vào bảng (409); xóa võ sĩ thì dòng xếp hạng
  `fighter_id = null`.
- Web: đổi path, bỏ mock pro.ts hẳn.

## Thứ tự làm đợt 1

1. Thêm quyền vào danh mục `permissions.ts`.
2. `pro-leagues` (entity, DTO, service, controller, context.md).
3. `pro-fighters`.
4. `pro-events` + bouts, spec thành tích + thứ tự.
5. Migration generate, chạy `npx nx sync:check` + `npx nx run-many -t lint test build typecheck`.
6. Báo nhóm → migrate DB chung → chạy competition local, thử Swagger, nhập dữ liệu mẫu.
7. Web: lớp API → quyền → mã lỗi → mock rankings → `npm run lint` → chạy web với BE, kiểm theo mục "Kiểm tra UI".
8. Commit BE trên nhánh `feat/pro-fighters` (push `main` = deploy, nên qua PR); commit web riêng.

## Cần nhóm chốt

- Đặt tên bảng/quyền `PRO_*` như trên có đụng ai đang làm không.
- Ai chạy migrate lên DB chung, lúc nào.
- `unit` của võ sĩ PRO là chuỗi tự do (HN, HCM…) như mock, hay liên kết `clubs`? Plan giữ chuỗi tự do.
