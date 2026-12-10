# Kiểm thử và hiệu năng (Lighthouse) — ViJJ

Minh chứng cho nhóm yêu cầu 4 (Hiệu năng) và 5 (Kiểm thử) của đề BTL. Mọi ảnh trong file là ảnh chụp màn hình thật: báo cáo Lighthouse trong Chrome và cửa sổ terminal khi chạy lệnh test. Báo cáo chính: [bao-cao-btl.md](bao-cao-btl.md) · Yêu cầu kỹ thuật: [yeu-cau-ky-thuat.md](yeu-cau-ky-thuat.md).

## 1. Lighthouse

**Cách đo:** bản production (`next build` + `next start`), Lighthouse 13.7, giả lập điện thoại (CPU chậm 4 lần, mạng 4G chậm) trừ chỗ ghi “máy tính”.

### 1.1. Trang `/lich-thi-dau` trước và sau tối ưu

Trang công khai nặng nhất: hàng trăm trận theo sàn, đồng hồ, hiệu ứng WebGL.

| Trước tối ưu | Sau tối ưu |
| --- | --- |
| <img src="slide-assets/lighthouse/lich-thi-dau-truoc.png" alt="Lighthouse /lich-thi-dau trước tối ưu: Performance 46" width="420"> | <img src="slide-assets/lighthouse/lich-thi-dau-sau.png" alt="Lighthouse /lich-thi-dau sau tối ưu: Performance 71" width="420"> |

*Hình 1. Lighthouse điện thoại của `/lich-thi-dau` trước và sau tối ưu.*

*Bảng 1. Số liệu của hai lần đo trên.*

| Chỉ số | Trước | Sau |
| --- | ---: | ---: |
| Performance | 46 | **71** |
| Accessibility | 98 | 98 |
| Best Practices | 96 | 96 |
| SEO | 100 | 100 |
| LCP (Largest Contentful Paint) | 6,6 s | **1,2 s** |
| TBT (Total Blocking Time) | 2.340 ms | 1.890 ms |
| Speed Index | 4,1 s | 3,7 s |
| CLS (Cumulative Layout Shift) | 0 | 0 |

**Đã tối ưu gì, vì sao:**

1. **LCP 6,6 s → 1,2 s.** Phần tử LCP là tiêu đề “LỊCH THI ĐẤU”, trước đây hiện dần từ `opacity: 0`. Phần tử còn trong suốt chưa được tính LCP, nên trình duyệt phải chờ khung hình animation đầu tiên, mà khung này bị hydrate chặn. Tiêu đề giờ chỉ trượt lên (lớp `sv-rise-title` trong [`lich-thi-dau.css`](../src/styles/lich-thi-dau.css)), LCP bằng FCP.
2. **Bỏ vẽ lại thừa.** Đồng hồ giây trước nằm trong state của `ScheduleViewerClient`, nên mỗi giây cả màn (mọi thẻ sàn, hàng trăm dòng trận) vẽ lại. Tách thành `HeroClock` trong [`ViewerHero.tsx`](../src/features/competition/public-site/schedule-viewer/ViewerHero.tsx) để mỗi nhịp chỉ vẽ lại chữ giờ, và bọc [`ViewerMatCard`](../src/features/competition/public-site/schedule-viewer/ViewerMatCard.tsx) bằng `memo` để sàn có dữ liệu không đổi bỏ qua lần vẽ lại khi poll 5 giây.
3. **`backdrop-blur` chỉ bật từ màn `md`.** Trên điện thoại nền kính đã đậm và thanh lọc không dính, nên không có gì để làm mờ, bỏ được chi phí vẽ.

### 1.2. Trang chủ trên máy tính

<img src="slide-assets/lighthouse/home-desktop.png" alt="Lighthouse trang chủ trên máy tính: Performance 96, Accessibility 100, Best Practices 100, SEO 100" width="640">

*Hình 2. Lighthouse trang chủ `/` trên máy tính: Performance 96, Accessibility 100, Best Practices 100, SEO 100; LCP 1,3 s, TBT 90 ms, CLS 0.*

### 1.3. Đợt tối ưu toàn trang công khai

Đã làm: bỏ subset font `latin-ext` (30 → 23–25 file font), nén favicon 160 KB → 21 KB, chỉ nạp hiệu ứng three.js của trang lịch khi trình duyệt rảnh (`requestIdleCallback`), tách modal và hiệu ứng bằng `next/dynamic`.

*Bảng 2. Performance trên điện thoại trước và sau đợt tối ưu (số đo ghi trong [hieu-nang.md](hieu-nang.md)).*

| Trang | Performance | TBT | Dung lượng tải |
| --- | --- | --- | --- |
| `/` | 75 → **96** | 1,23 s → 230 ms | 811 → 602 KB |
| `/` (máy tính) | 97 → **100** | 130 → 10 ms | 811 → 602 KB |
| `/giai/9` | 85 → **99** | 580 → 140 ms | 738 → 530 KB |
| `/bang-dau` | 72 → **89** | 1,82 s → 440 ms | 820 → 633 KB |
| `/ket-qua` | 92 → **94** | 330 → 280 ms | 821 → 622 KB |
| `/login` | 74 → **87** | 1,47 s → 490 ms | 917 → 710 KB |

### 1.4. Các kỹ thuật hiệu năng trong code

| Kỹ thuật | Chỗ dùng | Lý do |
| --- | --- | --- |
| Tách bundle theo route | App Router, 66 trang | Mỗi trang chỉ tải mã của feature nó dùng. |
| `next/dynamic` | `VideoFormModal` trong [`VideosList`](../src/features/competition/content/components/VideosList.tsx), `SchemaFormModal` trong [`MissionsList`](../src/features/identity/missions/components/MissionsList.tsx), `ViewerHeroFx` (three.js) trong [`ViewerHero`](../src/features/competition/public-site/schedule-viewer/ViewerHero.tsx) | Form lớn chỉ tải khi mở; thư viện 3D không chặn lần vẽ đầu (`ssr: false`). |
| `memo` | `ViewerMatCard`, `HeroClock` | Danh sách trận lớn không vẽ lại khi chỉ đồng hồ đổi. |
| `useMemo` | Bộ lọc danh sách, giá trị `AuthContext` | Chỉ lọc lại khi dữ liệu hoặc bộ lọc đổi; các màn đọc `useAuth()` không vẽ lại vô cớ. |
| Phân trang | [`usePagination` + `Pager`](../src/components/ui/Pager.tsx) ở 12 màn danh sách (VĐV, đăng ký, đơn hàng, video…); API danh sách nhận `page`, `limit` | Danh sách dài không vẽ hết một lần. |

## 2. Kiểm thử

### 2.1. Frontend — Vitest + React Testing Library

Chạy `npm test`. Kết quả: **17 file, 86 test, tất cả qua**.

<img src="slide-assets/kiem-thu/vitest-fe.png" alt="Terminal chạy npx vitest run: 17 file, 86 test đều qua" width="700">

*Hình 3. Chụp cửa sổ terminal khi chạy `npx vitest run`: 17/17 file, 86/86 test qua.*

*Bảng 3. Test frontend theo 3 loại đề yêu cầu.*

| Loại (theo đề) | File | Kịch bản |
| --- | --- | --- |
| Unit test hàm / reducer | [`schedule/model.test.ts`](../src/features/competition/schedule/model.test.ts), [`events/model.test.ts`](../src/features/competition/events/model.test.ts), [`errors.test.ts`](../src/lib/http/errors.test.ts), [`store.test.ts`](../src/store/store.test.ts), [`register.test.ts`](../src/features/identity/auth/register.test.ts), [`lib.test.ts`](../src/lib/lib.test.ts), [`format.test.ts`](../src/lib/format.test.ts), [`guards.test.ts`](../src/lib/guards.test.ts) | Đánh số trận theo sàn, giờ trận qua nửa đêm, sàn vượt trần; cửa sổ đăng ký đúng mốc đóng; đổi mã lỗi HTTP sang câu tiếng Việt, chỉ thử lại lỗi hạ tầng tối đa 2 lần; store phiên đọc được cả ngoài React, toast tự tắt (fake timers); kiểm quyền, SUPER_ADMIN qua hết. |
| Component có tương tác người dùng | [`ui.test.tsx`](../src/components/ui/ui.test.tsx), [`ui-more.test.tsx`](../src/components/ui/ui-more.test.tsx), [`Access.test.tsx`](../src/components/layout/Access.test.tsx), [`AthletesView.test.tsx`](../src/features/competition/athletes/components/AthletesView.test.tsx), [`MissionsList.test.tsx`](../src/features/identity/missions/MissionsList.test.tsx) | Bấm Trang sau ở `Pager`; Escape đóng `Modal`; gõ tìm VĐV lọc bảng, xóa bộ lọc (`user-event`); xác nhận xóa; thiếu quyền hiện 403 hoặc ẩn nút; `Card` compound, `Tabs`. |
| Bất đồng bộ có mock API | [`AthletesView.test.tsx`](../src/features/competition/athletes/components/AthletesView.test.tsx), [`RegisterView.test.tsx`](../src/features/identity/auth/components/RegisterView.test.tsx), [`query.test.tsx`](../src/lib/query.test.tsx), [`public-prefetch.test.ts`](../src/lib/server/public-prefetch.test.ts), [`missions.test.ts`](../src/mocks/identity/missions.test.ts) | `vi.mock` tầng `@/api/*`: danh sách hiện sau khi tải; xóa xong gọi lại API; server trả `409` thì giữ hộp thoại; đăng ký trùng email báo lỗi; `useApiMutation` hiện toast và làm mới cache; prefetch phía server khi BE không trả lời. |

### 2.2. Coverage frontend

Chạy `npm run test:coverage` (V8). Phạm vi đo khai trong [`vitest.config.mts`](../vitest.config.mts): logic dùng chung (`src/lib`, gồm tầng HTTP), store, component dùng chung, model và các màn có test; ngưỡng 50% cho statements, functions, lines (thấp hơn thì lệnh báo lỗi).

*Bảng 4. Coverage.*

| Statements | Branches | Functions | Lines |
| ---: | ---: | ---: | ---: |
| **62,21%** (606/974) | 49,25% (398/808) | **54,84%** (198/361) | **63,32%** (480/758) |

<img src="slide-assets/kiem-thu/coverage-fe.png" alt="Terminal chạy npm run test:coverage: tổng kết và bảng coverage theo file" width="700">

*Hình 4. Chụp cửa sổ terminal khi chạy `npm run test:coverage`: tổng kết coverage và bảng theo từng file.*

### 2.3. Backend — Jest qua Nx

Chạy `npx nx run-many -t test` (cũng chạy trong GitHub Actions ở mỗi push và pull request). Kết quả: **65 test suite, 592 test, tất cả qua**, 15 project.

*Bảng 5. Test backend theo project.*

| Project | Suite | Test | Nội dung |
| --- | ---: | ---: | --- |
| competition | 22 | 250 | Hàm thuần sinh sơ đồ nhánh, xếp lịch, thứ tự hạng mục; service đăng ký, trận, PRO, thông báo với repository giả |
| identity | 9 | 80 | Đăng nhập, khóa dò mật khẩu, refresh token xoay vòng, ký và kiểm JWT, nhiệm vụ |
| scoring-venue | 8 | 82 | Đồng hồ hiệp, phiếu chấm, kênh realtime, outbox |
| scoring | 4 | 49 | Gói ngày thi đấu, lưu và tra phiếu điểm |
| guards | 4 | 45 | `AccessTokenGuard`, quét route quyền, JWKS |
| commerce | 6 | 29 | Giỏ hàng, đặt hàng, chữ ký IPN SePay, hủy đơn quá hạn |
| gateway | 4 | 23 | Kiểm access token, bảng định tuyến, proxy |
| contracts | 1 | 10 | Danh mục quyền |
| interceptors | 2 | 7 | `TimeoutInterceptor`, `ServiceExceptionFilter` |
| configuration, messaging, middlewares | 5 | 17 | Cấu hình, RabbitMQ/TCP, middleware |

<img src="slide-assets/kiem-thu/jest-be.png" alt="Terminal chạy nx run-many -t test: Successfully ran target test for 15 projects" width="700">

*Hình 5. Chụp cửa sổ terminal khi chạy `npx nx run-many -t test --skip-nx-cache`: project chạy cuối (competition) 22/22 suite, 250/250 test, dòng cuối “Successfully ran target test for 15 projects”. Số của từng project ở Bảng 5.*

## 3. Chạy lại

```bash
# Frontend (BaseWeb-Jujitsu)
npm test
npm run test:coverage

# Backend (BE-Jujitsu)
npx nx run-many -t test
```
