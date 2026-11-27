# Design tokens — VIMMA · Jujitsu MMA

Nguồn sự thật duy nhất: [`src/styles/tokens.css`](../src/styles/tokens.css). Tài liệu này giải thích **khi nào dùng token nào**.
Đổi giá trị thương hiệu thì chỉ sửa `tokens.css`; không sửa màu ở chỗ khác.

Giao diện gốc: file thiết kế `VIMMA-Jujitsu-MMA-Full.html` — nền đen kiểu sàn đấu, góc vuông, chữ Barlow Condensed in nghiêng, đỏ hinomaru làm điểm nhấn.

## Cách dùng

| Ở đâu | Viết thế nào |
|---|---|
| CSS (`design.css`) | `color: var(--muted);` |
| `style={{…}}` trong TSX | `style={{ background: "var(--raise)" }}` |
| SVG | **qua `style`**, không qua thuộc tính: `style={{ stroke: "var(--red)" }}`. Thuộc tính `stroke="var(--red)"` không ăn biến CSS. |
| Màu là dữ liệu (đai, ô tatami, trạng thái) | Chuỗi `"var(--token)"` trong model, ví dụ `STAGES` ở `features/competition/categories/model.ts` |
| Tailwind (ít dùng) | `bg-paper`, `text-brand`, `font-display` — ánh xạ ở `src/app/globals.css` |

Cấm: mã hex / `rgb()` / `hsl()` trong TSX, hex trong CSS ngoài `tokens.css`, tên font viết trực tiếp. `npm run lint:ui` sẽ báo lỗi.

## Bề mặt (từ tối nhất đến sáng nhất)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--panel` | `#070708` | Sidebar, header khối tối (đầu thẻ nội dung, đầu sàn, đồng hồ), chân modal |
| `--ground` | `#0B0B0C` | Nền trang, topbar |
| `--field` | `#0F0F11` | Nền ô nhập, ô chọn trong danh sách |
| `--paper` | `#141416` | Thẻ, panel, bảng, modal |
| `--raise` / `--hover` | `#1C1C1F` | Hàng đang chọn, hover, badge trung tính, nền tiêu đề phụ |
| `--raise2` | `#2A2A2F` | Nền avatar, nhấn mạnh hơn `--raise`, thanh trượt |
| `--ink` | `#F4F4F5` | Chữ chính. Cũng là nền "đảo" (chip/nút sáng) — khi đó chữ là `--on-inv` |
| `--on-inv` | `#0B0B0C` | Chữ trên nền `--ink`, `--gold`, `--green`, `--amber` |
| `--white` | `#FFFFFF` | Chữ trên nền `--red`, `--blue` |

## Chữ

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--ink` | `#F4F4F5` | Tiêu đề, nội dung chính |
| `--ink2` | `#C9C9CF` | Nội dung phụ, nút ghost |
| `--muted` | `#8A8A92` | Nhãn, meta, mô tả |
| `--faint` | `#6E6E76` | Gợi ý trong form |
| `--ghost` | `#55555C` | Nhãn nhóm sidebar, placeholder, số thứ tự mờ |

## Đường kẻ

| Token | Dùng cho |
|---|---|
| `--line` `#26262A` | Viền thẻ/panel/bảng mặc định |
| `--line2` `#1F1F23` | Vạch rất nhẹ |
| `--line3` `#3A3A40` | Viền khi hover, viền nét đứt |
| `--ink` | Vạch 2px dưới tiêu đề panel (`.panel-h`, `.card-h`), dưới tiêu đề cột sơ đồ |

Viền vẽ bằng `box-shadow: inset 0 0 0 1px var(--line)` (không đổi kích thước khi hover); vạch trạng thái bên trái: `inset 3px 0 0 var(--red)`.

## Màu ngữ nghĩa

| Ý nghĩa | Đậm (nền/viền) | Chữ trên nền tối | Nền nhạt |
|---|---|---|---|
| Thương hiệu, nguy hiểm, đang đấu, góc đỏ | `--red` `#D4111B` (hover `--redHover`) | `--redHi`, `--redTx` | `--redBg` |
| Góc xanh, thông tin | `--blue` `#2F6BFF` | `--blueTx` | `--blueBg` |
| Thành công, đã duyệt, đã khóa | `--green` `#2FBF71` | `--green` | `--greenBg` |
| Chờ, cảnh báo, nháp | `--amber` `#E0A030` | `--amber` | `--amberBg` |
| Công khai | `--teal` | `--teal` | `--tealBg` |
| Vô địch, huy chương vàng, số nổi bật | `--gold` `#C9A14A` | `--goldHi` | — |
| Trung tính | `--grey` | `--grey` | `--greyBg` |

Màu số liệu trong dải hero (`SignatureBand`) tự suy ra từ nhãn qua `statTone()` (chờ duyệt / rớt / đang đấu → đỏ; đã duyệt / đã khóa → xanh lá; cảnh báo / nháp → vàng cam; vô địch → vàng kim). Truyền tham số thứ ba `[nhãn, giá trị, "green"]` để ép màu khác.

## Token chuyên dụng

| Token | Dùng cho |
|---|---|
| `--redGlow`, `--redDeep` | Quầng đỏ gradient sau ảnh hero |
| `--redPanel`, `--bluePanel`, `--blueNight` | Gradient góc đỏ / góc xanh (bàn điều khiển, bảng giám định) |
| `--silver`, `--bronze` | Huy chương bạc / đồng |
| `--podium2`, `--podium3` | Khối bục hạng 2 / hạng 3 (hạng 1 dùng `--gold`) |
| `--track` | Phần trống của thanh tiến độ, đai, vòng |
| `--tv`, `--black` | Nền màn trình chiếu TV |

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
- Ảnh hero: `/assets/nen-hero-vo-si-toi.png`, xám hóa và hòa màu (`mix-blend-mode: luminosity`) khi làm nền.

## Theme Đại hội X - 2026

Nguồn: [`src/styles/tokens-dai-hoi.css`](../src/styles/tokens-dai-hoi.css), giá trị gốc lấy từ file JSON bộ nhận diện Đại hội
Thể thao toàn quốc lần thứ X - 2026 (chuẩn theo màn Lịch thi đấu). Asset: `public/assets/dai-hoi-x-2026/` (`logo.png`,
`emblem.png`, `icon-jujitsu.png` — icon môn Jujitsu cắt từ PDF bộ nhận diện trang 26, 293px).

**Bật theo từng màn.** Gắn class vào thẻ gốc của màn; mọi token VIMMA ở trên (`--ground`, `--paper`, `--ink`, `--red`…)
được gán lại cho cây con, nên `.btn`, `.inp`, `.panel`… tự đổi màu. Màn chưa gắn class vẫn là VIMMA.

| Class | Nền | Dùng cho |
|---|---|---|
| `.theme-dai-hoi` | navy `#172a63`, thẻ `#1f3573`, chữ `#f5f8ff` | Màn vận hành, màn công khai tối |
| `.theme-dai-hoi-light` | `#eef3fc`, thẻ `#ffffff`, chữ `#0b1a45` | Form, trang đọc nhiều chữ |

Bảng màu gốc (định nghĩa ở `:root`, dùng được ở mọi màn):

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--brand-red` `--brand-orange` `--brand-yellow` `--brand-green` `--brand-cyan` `--brand-blue` | `#ff2b2b` `#ff7a00` `#ffd200` `#22c03c` `#2fd0ff` `#2f5bd8` | 6 dải màu của logo; thứ tự đỏ → xanh khi vẽ dải |
| `--brand-navy-1` … `--brand-navy-3` | `#0b40dc` `#0830a8` `#06217a` | Nền hero, gradient key visual |
| `--mat-1` … `--mat-6` | đỏ, xanh, `#18a832`, cam, `#00a6d6`, `#e0a800` | Màu nhận diện sàn 1–6 |
| `--state-live` `--state-done` `--state-upcoming` | `#ff3b1f`, xanh lá, cyan | Trận đang đấu / đã xong / sắp tới |
| `--state-focus` (trong theme: `--focus`) | `#5fe0ff` | Vòng focus bàn phím trên nền tối |
| `--notice-bg` `--notice-text` (chỉ trong theme) | vàng nhạt | Khối ghi chú, lưu ý |

Trong theme, màu ngữ nghĩa: `--red` = đỏ Đại hội (nút chính, đang đấu), `--blue` = `--brand-blue`, `--green` =
`--brand-green`, `--amber` = `--brand-orange`, `--teal` = `--brand-cyan`, `--gold` = vàng (tối) / `--mat-6` (sáng).
`--silver`, `--bronze`, `--tv`, `--black` giữ giá trị VIMMA.

**Token suy ra.** JSON chỉ có 9 màu mỗi chế độ; các vai trò còn thiếu (`--panel`, `--field`, `--raise`, `--raise2`,
`--ink2`, `--faint`, `--ghost`, `--line2`, `--line3`, `--track`, các biến thể `--red*`/`*Bg`) được pha bằng `color-mix`
từ màu gốc và đánh dấu `(suy ra)` trong file. Không có trong bộ nhận diện: chỉnh ở file token nếu màn thật lệch mắt.

Lưu ý tương phản: chữ trắng trên `--brand-red` khoảng 3,6:1, chỉ đạt cho chữ đậm cỡ lớn (nút display in hoa); chữ
thường nhỏ trên nền đỏ thì dùng chữ đậm hoặc đổi nền.

## Thêm token mới

1. Thêm vào `src/styles/tokens.css` với chú thích một dòng nói dùng cho gì.
2. Ghi vào bảng phù hợp trong tài liệu này.
3. Nếu cần dùng qua Tailwind, ánh xạ trong `@theme inline` ở `src/app/globals.css`.

Chỉ thêm token khi không có token hiện tại nào đúng **ý nghĩa** — không thêm chỉ vì lệch vài độ sáng.
