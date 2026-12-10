# Đo hiệu năng (Lighthouse)

Đo ngày 09/12/2026 trên bản `next build` + `next start` (cổng 3100), Lighthouse 13.7, giả lập điện thoại (CPU chậm 4 lần, mạng 4G chậm) trừ dòng "Máy tính". Không đo được trực tiếp `anhpddev.com`: Lighthouse chạy headless bị chặn 403 (đo bằng Chrome thật thì được, xem cuối trang).

| Trang | Performance | A11y | Best pr. | SEO | LCP | TBT | Dung lượng |
|---|---|---|---|---|---|---|---|
| `/` | 75 | 100 | 100 | 100 | 1,1 s | 1,23 s | 811 KB |
| `/` (máy tính) | 97 | 100 | 100 | 100 | 0,4 s | 130 ms | 811 KB |
| `/giai/9` | 85 | 100 | 100 | 100 | 1,3 s | 580 ms | 738 KB |
| `/lich-thi-dau` | 65 | 95 | 96 | 100 | 1,6 s | 8,07 s | 1050 KB |
| `/bang-dau` | 72 | 98 | 96 | 100 | 1,2 s | 1,82 s | 820 KB |
| `/ket-qua` | 92 | 98 | 96 | 100 | 1,1 s | 330 ms | 821 KB |
| `/login` | 74 | 100 | 96 | 66 | 1,1 s | 1,47 s | 917 KB |

CLS = 0 ở mọi trang. `/login` SEO 66 là do cố ý `noindex` (trang đăng nhập).

## Sau khi sửa (cùng ngày, cùng cách đo)

Đã làm: bỏ subset `latin-ext` của hai font (30 → 23–25 file font), nén `icon.png` 160 KB → 21 KB, chỉ mount hiệu ứng three.js của `/lich-thi-dau` khi trình duyệt rảnh (`requestIdleCallback`).

| Trang | Performance trước → sau | TBT trước → sau | Dung lượng trước → sau |
|---|---|---|---|
| `/` | 75 → 96 | 1,23 s → 230 ms | 811 → 602 KB |
| `/` (máy tính) | 97 → 100 | 130 → 10 ms | 811 → 602 KB |
| `/giai/9` | 85 → 99 | 580 → 140 ms | 738 → 530 KB |
| `/lich-thi-dau` | 65 → 72 (2 lần chạy lại) | 8,07 → ~1,6 s | 1050 → 862 KB |
| `/bang-dau` | 72 → 89 | 1,82 s → 440 ms | 820 → 633 KB |
| `/ket-qua` | 92 → 94 | 330 → 280 ms | 821 → 622 KB |
| `/login` | 74 → 87 | 1,47 s → 490 ms | 917 → 710 KB |

Lần chạy đầu của `/lich-thi-dau` ra 40 (LCP 7,2 s) nhưng hai lần chạy lại đều 72, nên coi là nhiễu. Lighthouse dao động vài điểm giữa các lần chạy.

## Còn tồn tại (xếp theo mức ảnh hưởng; mục 1–3 đã xử lý một phần, xem bảng trên)

1. **`/lich-thi-dau`: TBT 8 s, TTI 12 s.** Bộ xem lịch mới (three.js + danh sách dài, HTML 239 KB) hydrate nặng: ~4,5 s chạy script trên chunk runtime, thêm ~1 s chunk lớn nhất (131 KB). Cần tách phần hiệu ứng WebGL ra sau lần tương tác đầu / `requestIdleCallback`, và ảo hóa hoặc chia nhỏ danh sách trận.
2. **Font: 30 file woff2, ~300 KB trên mọi trang** (gần 40% dung lượng). `layout.tsx` nạp Barlow 4 độ đậm + Barlow Condensed 3 độ đậm × 3 subset (latin, latin-ext, vietnamese). Bỏ `latin-ext` hoặc đặt `preload: false` cho nó, và giảm bớt độ đậm.
3. **`icon.png` nặng 160 KB** (favicon, tải ở mọi trang); `/login` còn báo ảnh tối ưu được 146 KB. Nén lại về vài KB.
4. **Chặn render:** 2 file CSS gây trễ ước tính 410 ms trên `/`, `/bang-dau`, `/login`.
5. **A11y:** `/lich-thi-dau` và `/bang-dau` thiếu thẻ `<main>`; `/lich-thi-dau` có chỗ tương phản màu chưa đạt.
6. JS thừa 74–150 KB (`unused-javascript`), JS cũ 14 KB, bfcache bị chặn.

Lỗi CORS trong console là do đo từ `localhost` gọi thẳng API `api.anhpddev.com`, không xảy ra ở `anhpddev.com`.

## Đo lại `/lich-thi-dau` ngày 10/12/2026 (trước / sau)

Cùng cách đo: `next build` + `next start -p 3217` với `NEXT_PUBLIC_API_URL=https://api.anhpddev.com`, Lighthouse 13.7
giả lập điện thoại, mỗi phiên bản chạy 3–5 lần, lấy lần trung vị. Ảnh báo cáo:
`slide-assets/lighthouse/lich-thi-dau-truoc.png` / `lich-thi-dau-sau.png`.

| Chỉ số | Trước (3 lần) | Sau (5 lần) | Trung vị trước → sau |
|---|---|---|---|
| Performance | 46 · 46 · 47 | 70 · 70 · 79 · 71 · 80 | 46 → 71 |
| LCP | 6,6 · 7,4 · 6,7 s | 1,2 s cả 5 lần | 6,6 s → 1,2 s |
| TBT | 2,34 · 2,43 · 1,85 s | 2,19 · 2,27 · 0,83 · 1,89 · 0,77 s | 2,34 → 1,89 s |
| Speed Index | 4,1 · 3,7 · 4,4 s | 3,8 · 4,1 · 3,9 · 3,7 · 3,3 s | 4,1 → 3,7 s |
| CLS | 0 | 0 | 0 |

Đã sửa (đúng nguyên nhân đọc được từ báo cáo và trace):

1. **LCP:** phần tử LCP là tiêu đề "LỊCH THI ĐẤU", trước đây hiện dần từ `opacity: 0` (`sv-rise`). Phần tử còn opacity 0
   chưa được tính LCP nên trình duyệt phải chờ khung hình animation đầu tiên, khung này bị hydrate chặn. Tiêu đề giờ chỉ
   trượt lên (`sv-rise-title`, `src/styles/lich-thi-dau.css`), LCP bằng FCP.
2. **Vẽ lại thừa:** đồng hồ giây nằm ở state của `ScheduleViewerClient`, nên mỗi giây cả màn (mọi thẻ sàn, hàng trăm
   dòng trận) vẽ lại. Tách thành `HeroClock` trong `ViewerHero.tsx`, và bọc `ViewerMatCard` bằng `memo` để thẻ sàn có dữ
   liệu không đổi bỏ qua lần vẽ lại khi đổi nền, bật/tắt tự cuộn hay poll 5 giây.
3. **`backdrop-blur` chỉ từ `md`:** trên điện thoại nền kính đã đậm (`--sv-glass`), thanh lọc không dính nên không có gì để
   làm mờ.

TBT còn dao động 0,8–2,3 s: trace cho thấy một task ~600 ms (chưa nhân hệ số chậm) ở lần vẽ đầu, luồng chính đứng chờ
GPU process. Chrome headless của Lighthouse vẽ bằng GPU phần mềm nên phần này nặng và thất thường; tắt hết animation
(`--force-prefers-reduced-motion`) vẫn còn, nên không do animation. Điện thoại thật có GPU nên phần này dự kiến nhẹ hơn
(suy luận, chưa đo trên máy thật).

## Đo bằng Chrome thật trên `anhpddev.com` (tab nền, mạng thật)

`/`: TTFB 757 ms, load 4,2 s, 49 request (32 file font, ~190 KB script). Cùng kết luận: font là phần nặng nhất.

## Đã làm trước đó

- Trang `/` và `/giai/[eventId]` render phía server với `revalidate = 60`; `next/dynamic` cho modal Video, Nhiệm vụ và hiệu ứng WebGL; `useMemo`/`memo` ở các danh sách nặng.
- Giao diện điện thoại (375px): `/`, `/giai/9`, `/lich-thi-dau`, `/bang-dau`, `/ket-qua`, `/login` không tràn ngang.
- Số đo cũ của `/` (cùng ngày, trước khi gộp bộ xem lịch mới): Performance 72, TBT 1,77 s.
