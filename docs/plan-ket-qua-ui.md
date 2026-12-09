# Plan: UI màn Kết quả (BTC `/btc/standings`) theo 3 ảnh mẫu

Ngày: 2026-12-09. Chỉ là plan, chưa sửa code.

Đã đọc: `src/features/competition/results/components/ResultsView.tsx`, `src/styles/results.css`,
`src/api/competition/results.ts`, `src/api/competition/public.ts`, `src/mocks/competition/results.ts`,
`src/lib/http/custom.axios.ts`, BE `apps/competition` (controller).

## 1. Ba ảnh mẫu là gì

Ba ảnh là ba tab của đúng màn `/btc/standings` ("Bảng xếp hạng & Kết quả"): **Podium**, **Chi tiết**, **Bảng HCV**.
Màn hiện tại đã có ba tab cùng tên (`Bục trao giải`, `Chi tiết`, `Bảng tổng sắp`) nhưng bố cục và dữ liệu hiển thị khác ảnh:

| Tab | Hiện tại | Ảnh mẫu |
|---|---|---|
| Podium | Lưới thẻ, mỗi nội dung một bục 3 cột (bạc–vàng–đồng) có khối số 1/2/3 | Nhóm theo "Hiện đại · Nam — 3 hạng cân". Mỗi nội dung là **một hàng 4 ô**: Vô địch (nền vàng nhạt), Hạng nhì, Đồng hạng 3, Đồng hạng 3. Mỗi ô có avatar chữ cái đầu + tên + đơn vị. Góc phải: nhãn "ĐÃ KẾT THÚC" và nhãn đỏ "-1 HC (W.O)" nếu có WO |
| Chi tiết | Bảng theo nội dung: cột Nội dung / Vàng / Bạc / Đồng | Bảng **theo từng VĐV có huy chương**: Hạng cân (chỉ hiện ở dòng đầu mỗi hạng), Thành tích (chấm HCV/HCB/HCĐ), Họ và tên, Năm sinh, Đơn vị (avatar). Có chip lọc nhóm (Tất cả, Hiện đại Nam, Truyền thống Nam, Hiện đại Nữ, Truyền thống Nữ) và **khung "Tổng sắp đơn vị" bên phải** tính riêng cho nhóm đang xem |
| Bảng HCV | Bảng Hạng / Đơn vị / Vàng / Bạc / Đồng / Tổng | "Bảng huy chương tổng — 12 đơn vị": thêm cột **Tỉ lệ** (thanh + %, = tổng HC của đơn vị / tổng HC toàn giải) và dòng **Tổng cộng**; hạng 1–3 là ô số tròn màu vàng/bạc/đồng; avatar chữ cái đầu cạnh tên đơn vị |

Phần chung: cảnh báo "1 hạng cân có VĐV bị tước HC do W.O" dạng một dải bấm được (mũi tên bên phải).
Hiện đã có `Alert` + `MedalAdjustDialog`, chỉ đổi cách trình bày.

## 2. Dữ liệu: đủ hay thiếu

`getResults(eventId)` (type `Results`) đã đủ cho cả ba tab, **không cần thêm trường mới**:

| Ảnh cần | Lấy từ | Ghi chú |
|---|---|---|
| Nhóm "Hiện đại · Nam" + số hạng cân | `podiums[].disciplineName` + `gender` → nhóm theo cặp này | Thứ tự nhóm: theo thứ tự xuất hiện hoặc Hiện đại trước Truyền thống; **cần chốt** |
| Tên nội dung "Hiện đại Nam 56kg - 018" | `podiums[].name` | |
| "ĐÃ KẾT THÚC" | Mọi `podiums[]` đều là nội dung đã đấu xong | Nhãn cố định, không cần trường status |
| "-1 HC (W.O)" | `walkovers[].categoryId` khớp `podiums[].categoryId`, số lấy từ `count` | |
| Vô địch / Nhì / Đồng ×2 | `gold`, `silver`, `bronze[0..1]` | `bronze[]` tối đa 2 phần tử |
| Năm sinh | `Medalist.year` | Có sẵn (mock lấy từ `dob`) |
| Đơn vị | `Medalist.unit` | |
| "Tổng sắp đơn vị" của một nhóm | Tính ở client từ `podiums` đã lọc theo nhóm | Hàm thuần, có test |
| Tỉ lệ % và Tổng cộng | Tính ở client từ `tally` | tỉ lệ = `total` / Σ`total` |
| Chữ cái đầu avatar | Tính từ tên (hiện `Table.tsx` và `AthletesView` có xử lý tương tự, cần xem để dùng lại) | |

**Khoảng trống lớn (không phải UI): BE chưa có API kết quả.** Mình gọi thử `…/competition/admin/events/9/results`,
`…/events/9/results`, `…/public/events/9/results` trên `api.anhpddev.com`, cả ba đều 404, và `apps/competition` không có controller
nào tính huy chương giải (chỉ có `pro-rankings` và huy chương trong hồ sơ VĐV).
Trong `custom.axios.ts`, `/events/:id/results` không nằm trong danh sách đi BE thật, nên màn này **chỉ chạy bằng mock**
(đúng như trong ảnh, dữ liệu mock). Hai hướng:

- **A (khuyến nghị cho đợt này):** làm UI trên mock như hiện tại, giữ nguyên hợp đồng `Results`. Demo được ngay.
- **B (đợt sau):** BE thêm `GET /admin/events/:id/results` tính huy chương từ kết quả trận/bảng đấu (cần xử lý vòng tròn, đồng hạng 3,
  WO, nội dung đồng đội "unsupported"), cùng route công khai `/public/events/:id/results`. Khi đó FE chỉ đổi adapter, UI giữ nguyên.

## 3. Mâu thuẫn quy tắc UI cần bạn chốt

`AGENTS.md` / `docs/ui-rules.md` bắt buộc: màu và font chỉ qua token, **góc vuông, không bo góc**, theme navy 2026.
Ảnh mẫu có **bo góc, nền sáng, chấm huy chương tròn, thanh tỉ lệ tròn**. Mặc định plan này **giữ quy tắc dự án**:
lấy bố cục, cấu trúc dữ liệu và thứ tự cột của ảnh, còn màu, viền, góc theo token và `design.css`.
Nếu bạn muốn giống ảnh từng pixel (bo góc, màu riêng) thì phải sửa luật `check-ui.mjs` hoặc thêm ngoại lệ: **cần quyết trước khi code**.

## 4. Các bước làm

1. **Hàm dữ liệu** `src/features/competition/results/results-groups.ts` (hàm thuần, kèm comment tiếng Việt theo AGENTS.md):
   - `groupPodiums(podiums)` → `{ key, title: "Hiện đại · Nam", podiums[] }[]`;
   - `groupTally(podiums)` → tổng sắp đơn vị của một nhóm (vàng/bạc/đồng, sắp theo V rồi B rồi Đ);
   - `withShare(tally)` → thêm `percent`, kèm dòng tổng.
   - Interface đặt tên có tiền tố `I` theo quy ước.
2. **Tách `ResultsView.tsx` (337 dòng)** thành `ResultsPodiumTab`, `ResultsDetailTab`, `ResultsTallyTab`;
   `ResultsView` giữ header, `SignatureBand`, dải cảnh báo WO, `Tabs`, bộ lọc. Không đổi `getResults`, `queryKey`, `MedalAdjustDialog`.
3. **Tab Podium:** mỗi nhóm một tiêu đề "Hiện đại · Nam" + "3 HẠNG CÂN"; mỗi nội dung một hàng 4 ô, ô Vô địch nền `--gold` nhạt (kiểm token có sẵn hay thêm token mới trong `tokens-dai-hoi.css`);
   nhãn "ĐÃ KẾT THÚC" dùng `Badge tone="ok"`, nhãn WO dùng `Badge` đỏ; ô trống nếu `bronze[1]` không có.
4. **Tab Chi tiết:** chip lọc nhóm (dùng chip có sẵn của `design.css`); bảng VĐV theo hạng cân; khung "Tổng sắp đơn vị" bên phải
   (lưới 2 cột ≥1024px, xếp dọc dưới đó). Bộ lọc Loại hình/Giới tính/Lứa tuổi hiện có: giữ cho tab Podium; tab này thay bằng chip nhóm,
   **cần chốt** có giữ cả hai không.
5. **Tab Bảng HCV:** thêm cột Tỉ lệ (thanh bằng `div` có `width` theo %, màu qua token) và dòng Tổng cộng; ô hạng 1–3 dùng `MedalIcon` hoặc ô số theo token.
6. **CSS:** chỉ thêm vào `src/styles/results.css` (không đổ vào `design.css`), modifier dạng `is-…`, không hex, không bo góc (nếu giữ luật).
7. **Mobile 375px:** hàng 4 ô thành lưới 2 cột; khung "Tổng sắp đơn vị" xếp xuống dưới; bảng có cuộn ngang trong `.tw`. Vùng bấm ≥ 24px, tương phản chữ nhỏ dùng token `*Tx`.
8. **Test** (vitest): `results-groups.test.ts` (nhóm đúng, tổng sắp, tỉ lệ cộng đủ 100%, chia 0 khi chưa có huy chương) + test render cả ba tab với dữ liệu mock, kiểm nhãn W.O.
9. **Kiểm tra:** `npm run lint` (tsc + `check-ui`), `npm test`, chụp ảnh 3 viewport (375 / 768 / 1280) cho từng tab, so với ảnh mẫu; kiểm console không lỗi.

## 5. Ngoài phạm vi (nêu để khỏi hiểu nhầm)

- Trang công khai `/ket-qua` (`PublicResultsView`) có kiểu hiển thị riêng, **không đổi** đợt này. Có thể tái dùng `results-groups.ts` sau.
- API kết quả thật ở BE (mục 2, hướng B).
- App mobile `jujistu-app`: không thuộc plan này.

## 6. Câu hỏi cần chốt trước khi code

1. Giữ góc vuông và token theo `ui-rules.md` (khuyến nghị), hay làm giống ảnh (bo góc, nền sáng riêng)?
2. Thứ tự nhóm: Hiện đại trước Truyền thống, Nam trước Nữ như ảnh?
3. Tab Chi tiết: giữ bộ lọc Loại hình/Giới tính/Lứa tuổi cũ hay chỉ dùng chip nhóm như ảnh?
4. Chỉ làm UI trên mock (hướng A), hay làm luôn API BE (hướng B) ở đợt này?
