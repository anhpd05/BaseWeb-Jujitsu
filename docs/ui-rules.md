# Quy tắc giao diện — viết màn hình cho đồng bộ

Áp dụng cho mọi người và mọi AI agent sửa giao diện trong repo này. Token màu/chữ: [design-tokens.md](design-tokens.md).
Thiết kế gốc: `VIMMA-Jujitsu-MMA-Full.html` (mở bằng trình duyệt, đổi màn bằng sidebar).

Kiểm tra trước khi gửi code:

```bash
npm run lint       # tsc + kiểm tra UI
npm run lint:ui    # chỉ kiểm tra UI (scripts/check-ui.mjs)
```

## 1. Quy tắc cứng (máy kiểm tra)

| Mã | Quy tắc |
|---|---|
| C1 | Không viết mã màu (`#hex`, `rgb()`, `hsl()`) trong `.ts/.tsx`. Dùng `"var(--token)"`. |
| C2 | Không viết mã hex trong CSS, trừ file token `src/styles/tokens-dai-hoi.css`. |
| R1, R2 | Không `borderRadius`. Trong CSS chỉ `border-radius: 0` hoặc `50%`. Thiết kế là góc vuông. |
| F1, F2 | Không viết tên font. Dùng `var(--f-display)`, `var(--f-body)`, `var(--f-mono)`. |
| T1 | Mọi `var(--x)` phải có định nghĩa. Gõ sai tên token là lỗi. |
| X1 | Class modifier (`.x` trong `.a.x`) không được trùng tên một class component dùng độc lập. Đã gây lỗi thật: `.md` (lưới) phá mọi modal cỡ vừa (`.modal.md`), `.main` của khung app phá trận chính trong thẻ đấu. Đặt modifier dạng `is-…` (`is-main`, `is-link`) hoặc có tiền tố component. |

Ngoại lệ thật sự cần (ví dụ `<meta theme-color>` bắt buộc giá trị thực): thêm comment `ui-check-ignore` trên cùng dòng hoặc `ui-check-ignore-next` ở dòng trên, **kèm lý do**. Dữ liệu trong `src/mocks/` không bị kiểm tra.

## 2. Kiến trúc

- `src/app/**/page.tsx` chỉ ghép component của feature, không chứa giao diện hay logic.
- `src/components/ui/` là design system: chỉ nhận props, không gọi API, không biết nghiệp vụ. Import từ `@/components/ui`.
- `src/components/patterns/` là mẫu trang dùng chung (danh sách CMS `AdminList`, form theo schema).
- `src/features/<miền>/` chứa nghiệp vụ: `components/`, `hooks.ts`, `model.ts` (hàm thuần), `index.ts` (API công khai). Feature khác chỉ import qua `index.ts`.
- Style dùng chung nằm trong `src/styles/design.css` (trong `@layer components`). Style một lần dùng có thể để `style={{…}}` nhưng vẫn phải dùng token.
- **Giữ CSS gọn.** Thứ tự ưu tiên khi cần style:
  1. Dùng lại class và component có sẵn (`.btn`, `.field`, `.lbl`, `.inp`, `.panel`…) hoặc đổi token; không viết thêm CSS.
  2. Thêm ngắn: chỉ khai phần khác với class sẵn có, gộp selector, không lặp khai báo, dùng shorthand (`font:`, `inset:`).
  3. Style riêng của một màn (vd. hero, layout chỉ màn đó dùng): tạo file mới `src/styles/<màn>.css` (bọc
     `@layer components`, viết lồng `&` cho ngắn), import trong `src/app/globals.css`. Không đổ thêm vào `design.css`.
     Mẫu: `src/styles/login.css`.
  - Rút gọn hay tách file thì kết quả phải giữ nguyên: chụp lại 375 / 768 / 1440px trước và sau, so không lệch.
- File đặc biệt của Next áp cho mọi trang trong folder chứa nó, nên đặt theo khu, không đặt từng trang. Nội dung dùng
  chung ở `src/components/layout/PageStates.tsx` (`PageLoading`, `PageError`, `PageNotFound`); file đặc biệt chỉ gọi lại:
  - `loading.tsx`: màn chờ lúc chuyển trang (`<PageLoading />`, có `role="status"`).
  - `error.tsx`: lỗi lúc chạy; bắt buộc `"use client"`, props Next 16 là `{ error: unknown; retry }` (không còn `reset`),
    trả `<PageError error={error} retry={retry} />`. Đặt trong khu để menu và thanh trên vẫn còn.
  - `not-found.tsx`: một file ở gốc `app/` cho mọi đường dẫn sai; khu nào cần 404 riêng mới thêm.
  - Ở gốc `app/` (trang không có khung khu) truyền `standalone`.
  - Làm khu hoặc route mới (folder có `layout.tsx` riêng) chưa có các file này thì thêm cùng lúc.
- Khu nội bộ mới (cần đăng nhập): khai `AREA_ROLES` (`"ANY_ADMIN"` nếu mọi tài khoản nội bộ được vào, màn bên trong lọc theo
  quyền) và thêm đường dẫn vào `matcher` của `src/proxy.ts`. Màn cần quyền thì khai `perm` ở mục NAV
  (`src/lib/navigation.ts`); nút cần quyền bọc `<Access perm=... hide>` (`src/components/layout/Access.tsx`).
  Màn chiếu/tablet ở sân không cần đăng nhập thì thêm vào `OPEN_HEADJUDGE_SCREENS`.
- Trước khi tạo class/component mới, tìm trong `design.css` và `components/ui/index.ts`. Thứ gì dùng ở ≥ 2 màn thì đưa vào design system.

## 3. Bố cục một trang

Mọi trang trong khu nội bộ (BTC, Admin, Trọng tài chính) theo đúng thứ tự:

```
<PageHeader eyebrow title subtitle actions />     tiêu đề trang
<SignatureBand kind="stats" stats=[…] />          dải số liệu hero (không bắt buộc, tối đa 4 ô)
<FilterBar> <FilterItem/>… </FilterBar>           tìm + lọc (Tabs đếm số đặt hàng riêng)
<Card> <Table/> <CardFooter><Pager/></CardFooter> </Card>   nội dung chính
```

```tsx
<PageHeader
  eyebrow="Tổ chức giải · Giải Vô địch 2026"     // nhóm sidebar · ngữ cảnh
  title="Xác nhận đăng ký"                         // trùng tên sidebar / breadcrumb
  subtitle="Một câu nói màn này làm gì."
  actions={<>
    <Button variant="ghost" icon="download">Xuất file</Button>
    <Button variant="primary" size="lg" icon="check">Duyệt tất cả (5)</Button>   // tối đa 1 nút primary trên màn
  </>}
/>
<SignatureBand kind="stats" stats={[["Chờ duyệt", 9, "amber"], ["Đã duyệt", 69, "green"], ["Có cảnh báo", 4, "amber"]]} />
```

- **Chỉ một dải số liệu, tối đa 4 ô**, cùng một phạm vi đếm (đừng trộn số theo bộ lọc với số toàn bộ). Không đặt
  `SignatureBand` và `KpiStrip` cạnh nhau. `KpiStrip` chỉ dùng khi trang không có hero (ví dụ Tổng quan).
- `SignatureBand` chỉ vẽ hình minh họa với `kind` là `gauge`, `ring`, `tiles`; các `kind` khác chỉ hiện số — đừng truyền
  `visual` cho chúng (code chết; `caption` thành tooltip của dải). Không thêm hình trang trí mới (đai obi, con dấu…).
- `h1` trùng tên mục sidebar và breadcrumb; tên giải, ngày… đưa xuống `eyebrow`/`subtitle`.
- Màn chi tiết có nút quay lại: truyền `back={{ label, onClick }}` cho `PageHeader`, không đặt `<button className="back">`
  trước nó. `PageHeader` phải là phần tử đầu trang thì theme Đại hội mới vẽ thành băng hero tràn lề; `SignatureBand` đặt
  ngay sau để dính dưới hero. Thanh chọn, Alert… đặt sau dải số liệu.
- Thanh trên và sidebar do `AppLayout` dựng (`Sidebar`, `Topbar`, bọc trong `AuthProvider`); trang không tự vẽ lại.

## 4. Mẫu bố cục

| Mẫu | Khi nào | Class / component | Ví dụ |
|---|---|---|---|
| Bảng trong thẻ | Danh sách thường | `Card` > `Table` + `CardFooter` (chỉ `Pager`, canh phải) | CLB, VĐV, Khóa danh sách |
| Danh sách + popup xử lý | Xử lý lần lượt từng mục (duyệt, chấm, kiểm tra) | Hàng bấm được mở `Modal`; popup có nút Trước / Sau và tự sang mục kế tiếp sau khi quyết định | Duyệt đăng ký (`ReviewModal`) |
| Danh sách + chi tiết cạnh nhau | Xem một mục trong khi vẫn thấy cả danh sách (không phải thao tác lặp) | `.mdv` (rộng 1.5 : 1), `.mdv.side` (240px bên trái), `.mdv.side-r` (450px bên phải) | Sơ đồ, Giải đấu |
| Thẻ đấu | Mọi danh sách trận | `FightRow` từ `@/features/competition/matches` | Tổng quan, Trận đấu |
| Lưới thẻ | Thực thể có ảnh / số lớn | `.livegrid`, `.pf-grid` + `.pf-card`, `.grid-cards` | Trận đang đấu, Võ sĩ PRO |
| Màn hero riêng | Tổng quan | `.dash-*` | Tổng quan BTC, Tổng quan hệ thống |
| Màn sân toàn màn hình | Trình chiếu, đồng hồ, tablet, observer | `DisplayFrame` (`live-scoring/components/Displays.tsx`) + `.dsp-*` (`displays.css`): thanh đầu có biểu trưng, nút Thoát, h1 `.sr-only`, chữ `clamp()` theo `vw` | Trình chiếu 1–2, Đồng hồ, Tablet |

Hai góc của trận luôn đặt **Đỏ trước** (bên trái, hoặc phía trên khi xếp dọc), Xanh sau — ở mọi màn: trình chiếu, tablet,
bàn điều khiển, bảng chấm giám định, thẻ trận, bảng điểm.

Panel:

```tsx
<section className="panel">
  <div className="panel-h">
    <b className="h2">Hồ sơ chờ duyệt</b>
    <span className="badge">8 / 9</span>
  </div>
  {/* hàng nội dung, hoặc <div className="panel-b">…</div> */}
</section>
```

Nút Lưu / Hủy của form: đặt `<div className="mf">` **bên trong** panel/thẻ, cuối cùng — nền trong suốt, vạch ngăn phía trên, nút chính bên phải. Không tô nền tối riêng cho thanh này: nền gần trùng `--ground` làm thanh nút "rơi" khỏi thẻ, và nền của phần tử con đè mất viền `inset` của thẻ. Chân `Modal` đã tự xử lý (nền `--raise`, dính đáy).

Bảng: `<Table minWidth={…}>`, hàng `className="hov"` (hover), `"clk"` (bấm được), `"hl"` (đang chọn — vạch đỏ bên trái). Cột thao tác dùng `IconButton` căn phải.

- Số, ngày, kg canh phải + `tabular-nums` (`th.r`, `td.r`, `td.num`). Trạng thái là `Badge`/chấm **kèm chữ**, không chỉ màu.
- Ô hai dòng (tên + mã, tên + đơn vị): dòng phụ là phần tử khối (`<small>` `display:block`), không nối chuỗi `" · "` thành một dòng dài.
- Một thực thể một ô: avatar màu (`.av` + `style={{ background: màu dữ liệu }}`) + tên + mã, thay vì tách cột Ảnh/ID/Tên.
- Hàng bấm được mà bên trong có nút: nút gọi `e.stopPropagation()` để không chạy hai hành động. Phần tử bấm được phải là
  `<button>`/`<a>`, hoặc có `role` + `tabIndex` + Enter/Space; không gắn con trỏ tay khi không có handler.

## 5. Thành phần — chọn đúng cái

| Cần | Dùng | Không dùng |
|---|---|---|
| Nút | `Button` với `variant`: `primary` (đỏ, hành động chính), `default`, `ghost`, `dark` (nút sáng), `ok`, `danger`; `size` `sm`/`lg`; `icon` | `<button className="…">` tự chế |
| Nút chỉ icon | `IconButton icon label tone` — `label` bắt buộc (tooltip + accessibility) | icon không nhãn |
| Trạng thái | `Badge tone`: `pending` (chờ), `ok`, `red`, `live` (nhấp nháy), `blue`, `navy`, `teal`, `ink`, `outline`, `neutral` | chữ màu tự tô |
| Lọc theo nhóm | `Tabs` (có `count`) | `Chips` cho lọc cấp trang |
| Chọn trong modal | `Chips` | — |
| Tìm kiếm | `SearchInput` trong `FilterItem` (có nhãn + `aria-label`) | `<input>` trần, `div` bọc `style={{ width }}` |
| Bộ lọc nhiều trường | `FilterBar` + `FilterItem`, để sau nút "Bộ lọc" nếu template không có; nút ghi số lọc đang bật ("Bộ lọc · 2") | chấm "•" luôn bật |
| Rỗng | `EmptyState title` + một câu giải thích + **hành động đầu tiên** (nút tạo, link sang màn trước trong luồng) | đoạn chữ trống |
| Không có kết quả lọc | `EmptyState` nhắc lại từ khóa/bộ lọc ("Không có VĐV khớp “abc”") + nút "Xóa bộ lọc" | "Đổi từ khóa hoặc bộ lọc." |
| Lỗi tải dữ liệu | `Alert tone="err"` + nút "Thử lại" (`refetch`) | `return null` (trang trắng mãi) |
| Ảnh huy chương hạng 1–3 | `medalImage(rank, "front")` (`src/lib/dai-hoi-assets.ts`), `alt=""` khi số hạng đã có chữ | icon `medal`, chữ tô vàng/đỏ |
| Thông báo trong trang | `Alert tone` (`info`, `warn`, `err`, `ok`) | — |
| Phản hồi sau thao tác, lỗi từ máy chủ, lỗi đăng nhập | `useToast()` từ `@/store/toast`: thả xuống ở giữa đầu trang, `"ok"` tự tắt sau 3,6 s, `"err"` sau 6 s, có nút đóng. Gọi được ngay trước `router.push` (toast hiện ở trang đích, F5 vẫn hiện nốt) | `alert()`, dòng chữ đỏ tự chế dưới form |
| Xác nhận xóa / không hoàn tác | `ConfirmDialog danger` | `confirm()` |
| Form | `Field`, `FormGrid`, `Input`, `Select`, `Textarea`, `Switch` | — |
| Icon | `Icon name` từ `components/ui/icons.ts` (nét đơn, 14–20px) | emoji, ảnh icon |

Thêm icon: thêm vào `icons.ts` theo cùng định dạng (dữ liệu path lucide), không nhúng SVG lẻ trong feature.

## 6. Văn phong và dữ liệu

- Tiếng Việt có dấu. Nhãn nút là động từ ngắn ("Duyệt", "Khóa", "Tạo giải"); CSS tự in hoa — viết chữ thường trong code.
- Tiền: `money()` (`features/commerce/shop/model.ts`) → `1.280.000đ`. Không dùng ký hiệu `₫`: font Barlow không có, trình duyệt lấy font khác nên lệch kiểu chữ.
- Số và thời gian: dùng hàm trong `@/lib/format` (`formatDate`, `formatDateTime`, `initials`…). Giờ hệ thống mẫu: `NOW` trong `@/lib/clock`.
- Màn hình mới đi qua API như mọi màn khác: hàm gọi trong `src/api/<service>/`, mock backend trong `src/mocks/<service>/` (dữ liệu khởi tạo + route + kiểm tra nghiệp vụ, trả lỗi `HttpError` có thông điệp tiếng Việt). Ví dụ đầy đủ: nhánh PRO — `src/api/competition/pro.ts` + `src/mocks/competition/pro.ts` + `src/features/pro/`. Không để dữ liệu mẫu trong component.
- Mọi nút trên màn phải làm việc thật qua API (tạo / sửa / xóa / chuyển trạng thái), kể cả khi backend còn là mock. Chưa có chức năng thì **không đặt nút** (không nút xám "Sắp có"). Thao tác không hoàn tác dùng `ConfirmDialog`, nêu tên đối tượng và hậu quả; nghiệp vụ bị chặn (xóa thứ đang được dùng…) do backend từ chối kèm lý do, giao diện hiện lý do bằng toast.
- Không lộ chữ của dev ra giao diện: tên field/enum (`CONFIRMED`, `referee_id`, `result_type`), mã chế độ, "prototype", "contract", ghi chú thiết kế ("A ·", "file 09"). Enum hiển thị qua bảng nhãn tiếng Việt.
- Không bịa dữ liệu hiển thị (giờ, phòng, số đếm giả). Không có field thì không hiện.
- Không tự thêm nghiệp vụ mà README/Docs đã loại khỏi phạm vi (xem mục "Phạm vi đã thu gọn" trong README).

## 7. Responsive và trạng thái

- Mốc: 1100px (sidebar thu, ẩn ô tìm nhanh), 900px (sidebar chỉ icon, lưới về 1 cột), 640px (sidebar thành thanh dưới).
- Lưới hai cột dùng `minmax(0, …)` để không tràn; bảng rộng dùng `minWidth` của `Table` (cuộn ngang).
- Mọi phần tử bấm được có `:hover`, và focus thấy được (viền đỏ 2px có sẵn trong `design.css` cho button/input/a).
- Hiệu ứng nhấp nháy dùng `vmPulse`; đã tự tắt khi người dùng bật `prefers-reduced-motion`.
- Vùng bấm tối thiểu 24×24px (nút chính, ô vai trò, nút trên màn sân: 44px). Nút dạng chữ (`button.link`, `.back`,
  `.switch`) đã có `min-height:24px`.
- Mỗi màn đúng một `<h1>` (nội bộ: `PageHeader`; màn chiếu không có tiêu đề: h1 ẩn `.sr-only`).
- Nút bật/tắt (chip lọc, chọn ngày, chọn sàn) có `aria-pressed`; nút mở/thu có `aria-expanded`; thanh bước có `aria-current="step"`;
  chọn một trong nhiều phương án dùng `role="radiogroup"` + `<input type="radio">`.
- Trang không được tràn ngang ở 375px: lưới cố định viết bằng class có media query (không `gridTemplateColumns` inline,
  vì inline thắng luật gom 1 cột), cột tối thiểu `minmax(min(360px,100%),1fr)`.

### Tương phản (WCAG AA)

Chữ thường cần 4,5:1, chữ lớn (≥24px, hoặc ≥18,7px đậm) cần 3:1. Chọn token theo **vai trò**, không theo màu:

| Cần | Dùng | Không dùng |
|---|---|---|
| Chữ đỏ nhỏ (eyebrow, link, `.c-red`, trạng thái) | `--redTx` | `--red` (3,6:1 trên navy) |
| Nền đỏ có chữ trắng (nút chính, badge, thẻ gấp, đếm) | `--redSolid` | `--red` (Đại hội: 3,7:1) |
| Chữ cam / xanh lá / xanh dương / teal nhỏ | `--amberTx`, `--greenTx`, `--blueTx`, `--tealTx` | `--amber`, `--green`, `--blue`, `--teal` |
| Chữ trên nền màu sáng (`--green`, `--gold`, `--amber`) | `--black` hoặc `--on-inv` ở theme tối; nền sáng không dùng `--on-inv` (là trắng) | `--white` (xanh lá + trắng 2,4:1) |
| Chữ phụ nhỏ, placeholder | `--muted`, `--faint` | `--ghost` (chỉ trang trí: icon kéo, vạch, viền) |
| Số liệu, đồng hồ cỡ ≥24px | được dùng màu gốc `--red`, `--blue`… | — |
| Vạch / viền / chấm góc xanh (không phải chữ, cần 3:1 với nền) | `--blueLine` | `--blue` (Đại hội trên navy: 2:1) |
| Vòng focus bàn phím, viền ô nhập khi focus | `--focus` | `--red` (Đại hội trên thẻ navy: 3,1:1, sát ngưỡng) |
| Viền ô nhập (`.inp`, select, ô tìm, ô PIN): cần 3:1 với nền trong và ngoài | `--fieldLine` (hover `--muted`) | `--line`, `--line3` (1,3–1,9:1, ô nhập gần như không thấy viền) |

Kiểm: mở màn ở nền tối và (nếu có) nền sáng, chạy audit tương phản của `ak-enhance-ux-ax` hoặc DevTools > Accessibility.
Báo cáo gần nhất: `plans/reports/enhance-ux-ax-261127-1328-toan-du-an.md`.

## 8. Checklist trước khi mở PR

- [ ] `npm run lint` không lỗi.
- [ ] Chữ mới dùng token theo bảng "Tương phản"; không có chữ nhỏ màu `--red`/`--ghost`, không chữ trắng trên `--red`.
- [ ] Trang theo thứ tự: PageHeader → (SignatureBand) → FilterBar/Tabs → Card/panel.
- [ ] Chỉ một nút `primary` trên màn; chỉ một dải số liệu, tối đa 4 ô.
- [ ] Không có màu, font, bo góc viết trực tiếp; không có class/component trùng cái đã có.
- [ ] Có trạng thái rỗng (có hành động đầu tiên), không khớp lọc (nhắc từ khóa + "Xóa bộ lọc"), lỗi tải (có "Thử lại"), và đang tải (component trả `null` khi chưa có dữ liệu như các màn hiện có).
- [ ] Không có chữ dev/enum/tên field, nút giả hay dữ liệu bịa trên giao diện.
- [ ] Control có tên; nút bật/tắt có `aria-pressed`; phần tử bấm được dùng được bằng bàn phím.
- [ ] Khu/route mới có `loading.tsx` và `error.tsx`; đường dẫn sai rơi vào `not-found.tsx`.
- [ ] Đã mở thử ở 1440px, 768px và 375px, cả khi menu trái đang thu gọn (trạng thái thu gọn lưu lại nên vẫn áp ở điện thoại).
- [ ] Không hiện nút mà BE sẽ từ chối (409) ở trạng thái hiện tại: khóa nút và nói lý do (vd. mở khóa nội dung đã có sơ đồ, bốc lại sơ đồ đã có trận).
- [ ] Query theo `eventId`/`id` có `enabled` khi id còn rỗng; tab Network không có request 4xx lúc mở màn.
- [ ] So với màn tương ứng trong `VIMMA-Jujitsu-MMA-Full.html` nếu thiết kế có màn đó.
