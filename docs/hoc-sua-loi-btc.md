# Ôn tập: các lỗi màn BTC — nguyên nhân trong code, cách sửa, câu thầy có thể hỏi

> Tài liệu học, không phải spec. Số dòng là theo code trên `master` ngày 12/12/2026.
> Mỗi mục: **Hiện tại code làm gì** → **Vì sao sai** → **Sửa thế nào** → **Thầy hỏi thì trả lời**.

---

## 0. Ba khái niệm phải nắm trước (gần như lỗi nào cũng dính)

### 0.1 Trạng thái của TanStack Query
Mọi màn lấy dữ liệu qua hook kiểu `useQuery(...)` (vd. `useEvents`, `useCategories` trong `src/features/competition/*/hooks.ts`). Hook trả về:

| Trường | Nghĩa |
|---|---|
| `data` | `undefined` khi chưa tải xong, có giá trị khi xong |
| `isPending` | chưa có dữ liệu lần nào (đang tải lần đầu) |
| `isError`, `error` | tải lỗi (mất mạng, 500…) |
| `refetch` | gọi lại |

**Gốc của lỗi "trang trắng / hiện số 0":** code hay viết
```ts
const { data: categories = [] } = useCategories(eventId);
```
`= []` là giá trị mặc định khi `data` là `undefined`. Nên lúc **đang tải** hoặc **lỗi mạng**, `categories` vẫn là mảng rỗng → màn tính ra `0`, hoặc hiện "chưa có nội dung". Người dùng không phân biệt được "đang tải", "lỗi" và "thật sự rỗng".
Còn kiểu `if (!event) return null;` thì trả về **không gì cả** → trang trắng.

Đúng phải là 3 nhánh: **đang tải → khung chờ**, **lỗi → báo lỗi + nút Thử lại**, **xong mà rỗng → EmptyState có nút hành động**.

### 0.2 Component dùng chung đã có sẵn
- `src/components/layout/PageStates.tsx`: `StateFrame`, `PageLoading`, `PageError` (có nút "Thử lại").
  Hiện chỉ `loading.tsx` / `error.tsx` của route dùng; **chưa màn feature nào dùng** (grep `StateFrame` trong `src/features` ra 0 kết quả). Việc "Trạng thái tải và lỗi" của Tú là làm 1 component nhận kết quả query và dùng lại ở ~15 màn.
- `src/components/ui/Pager.tsx`: `usePagination(rows, size, resetKey)` cắt mảng theo trang **phía client**, `resetKey` đổi (vd. đổi bộ lọc) thì về trang 1. `Pager` vẽ "1–10 / 37" và 2 nút trước/sau.
  Cột **STT** = `page.page * page.size + i + 1` (không phải `i + 1`, vì sang trang 2 phải bắt đầu từ 11) → việc này đang chờ Quân chốt Pager.

### 0.3 Nhãn cho ô lọc và bàn phím (a11y)
- `FilterItem` (`src/components/ui/Form.tsx:95`) vẽ nhãn bằng `<span className="lbl">`, **không phải `<label>`** → trình đọc màn hình không biết ô input/select tên gì. Cách sửa: thêm `aria-label` cho ô (như `AthletesView` đã làm), hoặc đổi `FilterItem` thành `<label>` bọc ô con (sửa 1 chỗ ăn hết các màn).
- Hàng bảng bấm được: `<tr onClick=...>` (vd. `ClubsView.tsx:84`). Chuột bấm được, nhưng **bàn phím không Tab tới, không Enter được**. Sửa: `tabIndex={0}` + `onKeyDown` bắt `Enter`/`Space`, hoặc đặt `<Link>` trong ô tên.
  Còn thiếu ở `ClubsView`, `CatalogView`, `EventsView`, `LockView`.

---

## 1. Phần chung

| Việc | Ở đâu | Ghi chú |
|---|---|---|
| Trạng thái tải và lỗi (Tú) | ~15 màn dùng `data = []` hoặc `return null` | Làm 1 component kiểu `<QueryState q={query}>` dựa trên `StateFrame`; đang tải → `PageLoading`, lỗi → `PageError retry={refetch}` |
| Nhãn ô lọc + bàn phím | `ClubsView`, `CatalogView`, `EventsView`, `LockView` | Xem 0.3 |
| Cột STT | chờ `Pager` của Quân | Công thức STT ở 0.2 |

---

## 2. Từng màn

### btc/dash — `features/competition/dashboard/components/DashboardView.tsx`
1. **Chưa có giải thì trang trắng** — dòng 28: `if (!event) return null;`. Không có giải nào thì `useCurrentEvent()` trả `event = undefined` → trả null → trắng.
   Sửa: tách 3 trường hợp — đang tải (`isPending` của `useCurrentEvent`) → khung chờ; lỗi → PageError; xong mà không có giải → EmptyState "Chưa có giải nào" + nút "Tạo giải" (`/btc/events/new`).
2. **Số liệu hiện 0 khi đang tải** — dòng 23–24 `categories = []`, `matches = []` → KPI "0/0". Sửa: lúc đang tải hiện "—" như ô hồ sơ đã làm (`s?.approvedAthletes ?? "—"`, dòng 123).
3. **Chữ "Môn Jujitsu" gắn cứng** — dòng 108. Nên lấy từ dữ liệu giải (nếu API có trường môn) hoặc bỏ đi; gắn cứng thì giải môn khác vẫn hiện "Jujitsu".

### btc/events — `events/components/EventsView.tsx`, `EventFormView.tsx`
1. **Chưa phân trang, STT** — bảng dòng ~97–130 map thẳng `rows.map(...)`. Sửa: `const page = usePagination(rows, 10, q)`, map `page.rows`, thêm `<Pager p={page} />` và cột STT.
2. **id sai chỉ báo lỗi, không có nút quay lại** — `EventFormView.tsx:43`: `return <Alert tone="err">Không tìm thấy giải.</Alert>`. Sửa: dùng `EmptyState` + nút "Về danh sách giải" (`/btc/events`), giống mẫu `CatalogRefereeDetail` (`CatalogView.tsx:146–155`).
   Lưu ý thêm dòng 41: `if (!events) return null;` → cũng trắng khi đang tải/lỗi.

### btc/clubs — `clubs/components/ClubsView.tsx`, `ClubModals.tsx`
1. **Danh sách rỗng không có nút "Tạo CLB"** — `ClubsView.tsx:68–69`: một EmptyState dùng chung cho cả "chưa có CLB nào" và "lọc không ra". Sửa: nếu `clubs.length === 0` → EmptyState "Chưa có CLB" + nút Tạo CLB (bọc `<Access perm=... hide>`); còn lọc rỗng → giữ câu "Đổi từ khóa…".
2. **SĐT không kiểm** — `ClubModals.tsx:61–62` ô số điện thoại không có validate. Thêm vào mảng `errs` (dòng 15–18), vd. `/^0\d{9}$/` cho số di động VN 10 số (có thể cho phép `+84`).
3. **Tên không trim** — dòng 22 gửi `input: f` nguyên bản; dòng 16 chỉ *kiểm* `f.name.trim()` chứ không *gửi* bản trim → " CLB A " lưu kèm dấu cách, tìm kiếm/so trùng sai. Sửa: gửi `{ ...f, name: f.name.trim(), shortName: f.shortName.trim(), ... }`.

### btc/athletes — `athletes/components/AthletesView.tsx`, `AthleteFormModal.tsx`
1. **"Xóa bộ lọc" không xóa lọc CLB** — `AthletesView.tsx:37–41` hàm `reset` chỉ `setQ`, `setGender`, `setActive`, **thiếu `setUnit("all")`**. Sửa 1 dòng.
   Thầy hỏi "sao bị sót?": vì `unit` được khởi tạo từ `?unitId=` trên URL nên lúc viết coi nó là "ngữ cảnh" chứ không phải bộ lọc. Nếu muốn xóa hẳn thì cũng nên xóa `?unitId` trên URL (`router.replace("/btc/athletes")`), không thì F5 lại lọc.
2. **Ngày sinh cho nhập tương lai** — `AthleteFormModal.tsx:93` `<Input type="date">` không có `max`. Sửa: `max={hôm nay}` (chặn trên giao diện) **và** kiểm trong `submit` (dòng 46–50) vì `max` chỉ là gợi ý của trình duyệt, gõ tay/gọi API vẫn lọt.
3. **CCCD không kiểm** — dòng 106. CCCD gắn chip là **12 chữ số** → `/^\d{12}$/` (để trống thì cho qua nếu không bắt buộc). CCCD là dữ liệu cá nhân nhạy cảm → màn danh sách đã che bằng `maskId`.
4. **Thêm ô đai (module 6)** — chưa có trường đai trong `AthleteInput`. Phải thêm cả 3 lớp: kiểu trong `src/api/competition/athletes.ts`, mock trong `src/mocks/...`, ô chọn trong form (dùng `Select`, danh sách đai cố định).

### btc/approval — `registration/components/ApprovalView.tsx`
1. **Ngày nộp mất năm và giờ** — dòng 166–167: `{v.submitted.slice(0, 5)}`. `submitted` = `formatDateTime(...)` = `"14/11/2026 08:00"`, cắt 5 ký tự còn `"14/11"`. (Có `title` để hover thấy đủ, nhưng điện thoại không hover được.) Sửa: hiện đủ, hoặc `dd/mm/yyyy` + giờ xuống dòng nhỏ.
2. **Nút lọc ghi "Bộ lọc •" thay vì số bộ lọc** — dòng 95 dùng `hasActiveFilters` (`filters.ts:16`) trả **true/false**. Sửa: viết `countActiveFilters` đếm số trường khác `EMPTY_FILTERS` (+1 nếu tab trạng thái ≠ `PENDING`) → hiện "Bộ lọc (2)".

### btc/register — `registration/components/RegisterEntriesView.tsx`
1. **Đội có 2 thành viên trùng tên thì mất 1 dòng** — dòng 282: `<Tr key={m.name} sub>`. React dùng `key` để nhận diện phần tử; 2 phần tử cùng key → React cảnh báo và **chỉ giữ một** khi so khớp → mất dòng. Sửa: key theo id thành viên (hoặc `${m.name}-${index}` nếu không có id).
   **Câu thầy rất hay hỏi:** "key trong React dùng để làm gì?" → để React biết phần tử nào là phần tử nào giữa 2 lần render, từ đó giữ/xóa/di chuyển DOM đúng. Key phải **duy nhất trong cùng danh sách** và **ổn định**; tên người không duy nhất.
2. **Tab "Theo VĐV" chưa phân trang và tìm kiếm** — dòng 303–310 map thẳng `matrix`. Ô tìm (dòng 151) chỉ lọc tab kia. Sửa: lọc `matrix` theo tên VĐV rồi `usePagination(matrixFiltered, 10, query)` + `<Pager>`.

### btc/lock, btc/weights — `categories/components/LockView.tsx`, `WeightsView.tsx`
1. **Khóa đăng ký ở weights không hỏi lại (ở lock thì có)** — `WeightsView.tsx:160`: `onClick={() => toggleReg.mutate(...)}` gọi API ngay. `LockView.tsx:263` thì mở `LockConfirmModal` trước. Sửa: weights cũng mở `LockConfirmModal` (component đã có, dùng lại, không viết mới).
   Thầy hỏi "sao phải hỏi lại?": khóa danh sách ảnh hưởng tới bước bốc thăm/tạo sơ đồ; thao tác có hậu quả thì phải xác nhận, và 2 màn cùng một hành động phải cư xử giống nhau.
2. **Chưa có giải nào vẫn hiện bảng rỗng** — không có giải → `eventId` rỗng → `cats = []` → vẽ bảng không dòng. Sửa: kiểm `!event` trước → EmptyState "Chưa có giải" + nút tới `/btc/events`. Thêm: tab loại hình (`WeightsView.tsx:182–183`) hiện **cả** EmptyState **lẫn** bảng rỗng ngay dưới — nên là `? :`.

### btc/draw — `brackets/components/DrawView.tsx`
**Đang tải thì hiện nhầm "Giải chưa có nội dung"** — dòng 114 `cats = []`, dòng 214–216 `cats.length === 0 ? <EmptyState "Giải chưa có nội dung">`. Lúc đang tải `cats` cũng rỗng → hiện câu sai, còn có nút dẫn đi tạo nội dung. Sửa: kiểm `isPending`/`isError` của `useCategories` trước (đúng việc "Trạng thái tải" ở phần chung).

### btc/matches — `matches/components/MatchesView.tsx`
1. **Lọc giờ không kiểm "từ" ≤ "đến"** — dòng 50–51 lọc `time >= t1` và `time <= t2`. Nếu t1 = 15:00, t2 = 09:00 → không trận nào thỏa → danh sách rỗng mà không báo vì sao. Sửa: khi `t1 > t2` hiện lỗi dưới ô (hoặc tự đổi chỗ), và `min={t1}` cho ô "đến" (dòng 150).
   So chuỗi `"09:30" < "15:00"` đúng được vì định dạng `HH:mm` luôn 2 chữ số — thầy có thể hỏi.
2. **Ngày hiển thị mất năm** — dòng 193: `formatDate(m.date).slice(0, 5)` → "14/11". Bỏ `.slice(0, 5)` hoặc ít nhất hiện năm khi giải kéo qua năm mới.

### btc/schedule — `schedule/components/ScheduleView.tsx`, `schedule/hooks.ts`
1. **Rời trang khi còn thay đổi chưa lưu không cảnh báo** — `board.dirty` (hooks.ts:74, :218) đếm thay đổi nhưng không ai dùng để chặn rời trang. Sửa 2 lớp:
   - Đóng tab / F5: `useEffect` gắn `window.addEventListener("beforeunload", e => { if (dirty) e.preventDefault(); })`.
   - Bấm link trong app (Next.js chuyển trang phía client, `beforeunload` **không** chạy): chặn ở chỗ bấm link (sidebar) hoặc hỏi bằng `ConfirmDialog`. Đọc `node_modules/next/dist/docs/` trước khi làm vì bản Next này đổi API.
2. **Nút "Hủy" bản nháp không hỏi lại** — dòng 200: `onClick={board.cancel}` xóa ngay mọi thay đổi. Sửa: mở `ConfirmDialog` "Bỏ N thay đổi chưa lưu?" rồi mới `board.cancel()`.

### btc/referees, btc/assign — `referees/components/RefereeModals.tsx`
1. **Sửa trọng tài vẫn lưu được tên trống** — modal sửa bản chụp (dòng 298–314): nút Lưu chỉ `disabled={!changed}`, không kiểm `f.name.trim()`, và gửi `name: f.name` không trim. Modal tạo (dòng 241) thì có kiểm. Sửa: `disabled={!changed || !f.name.trim()}` + gửi `f.name.trim()`.
2. **Ô "Cấp" nhập tự do, lệch với form tạo** — form sửa dòng 328–329 dùng `<Input>`; form tạo dòng 277–281 dùng `<Select>` với 4 cấp. Gõ tự do → sinh "cấp 1", "Cấp1"… → bộ lọc theo cấp ở `CatalogView` tách thành nhiều nhóm. Sửa: dùng chung 1 hằng danh sách cấp (đã có `LEVELS` trong feature referees) cho cả 2 form.

### btc/standings — `results/results-groups.ts`
**Hai đơn vị bằng huy chương vẫn bị xếp khác hạng** — dòng 51: `rank: i + 1`. Sắp xếp (dòng 45) theo vàng → bạc → đồng → **tên**, nên 2 đơn vị bằng hệt nhau vẫn bị xếp 1 và 2 chỉ vì tên.
Sửa: xếp hạng kiểu thi đấu "1-1-3" — nếu bằng vàng/bạc/đồng với dòng trước thì lấy hạng của dòng trước, không thì `i + 1`:
```ts
const same = (a, b) => a.gold === b.gold && a.silver === b.silver && a.bronze === b.bronze;
let rank = 0;
return tally.map((t, i) => { if (i === 0 || !same(t, tally[i - 1])) rank = i + 1; return { ...t, rank, ... }; });
```
Đã có file test `results-groups.test.ts` → thêm 1 ca hai đơn vị bằng nhau.

### btc/refCatalog, admin/adReferees — `app/.../[id]/page.tsx`, `CatalogView.tsx`
1. **id sai vẫn gọi API với NaN** — `page.tsx`: `<CatalogRefereeDetail id={+id} />`. `+"abc"` = `NaN` → `useRefereeProfile(NaN)` gọi `/referees/NaN`. Sửa: trong page kiểm `/^\d+$/.test(id)`, sai thì `notFound()` (Next sẽ hiện `app/not-found.tsx`); hoặc trong hook thêm `enabled: Number.isInteger(id)`.
   (Mẫu đúng có sẵn: `AthletesView.tsx:23` kiểm `/^\d+$/` cho `unitId`.)
2. **Đang tải ra trang trắng** — `CatalogView.tsx:145`: `if (isPending) return null;`. Sửa: trả khung chờ (component chung ở mục 1).
3. **Năm sinh không giới hạn** — dòng 227 `<Input type="number">` không `min/max`, nhập 0 hay 3000 đều được. Sửa: `min=1940 max={năm nay - 18}` (tùy luật trọng tài) + kiểm trong `invalid` (dòng 196).

### Trang công khai — `public-site/components/PublicFrame.tsx`
**Nút "Về bàn điều hành" hiện cho cả khán giả chưa đăng nhập** — dòng 58–60 luôn vẽ nút. Khán giả bấm vào sẽ bị `proxy.ts` đẩy sang trang đăng nhập — vô nghĩa và lộ đường dẫn nội bộ. Sửa: lấy `user` từ `useAuth()` (`src/context/AuthContext.tsx`), có user thì hiện "Về bàn điều hành", không có thì chỉ hiện "Đăng nhập".
Lưu ý: ẩn nút chỉ là **giao diện**; bảo vệ thật vẫn là `proxy.ts` + quyền ở BE.

---

## 3. Thứ tự làm đề xuất (plan)

1. **Component trạng thái tải/lỗi dùng chung** (Tú) — vì dash, draw, events, refCatalog, weights đều phụ thuộc. Làm 1 lần, áp từng màn.
2. **Sửa 1–2 dòng, ít rủi ro** (làm trong 1 buổi): reset lọc CLB (athletes), `key` thành viên (register), bỏ `.slice(0,5)` (approval, matches), trim tên (clubs, referees), `rank` hòa (standings + test), kiểm id NaN (refCatalog), ẩn nút công khai.
3. **Validate form**: SĐT, CCCD, ngày sinh, năm sinh, giờ từ ≤ đến, ô Cấp dùng Select.
4. **Hỏi lại trước thao tác nguy hiểm**: khóa ở weights (dùng `LockConfirmModal`), Hủy nháp lịch, cảnh báo rời trang.
5. **Phân trang/STT**: events, tab "Theo VĐV" — sau khi Quân xong Pager.
6. **Nhãn ô lọc + bàn phím** cho 4 màn.
7. **Ô đai** (module 6): API → mock → form.
8. Mỗi bước: `npm run lint` (tsc + `scripts/check-ui.mjs`), mở trang thật xem desktop + mobile.

---

## 4. Câu thầy hay hỏi — trả lời ngắn

- **Vì sao không để `data = []` cho gọn?** Vì nó gộp 3 trạng thái (đang tải / lỗi / rỗng thật) làm một → người dùng thấy "0" hoặc "chưa có" sai sự thật.
- **Validate ở giao diện có đủ không?** Không. `max`, `required` của HTML chỉ chặn người dùng bình thường; ai gọi thẳng API vẫn gửi được → BE phải kiểm lại. FE kiểm để báo lỗi sớm, dễ hiểu.
- **`key` trong React?** Định danh ổn định, duy nhất trong danh sách, để React so khớp phần tử giữa 2 lần render. Dùng tên/index dễ lỗi khi trùng hoặc khi danh sách đổi thứ tự.
- **Phân trang client vs server?** `usePagination` cắt mảng đã tải hết về — ổn khi vài trăm dòng. Dữ liệu lớn thì phải phân trang ở API (`page`, `size`), có kiểu `IPage` trong `src/api/competition`.
- **Ẩn nút có phải là phân quyền?** Không. `<Access hide>` / ẩn nút chỉ là trải nghiệm; quyền thật kiểm ở `proxy.ts` (route) và BE (API).
- **Sao so giờ bằng chuỗi được?** Định dạng `HH:mm` cố định 2 chữ số nên thứ tự chữ = thứ tự thời gian.
- **Xếp hạng đồng hạng?** Kiểu "1-1-3": hai đơn vị bằng nhau cùng hạng 1, đơn vị kế tiếp hạng 3 (không phải 2).
- **CCCD là gì về pháp lý?** Dữ liệu cá nhân (Luật BVDLCN) → che khi hiển thị (`maskId`), chỉ người có quyền mới xem đủ.
