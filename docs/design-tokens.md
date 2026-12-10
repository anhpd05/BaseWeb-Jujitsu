# Design tokens — theme Đại hội Thể thao toàn quốc lần thứ X - 2026

Nguồn sự thật duy nhất: [`src/styles/tokens-dai-hoi.css`](../src/styles/tokens-dai-hoi.css). Tài liệu này giải thích **khi nào
dùng token nào**. Đổi giá trị thương hiệu thì chỉ sửa file đó; không sửa màu ở chỗ khác.

Màu lấy từ file JSON bộ nhận diện Đại hội X (nền navy, dải 6 màu); bố cục gốc theo file thiết kế `VIMMA-Jujitsu-MMA-Full.html`
(góc vuông, chữ Barlow Condensed). Giá trị đánh dấu "suy ra" không có trong bộ nhận diện, pha từ màu gốc bằng `color-mix`.

## Cách dùng

| Ở đâu | Viết thế nào |
|---|---|
| CSS (`design.css`) | `color: var(--muted);` |
| `style={{…}}` trong TSX | `style={{ background: "var(--raise)" }}` |
| SVG | **qua `style`**, không qua thuộc tính: `style={{ stroke: "var(--red)" }}`. Thuộc tính `stroke="var(--red)"` không ăn biến CSS. |
| Màu là dữ liệu (đai, ô tatami, trạng thái) | Chuỗi `"var(--token)"` trong model, ví dụ `STAGES` ở `features/competition/categories/model.ts` |
| Tailwind (ít dùng) | `bg-paper`, `text-brand`, `font-display` — ánh xạ ở `src/app/globals.css` |

Cấm: mã hex / `rgb()` / `hsl()` trong TSX, hex trong CSS ngoài `tokens-dai-hoi.css`, tên font viết trực tiếp. `npm run lint:ui` sẽ báo lỗi.

## Bề mặt (từ tối nhất đến sáng nhất)

| Token | Giá trị (nền tối) | Dùng cho |
|---|---|---|
| `--panel` | suy ra: `--ground` 72% + đen | Sidebar, header khối tối (đầu thẻ nội dung, đầu sàn, đồng hồ), chân modal |
| `--ground` | `#172a63` | Nền trang, topbar |
| `--field` | suy ra: `--ground` 88% + đen | Nền ô nhập, ô chọn trong danh sách |
| `--paper` | `#1f3573` | Thẻ, panel, bảng, modal |
| `--raise` / `--hover` | suy ra: `--paper` 92% + trắng | Hàng đang chọn, hover, badge trung tính, nền tiêu đề phụ |
| `--raise2` | suy ra: `--paper` 84% + trắng | Nền avatar, nhấn mạnh hơn `--raise`, thanh trượt |
| `--ink` | `#f5f8ff` | Chữ chính. Cũng là nền "đảo" (chip/nút sáng) — khi đó chữ là `--on-inv` |
| `--on-inv` | `#0b1a45` | Chữ trên nền `--ink`, `--gold`, `--green`, `--amber` |
| `--white` | `#ffffff` | Chữ trên nền `--redSolid`, `--blue`, băng hero navy |

## Chữ

| Token | Giá trị (nền tối) | Dùng cho |
|---|---|---|
| `--ink` | `#f5f8ff` | Tiêu đề, nội dung chính |
| `--ink2` | suy ra: `--ink` 50% + `--muted` | Nội dung phụ, nút ghost |
| `--muted` | `#c4cfee` | Nhãn, meta, mô tả |
| `--faint` | suy ra: `--muted` 85% + `--ground` | Gợi ý trong form, nhãn nhóm sidebar |
| `--ghost` | suy ra: `--muted` 70% + `--ground` | Chỉ trang trí: số thứ tự mờ, vạch, chữ trong ô đã có nhãn khác. Không dùng cho chữ cần đọc |

## Đường kẻ

| Token | Dùng cho |
|---|---|
| `--line` `#a0beff2e` | Viền thẻ/panel/bảng mặc định |
| `--line2` `#a0beff1a` | Vạch rất nhẹ |
| `--line3` `#a0beff4d` | Viền khi hover, viền nét đứt |
| `--fieldLine` (suy ra: `--muted` 68% + `--ground`) | Viền ô nhập (`.inp`, select, `.search`, `.tb-search`, ô PIN): ≥3:1 với `--field`/`--paper`/`--ground` |
| `--ink` | Vạch 2px dưới tiêu đề panel (`.panel-h`, `.card-h`), dưới tiêu đề cột sơ đồ |

Viền vẽ bằng `box-shadow: inset 0 0 0 1px var(--line)` (không đổi kích thước khi hover); vạch trạng thái bên trái: `inset 3px 0 0 var(--red)`.

## Màu ngữ nghĩa

| Ý nghĩa | Đậm (nền/viền) | Chữ trên nền tối | Nền nhạt |
|---|---|---|---|
| Thương hiệu, nguy hiểm, đang đấu, góc đỏ | `--red` = `--brand-red` `#ff2b2b` (hover `--redHover`); nền có chữ trắng: `--redSolid` | `--redTx` (`--redHi` cho viền nút nguy hiểm) | `--redBg` |
| Góc xanh, thông tin | `--blue` = `--brand-blue` `#2f5bd8`; vạch/viền/chấm: `--blueLine` | `--blueTx` | `--blueBg` |
| Thành công, đã duyệt, đã khóa | `--green` = `--brand-green` `#22c03c` | `--greenTx` | `--greenBg` |
| Chờ, cảnh báo, nháp | `--amber` = `--brand-orange` `#ff7a00` | `--amberTx` | `--amberBg` |
| Công khai, link | `--teal` = `--brand-cyan` `#2fd0ff` | `--tealTx` | `--tealBg` |
| Vô địch, huy chương vàng, số nổi bật | `--gold` = `--brand-yellow` `#ffd200` | `--goldHi` | — |
| Trung tính | `--grey` | `--grey` | `--greyBg` |
| Avatar chữ viết tắt không có màu CLB | `--avatar` (chữ trắng; `.av` tự phủ lớp tối 14% lên cả màu CLB do người dùng chọn) | — | — |

Cột "Chữ trên nền tối" là token **cho chữ**: màu gốc thương hiệu không đủ 4,5:1 trên navy nên `--redTx`, `--amberTx`,
`--greenTx`, `--blueTx` là bản sáng riêng (nền sáng: bản đậm). Luật chọn token theo vai trò: `docs/ui-rules.md` mục
"Tương phản".

Màu số liệu trong dải hero (`SignatureBand`) tự suy ra từ nhãn qua `statTone()` (chờ duyệt / rớt / đang đấu → đỏ; đã duyệt / đã khóa → xanh lá; cảnh báo / nháp → vàng cam; vô địch → vàng kim). Truyền tham số thứ ba `[nhãn, giá trị, "green"]` để ép màu khác.

## Token chuyên dụng

| Token | Dùng cho |
|---|---|
| `--redGlow`, `--redDeep` | Quầng đỏ gradient sau ảnh hero |
| `--redPanel`, `--bluePanel`, `--blueNight` | Gradient góc đỏ / góc xanh (bàn điều khiển, bảng giám định) |
| `--silver`, `--bronze` | Huy chương bạc / đồng |
| `--podium2`, `--podium3` | Khối bục hạng 2 / hạng 3 (hạng 1 dùng `--gold`) |
| `--track` | Phần trống của thanh tiến độ, đai, vòng |
| `--tv`, `--black` | Nền màn trình chiếu (`--tv`: navy đậm pha đen) |
| `--sb-red`, `--sb-blue`, `--sb-head`, `--sb-warn`, `--sb-idle` | Trình chiếu 1, 2 (theo màn chiếu MMA): góc Đỏ / Xanh, ô tiêu đề, ô cảnh cáo đã đánh dấu, ô giám định chưa có điểm |

## Chữ (font)

| Token | Font | Dùng cho |
|---|---|---|
| `--f-display` | Barlow Condensed 600–800, có in nghiêng | Tiêu đề, số liệu, nút, tab, badge, nhãn in hoa |
| `--f-body` | Barlow 400–700 | Nội dung, bảng, form |
| `--f-mono` | ui-monospace | Mã, CCCD, ID |

Font nạp bằng `next/font` trong `src/app/layout.tsx` (subset `vietnamese`).

Thang chữ đang dùng:

| Vai trò | Kiểu |
|---|---|
| Tiêu đề trang `.h1` | display 58px, 800, *nghiêng*, in hoa, line-height .9 |
| Số hero | display 56px, 800, *nghiêng* |
| Số KPI | display 44px, 800, *nghiêng* |
| Tiêu đề panel `.h2` | display 21px, 800, in hoa |
| Dòng nhỏ trên tiêu đề `.eyebrow` | display 13px, 700, in hoa, giãn chữ .18em, màu `--red` |
| Nhãn `.lbl`, tiêu đề cột | display 12px, 700, in hoa, giãn .14em, màu `--muted` |
| Nút, tab | display 14–15px, 700, in hoa, giãn .06em |
| Nội dung | body 14px; meta 12px `--muted` |

## Hình khối

- **Góc vuông.** `border-radius` chỉ được là `0` hoặc `50%` (chấm tròn, nút gạt).
- Không bóng đổ trang trí. Bóng chỉ dùng cho modal / menu nổi: `0 30px 80px rgba(0,0,0,.6)`.
- Khoảng cách: lề trang 28px (16px dưới 900px), khoảng giữa các khối 18–22px, padding panel 16–18px.
- Ảnh võ sĩ: `/assets/nen-hero-vo-si-toi.png`, chỉ làm nền thẻ Võ sĩ PRO (`.pf-img` trong `admin-pro.css`), xám hóa và hòa màu (`mix-blend-mode: luminosity`). Đầu màn và dải số liệu dùng nền navy của theme Đại hội.

## Theme Đại hội X - 2026

Nguồn: [`src/styles/tokens-dai-hoi.css`](../src/styles/tokens-dai-hoi.css), giá trị gốc lấy từ file JSON bộ nhận diện Đại hội
Thể thao toàn quốc lần thứ X - 2026 (chuẩn theo màn Lịch thi đấu). Ảnh: mục "Ảnh bộ nhận diện" bên dưới.

**Token ở `:root`, áp cho cả web** (mọi khu, trang công khai, màn toàn màn hình, 404, trang lỗi, toast). Class
`.theme-dai-hoi` không mang token: nó chỉ gắn các chỉnh riêng của khung trong [`src/styles/dai-hoi.css`](../src/styles/dai-hoi.css)
(hero tràn lề, dải số liệu, sidebar). `AppLayout` gắn vào `.app` mọi khu, `PublicPage` vào `.pub`, màn toàn màn hình
(`headjudge/(full)`, `judge/(full)`) bọc bằng `layout.tsx` với `.theme-dai-hoi.dh-scope` (`display:contents`), trang trạng thái
đứng riêng (`StateFrame standalone` trong `PageStates.tsx`: 404, lỗi gốc, chờ tải, AuthProvider) tự gắn.
- Đầu màn chung: `PageHeader` đứng đầu trang thành băng hero navy tràn lề (`--hero`, `--hero-lines`, dải màu dưới
  đáy); `SignatureBand` thành dải ô số có vạch màu theo tone, dính ngay dưới hero. Màn có hero riêng: `/login` →
  `login.css`, Dashboard → `dashboard.css`, Giải đấu → `events.css` (dùng lại `.dash-*`).
- Hero kiểu key visual: `DaiHoiRibbons` (`@/components/patterns`) vẽ bó dải màu; class của màn quyết định vị trí, cỡ.
- Nền hero luôn navy tối ở cả hai theme: chữ trên hero dùng `--white`/`--brand-yellow`, không dùng `--ink`.

| Class | Nền | Dùng cho |
|---|---|---|
| (mặc định, `:root`) | navy `#172a63`, thẻ `#1f3573`, chữ `#f5f8ff` | Mọi màn |
| `.theme-dai-hoi-light` | `#eef3fc`, thẻ `#ffffff`, chữ `#0b1a45` | Gán lại token cho cây con; chưa màn nào dùng |

Bảng màu gốc (định nghĩa ở `:root`, dùng được ở mọi màn):

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--brand-red` `--brand-orange` `--brand-yellow` `--brand-green` `--brand-cyan` `--brand-blue` | `#ff2b2b` `#ff7a00` `#ffd200` `#22c03c` `#2fd0ff` `#2f5bd8` | 6 dải màu của logo; thứ tự đỏ → xanh khi vẽ dải |
| `--brand-navy-1` … `--brand-navy-3` | `#0b40dc` `#0830a8` `#06217a` | Nền hero, gradient key visual; `--brand-navy-1` cho mục đang chọn, nút chính kiểu login |
| `--ribbon` | gradient 6 màu `--brand-*` | Vạch dải màu đầu thẻ, đầu sidebar |
| `--mat-1` … `--mat-6` | đỏ, xanh, `#18a832`, cam, `#00a6d6`, `#e0a800` | Màu nhận diện sàn 1–6 |
| `--state-live` `--state-done` `--state-upcoming` | `#ff3b1f`, xanh lá, cyan | Trận đang đấu / đã xong / sắp tới |
| `--state-focus` (trong theme: `--focus`) | `#5fe0ff` | Vòng focus bàn phím trên nền tối |
| `--notice-bg` `--notice-text` | vàng nhạt (nền tối) / kem, nâu (nền sáng) | Khối ghi chú, lưu ý |

Màu ngữ nghĩa: `--red` = đỏ Đại hội (nút chính, đang đấu), `--blue` = `--brand-blue`, `--green` = `--brand-green`,
`--amber` = `--brand-orange`, `--teal` = `--brand-cyan`, `--gold` = vàng (tối) / `#8a6100` (sáng, để chữ vàng trên nền
trắng đạt 5,5:1). `--white`, `--black`, `--silver`, `--bronze` và font không có trong bộ nhận diện.

**Token suy ra.** JSON chỉ có 9 màu mỗi chế độ; các vai trò còn thiếu (`--panel`, `--field`, `--raise`, `--raise2`,
`--ink2`, `--faint`, `--ghost`, `--line2`, `--line3`, `--track`, các biến thể `--red*`/`*Bg`) được pha bằng `color-mix`
từ màu gốc và đánh dấu `(suy ra)` trong file. Không có trong bộ nhận diện: chỉnh ở file token nếu màn thật lệch mắt.

Lưu ý tương phản: chữ trắng trên `--brand-red` khoảng 3,6:1, chỉ đạt cho chữ đậm cỡ lớn. Theme gán `--redSolid` =
`color-mix(in srgb,var(--red) 78%,black)` (5,7:1) cho nền đỏ có chữ (nút chính, badge, đếm, thẻ việc gấp, đồng hồ trận)
và `--redTx` `#ffa3a8` / `--amberTx` / `--greenTx` sáng hơn cho chữ màu trên navy (nền sáng: bản đậm). Link trong
theme dùng cyan (`--teal`), nền sáng dùng `--brand-navy-1`. `--brand-blue` trên navy chỉ 2:1 nên vạch/viền/chấm góc xanh
dùng `--blueLine` `#6f9bff` (suy ra, 4,3:1 trên `--paper`); nền góc xanh có chữ trắng vẫn là `--blue`. Vòng focus và
viền ô nhập khi focus dùng `--focus` = cyan `--state-focus` (7,5:1).

### Ảnh bộ nhận diện (chưa dùng hết: nhớ dùng khi làm màn)

Ảnh ở `public/assets/dai-hoi-x-2026/`, cắt từ PDF "Thiết kế bộ nhận diện các hạng mục ĐHTTTQ lần X 2026". Lấy qua
[`src/lib/dai-hoi-assets.ts`](../src/lib/dai-hoi-assets.ts) (`<img {...DAI_HOI_IMG.logo} />`, `medalImage(1)`), không gõ
đường dẫn tay. Từ bộ icon 55 môn chỉ lấy Jujitsu.

| Ảnh | File | Nguồn PDF | Đã dùng ở | Nên dùng ở |
|---|---|---|---|---|
| `DAI_HOI_IMG.logo` | `logo.png` 520×286 | tr. 2 | `/login`, `/judge/login` (chip trắng, ẩn trên điện thoại), băng hero `/lich-thi-dau` (md+, chip trắng) | Header màn công khai (cần chip trắng trên nền tối) |
| `DAI_HOI_IMG.emblem` | `emblem.png` 180×204 | tr. 2 | Sidebar khu `btc` (chip trắng), băng hero `/lich-thi-dau` trên điện thoại | Favicon / chân trang, chỗ hẹp không đủ logo đầy đủ |
| `DAI_HOI_IMG.jujitsu` | `icon-jujitsu.png` 293×293 | tr. 26 | `/login`, hero Dashboard BTC, thanh tiêu đề `/judge/login`, đầu bảng chấm `/judge/judgeBoard` | Header `/lich-thi-dau`, `/bang-dau`, `/ket-qua`; ảnh `og:image` |
| `medalImage(1 \| 2 \| 3, "front")` | `huy-chuong/{vang,bac,dong}-truoc.png` 459×409 | tr. 29–31 | Vàng: ô KPI "Nội dung có vô địch" Dashboard BTC; bục, cột Vàng/Bạc/Đồng và hạng 1–3 Tổng sắp ở Kết quả BTC (`MedalIcon`) | Ô `.mrow` hạng 1–3 ở `/ket-qua` (`PublicResultsView`) |
| `medalImage(rank, "back")` | `huy-chuong/{vang,bac,dong}-sau.png` 409×434 | tr. 29–31 | Trạng thái rỗng "Chưa có kết quả" ở Kết quả BTC | Trạng thái rỗng "Chưa có huy chương" ở `/ket-qua` |

Huy chương có nền trong suốt, mặt trước có dải màu chìa ra ngoài đĩa (không bo tròn bằng CSS). Kích thước gốc khoảng
410px: hiện nhỏ hơn thì đặt `width`/`height`, đừng phóng to quá 1x. Làm xong màn nào thì cập nhật cột "Đã dùng ở".

## Lịch thi đấu công khai (`--sv-*`)

Màn `/lich-thi-dau` (`src/features/competition/public-site/schedule-viewer/`) theo bố cục màn Viewer của MMA: băng hero navy
có dải lụa, thẻ sàn 7 cột, nền xanh / nền trắng do người xem chọn. Token khai trong khối `.sv-root` cuối
`tokens-dai-hoi.css`; khi nền trắng, gốc Viewer gắn thêm `.theme-dai-hoi-light` nên các token trỏ về vai trò (`--ground`,
`--ink`…) tự đổi theo. Góc vuông, font `--f-display` / `--f-body` / `--f-mono` như phần còn lại của web; riêng màn này giữ
bóng đổ và gradient của MMA. Reset thay preflight và animation ở `src/styles/lich-thi-dau.css`.

| Token Viewer | Trỏ về / giá trị | Dùng cho |
|---|---|---|
| `--sv-live`, `--sv-live-2`, `--sv-focus` | `--state-live`, `--brand-orange`, `--state-focus` | Trận đang diễn ra, vạch live, vòng focus |
| `--sv-green`, `--sv-cyan`, `--sv-yellow` | `--brand-green`, `--brand-cyan`, `--brand-yellow` | KPI, giờ bắt đầu sàn, chữ "VS" |
| `--sv-hero-1/2/3` | `--brand-navy-1/2/3` | Nền băng hero, tab ngày đang chọn |
| `--sv-spectrum` | gradient 6 màu `--brand-*` chuyển mềm | Vạch đầu hero, dưới tab ngày, chân trang |
| `--sv-page`, `--sv-surface`, `--sv-surface-hover` | `--ground`, `--paper`, `--hover` | Nền trang, thẻ sàn, hover dòng trận |
| `--sv-surface-2` | mới: `#263d7f` / sáng `#f4f7fd` | Hàng tiêu đề bảng trận |
| `--sv-line`, `--sv-line-strong` | `--line`, `--line3` | Kẻ dòng; viền ô lọc, tab ngày |
| `--sv-text`, `--sv-muted`, `--sv-faint` | `--ink`, `--muted`, `--faint` | Chữ |
| `--sv-red-corner`, `--sv-blue-corner`, `--sv-on-corner` | `--redTx`, `--blueTx`, `--on-inv` | Tên VĐV góc đỏ / xanh, chữ trên nhãn "Thắng" |
| `--sv-notice-bg`, `--sv-notice-text`, `--sv-notice-line` | `--notice-bg`, `--notice-text`, mới (vàng 32% / `#f1d36a`) | Ô "Thời gian chỉ mang tính dự kiến" |
| `--sv-up-text`, `--sv-up-bg`, `--sv-up-line` | `--tealTx`, `--tealBg`, mới (cyan 38% / `#a6dcf6`) | Nhãn "Sắp tới", thẻ lứa tuổi |
| `--sv-chip`, `--sv-chip-line` | mới (trắng 7% / 14%; sáng `#f0f4fc` / `#d6e0f3`) | Nhãn "Đã xong", thẻ vòng, hạng cân, ô tiến độ trống |
| `--sv-live-row`, `--sv-shadow` | mới, pha từ `--state-live` / `--ink` | Nền dòng trận live, bóng thẻ sàn |
| `--sv-live-pill-*`, `--sv-done-pill-line`, `--sv-live-glow` | pha từ `--state-live`, `--brand-green` | Nhãn "Đang thi đấu" / "Hoàn thành" của sàn, nhịp sáng nhãn live |
| `--sv-live-solid` | suy ra: `--state-live` 80% + đen | Nền có chữ trắng của trạng thái live (nhãn "Đang diễn ra", nút "Tự cuộn" khi bật): 5:1, đỏ live gốc chỉ 3,6:1 |
| `--sv-hero-glow*`, `--sv-hero-grid`, `--sv-title-*` | mới (giá trị MMA) | Quầng sáng, lưới, chữ "thi đấu" của băng hero |
| `--sv-hero-red`, `--sv-hero-blue`, `--sv-hero-blue-bar` | mới (giá trị MMA) | Nhãn góc, vạch góc trong khung trận nổi bật (luôn trên navy) |
| `--sv-glass*`, `--sv-logo-shadow`, `--sv-clock-ring` | mới (navy `#030e3c` pha trong suốt) | Nút, ô đồng hồ, ô KPI trên băng hero |
| `--sv-next-*`, `--sv-spot-bg`, `--sv-spot-shadow` | mới (giá trị MMA) | Nhãn "Trận kế tiếp", nền khung trận nổi bật |
| `--sv-rb-*` | mới (giá trị MMA) | Màu dải lụa SVG; vệt sáng three.js đọc giá trị lúc chạy |
| `--sv-mat`, `--sv-mat-ink` | `--mat-1..6` theo thứ tự sàn (gán inline); `#0b1a45` | Ô "SÀN", vạch đầu thẻ, ô tiến độ đã xong; chữ trên ô "SÀN" màu sáng (sàn xanh dương `--mat-2` giữ chữ trắng), khai ở `schedule-brand.ts` |

Tailwind `white` (`text-white`, `border-white/25`) ánh xạ về `--white` trong `@theme inline` của `globals.css`.

Breakpoint của Viewer:

- **Dưới `sm` (640px):** tab ngày chia đều bề ngang (vừa 3 ngày ở 320px), 4 ô KPI một hàng, ô ghi chú chữ 14px.
- **Dưới `lg` (1024px):** trận là khối dọc; từ `sm` xếp 2 cột trong thẻ sàn. Bảng 7 cột cần khoảng 784px nên chỉ hiện
  từ `lg`.
- **Từ `md`:** thanh ngày và bộ lọc dính đầu trang. Nhãn "Nội dung" / "Hạng cân" chỉ hiện từ `xl` để thanh lọc gọn một
  hàng ở tablet.

Tab ngày xếp mới nhất trước (Ngày 3, 2, 1) và mở mặc định ngày mới nhất. Kiểm mỗi lần sửa: ảnh 375 / 768 / 1440px, cả
nền xanh và nền trắng.

## Thêm token mới

1. Thêm vào `src/styles/tokens-dai-hoi.css` với chú thích một dòng nói dùng cho gì.
2. Ghi vào bảng phù hợp trong tài liệu này.
3. Nếu cần dùng qua Tailwind, ánh xạ trong `@theme inline` ở `src/app/globals.css`.

Chỉ thêm token khi không có token hiện tại nào đúng **ý nghĩa** — không thêm chỉ vì lệch vài độ sáng.
