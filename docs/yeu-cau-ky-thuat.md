# Yêu cầu kỹ thuật của đề BTL và cách ViJJ đáp ứng

Đối chiếu 8 nhóm yêu cầu chung (mục 2 của đề “Bài tập lớn cuối kỳ – Lập trình Web nâng cao”) với mã nguồn. Mỗi dòng có đường dẫn file để mở kiểm tra. Báo cáo chính: [bao-cao-btl.md](bao-cao-btl.md) · Minh chứng kiểm thử và Lighthouse: [kiem-thu-va-hieu-nang.md](kiem-thu-va-hieu-nang.md).

**Kiến trúc đã chọn:** C — Next.js App Router (frontend, repo này) + NestJS REST API (backend, [BE-Jujitsu](https://github.com/anhpd05/BE-Jujitsu)); xác thực bằng JWT RS256 do service identity cấp. CSDL: PostgreSQL + TypeORM, MongoDB + Mongoose, Redis.

## Tổng hợp

| # | Nhóm yêu cầu | Trạng thái |
| --- | --- | --- |
| 1 | TypeScript | Đạt |
| 2 | Kiến trúc và pattern React | Đạt |
| 3 | Quản lý state | Đạt |
| 4 | Hiệu năng | Đạt |
| 5 | Kiểm thử | Đạt |
| 6 | Xác thực và phân quyền | Đạt |
| 7 | Backend và API | Đạt |
| 8 | Render và SEO | Đạt |
| — | Yêu cầu chung (Git, `.env.example`, không commit secret, giao diện điện thoại) | Đạt |
| — | Đề tự chọn (≥ 3 vai trò, ≥ 5 thực thể có quan hệ, nghiệp vụ khó) | Đạt |

## 1. TypeScript

| Tiêu chí của đề | Đã làm | Minh chứng |
| --- | --- | --- |
| `strict: true` | Bật ở cả FE và BE; `npm run lint` chạy `tsc --noEmit`, CI của BE chạy typecheck mọi project. | [`tsconfig.json`](../tsconfig.json), `BE-Jujitsu/tsconfig.base.json` |
| Không dùng `any` trừ chỗ có chú thích | Cả FE chỉ có 1 chỗ, có chú thích lý do (body JSON của backend giả); chỗ khác dùng `unknown` rồi thu hẹp. | [`src/mocks/http.ts`](../src/mocks/http.ts) dòng 30 |
| Ít nhất 1 generic tự viết | `useApiMutation<V, R>`, `usePagination<T>`, `Tabs<T extends string>` (chỉ nhận đúng khóa tab), `withAccess<P>` (giữ kiểu props của màn được bọc), `isDefined<T>`. | [`query.ts`](../src/lib/query.ts), [`Pager.tsx`](../src/components/ui/Pager.tsx), [`Tabs.tsx`](../src/components/ui/Tabs.tsx), [`withAccess.tsx`](../src/components/layout/withAccess.tsx) |
| Utility type | `Record`, `Partial`, `Pick`, `Omit`, `ReturnType`, `Exclude`, `Extract`, `NonNullable`; ví dụ `Pick<ShopOrder, 'code' \| 'expiresAt'>` ở BE, `Record<string, RegExp>` cho bảng đường dẫn đi BE thật. | [`custom.axios.ts`](../src/lib/http/custom.axios.ts) |
| Type guard | `isDefined`, `isNonEmptyString`; lọc vai trò lấy từ JWT `(role): role is string => …`; `toApiError(error: unknown): ApiError` thu hẹp mọi lỗi về union kiểu lỗi. | [`guards.ts`](../src/lib/guards.ts), [`proxy.ts`](../src/proxy.ts) dòng 78, [`errors.ts`](../src/lib/http/errors.ts) |
| Kiểu dữ liệu dùng chung giữa các tầng | FE: `src/types/*` dùng chung cho API, store, component; danh mục quyền ở `src/lib/permissions.ts`. BE: `libs/contracts` (danh mục quyền `ALL_PERMISSIONS`, thân lỗi `IErrorBody`) dùng chung cho gateway và mọi service. | [`src/types`](../src/types), [`permissions.ts`](../src/lib/permissions.ts), `BE-Jujitsu/libs/contracts` |

## 2. Kiến trúc và pattern React

| Tiêu chí của đề | Đã làm | Minh chứng |
| --- | --- | --- |
| Thư mục theo feature | `src/features/<miền>/<feature>/` gồm `components/`, `hooks.ts`, `model.ts`, `index.ts`; feature khác chỉ import qua `index.ts`. Trang trong `src/app` chỉ ghép feature. | [`src/features`](../src/features) |
| ≥ 2 custom hook có kiểu generic | `useApiMutation<V, R>`: gom toast thành công/lỗi và làm mới cache cho mọi thao tác ghi. `usePagination<T>(rows, size, resetKey)`: phân trang mọi danh sách, tự về trang đầu khi bộ lọc đổi. | [`query.ts`](../src/lib/query.ts), [`Pager.tsx`](../src/components/ui/Pager.tsx) |
| ≥ 1 pattern HOC / Render Props / Compound Component, giải thích lý do | **Cả ba:** **HOC** `withAccess(Screen, perm)` bọc màn quản trị, kiểm quyền một lần ở chỗ export, màn bên trong không phải biết về quyền. **Render Props** `<Access perm>{(allowed) => …}</Access>` cho nút cần biết có quyền hay không (vd. vô hiệu hóa thay vì ẩn). **Compound Component** `Card.Header` / `Card.Body` / `Card.Footer` dùng ở trang chủ và trang giải, gom các phần của thẻ dưới một tên. | [`withAccess.tsx`](../src/components/layout/withAccess.tsx), [`Access.tsx`](../src/components/layout/Access.tsx), [`Card.tsx`](../src/components/ui/Card.tsx), test ở [`Access.test.tsx`](../src/components/layout/Access.test.tsx), [`ui.test.tsx`](../src/components/ui/ui.test.tsx) |

## 3. Quản lý state

| Loại state | Giải pháp | Minh chứng | Lý do |
| --- | --- | --- | --- |
| Dữ liệu từ server | TanStack Query | `src/features/*/hooks.ts` | Có sẵn cache, loading/error, thử lại, làm mới sau khi ghi. |
| Phiên đăng nhập | **Zustand** | [`store/session.ts`](../src/store/session.ts) | axios (ngoài React) phải đọc token và xóa phiên khi refresh hết hạn, qua `getState()`/`setState()`. |
| Giải đang làm việc của BTC | **Zustand** | [`events/store.ts`](../src/features/competition/events/store.ts) | Mọi màn BTC dùng chung, đổi ở một chỗ. |
| Trạng thái trận trên sàn | **Zustand** | [`live-scoring/store.ts`](../src/features/scoring/live-scoring/store.ts) | Socket ghi vào store; bàn điều khiển, tablet, màn chiếu đọc bằng selector, chỉ vẽ lại phần đổi. |
| Sidebar, toast | **Zustand** | [`store/sidebar.ts`](../src/store/sidebar.ts), [`store/toast.ts`](../src/store/toast.ts) | Gọi được từ bất kỳ đâu, kể cả trong `useApiMutation` và socket. |
| Người dùng, khu đang mở | **React Context** | [`AuthContext.tsx`](../src/context/AuthContext.tsx) | Ít thay đổi (chỉ khi đăng nhập/đăng xuất); giá trị bọc `useMemo`. |

**Vì sao Zustand thay Redux Toolkit:** phần lớn state thuộc về server và do TanStack Query quản lý; state toàn cục còn lại nhỏ. Zustand không cần Provider, slice, thunk, và đọc/ghi được ngoài React — điều axios và socket cần.

## 4. Hiệu năng

| Tiêu chí của đề | Đã làm | Minh chứng |
| --- | --- | --- |
| Code-splitting | Tách bundle theo route (App Router); `next/dynamic` cho `VideoFormModal`, `SchemaFormModal` và hiệu ứng three.js `ViewerHeroFx` (`ssr: false`). | [`VideosList.tsx`](../src/features/competition/content/components/VideosList.tsx), [`MissionsList.tsx`](../src/features/identity/missions/components/MissionsList.tsx), [`ViewerHero.tsx`](../src/features/competition/public-site/schedule-viewer/ViewerHero.tsx) |
| memo / useMemo / useCallback có lý do | `memo(ViewerMatCard)` và tách `HeroClock`: đồng hồ giây không làm vẽ lại hàng trăm dòng trận; `useMemo` cho bộ lọc danh sách và giá trị `AuthContext`. | [`ViewerMatCard.tsx`](../src/features/competition/public-site/schedule-viewer/ViewerMatCard.tsx), [`AuthContext.tsx`](../src/context/AuthContext.tsx) |
| Danh sách dài dùng virtualization hoặc phân trang | `usePagination` + `Pager` ở 12 màn danh sách; API danh sách của BE nhận `page`, `limit` (`PageQueryDto`). | [`Pager.tsx`](../src/components/ui/Pager.tsx) |
| Ảnh Lighthouse trước/sau | `/lich-thi-dau` trên điện thoại: Performance **46 → 71**, LCP **6,6 s → 1,2 s**; trang chủ 75 → 96. | [kiem-thu-va-hieu-nang.md §1](kiem-thu-va-hieu-nang.md#1-lighthouse) |

## 5. Kiểm thử

| Tiêu chí của đề | Đã làm | Minh chứng |
| --- | --- | --- |
| Jest/Vitest + React Testing Library, ≥ 15 test case | FE: Vitest + RTL + `user-event`, **86 test** trong 17 file. BE: Jest, **592 test** trong 65 suite. Tất cả qua. | [kiem-thu-va-hieu-nang.md §2](kiem-thu-va-hieu-nang.md#2-kiểm-thử) |
| Unit test hàm/reducer | Model lịch thi đấu, model giải, đổi lỗi HTTP, store phiên và toast, validate đăng ký. | [`schedule/model.test.ts`](../src/features/competition/schedule/model.test.ts), [`store.test.ts`](../src/store/store.test.ts) |
| Test component có tương tác | Gõ tìm và lọc VĐV, xác nhận xóa, `Pager`, `Modal` đóng bằng Escape. | [`AthletesView.test.tsx`](../src/features/competition/athletes/components/AthletesView.test.tsx), [`ui.test.tsx`](../src/components/ui/ui.test.tsx) |
| Test bất đồng bộ có mock API | `vi.mock("@/api/...")`: tải danh sách, xóa rồi tải lại, server trả `409`, đăng ký trùng email. | [`RegisterView.test.tsx`](../src/features/identity/auth/components/RegisterView.test.tsx), [`query.test.tsx`](../src/lib/query.test.tsx) |
| Coverage ≥ 50% ở thư mục logic chính | Statements **62,21%**, Lines **63,32%**, Functions **54,84%**; ngưỡng 50% đặt trong cấu hình. | [`vitest.config.mts`](../vitest.config.mts) |

## 6. Xác thực và phân quyền

| Tiêu chí của đề | Đã làm | Minh chứng |
| --- | --- | --- |
| Đăng ký / đăng nhập | Fan đăng ký ở `/dang-ky` hoặc app (`POST /auth/register`, email trùng → `409`); đăng nhập nội bộ ở `/login`. Access token JWT RS256 15 phút, refresh token HttpOnly xoay vòng; dùng lại token cũ thì thu hồi cả phiên. | [`dang-ky/page.tsx`](../src/app/dang-ky/page.tsx), [`RegisterView.tsx`](../src/features/identity/auth/components/RegisterView.tsx), `BE-Jujitsu/apps/identity/src/features/auth`, `…/session` |
| ≥ 2 vai trò với ma trận RBAC | `SUPER_ADMIN`, `ADMIN`, `STAFF`, `HEAD_REFEREE`, `FAN` và vai trò tùy chỉnh; mỗi quyền gắn một endpoint, SUPER_ADMIN tick quyền trên giao diện. Ma trận ở báo cáo chính mục 3. | [`permissions.ts`](../src/lib/permissions.ts), `BE-Jujitsu/libs/contracts/src/lib/permissions.ts` |
| Chặn ở route (Middleware/Guard) | Next 16 `proxy.ts` kiểm cookie, chữ ký JWT (JWKS) và vai trò trước khi vào `/btc`, `/admin`, `/headjudge`; gateway kiểm JWT; `AccessTokenGuard` mặc định chặn mọi route, route phải khai `@Public()`, `@UserRoute()` hoặc `@AdminRoute('<mã quyền>')`. `AdminRouteScanner` kiểm lúc khởi động mọi route admin đều có quyền. | [`proxy.ts`](../src/proxy.ts), `BE-Jujitsu/libs/guards/src/lib/auth.guard.ts`, `…/admin-route-scanner.ts` |
| **Và** kiểm tra lại ở tầng xử lý dữ liệu | Service lọc theo người gọi: `OrdersService.getMyOrder(userId, code)` chỉ tìm đơn có `userId` của người gọi; quy tắc nghiệp vụ kiểm lại trong service (hạng mục đã khóa → `409`). | `BE-Jujitsu/apps/commerce/src/features/orders/orders.service.ts` |

## 7. Backend và API

| Tiêu chí của đề | Đã làm | Minh chứng |
| --- | --- | --- |
| Kiểm tra đầu vào ở server (DTO + ValidationPipe) | `ValidationPipe` toàn cục ở cả 5 service (`whitelist`, `forbidNonWhitelisted`, `transform`); mọi body/query có DTO class-validator; `DbIdPipe`, `ObjectIdPipe` cho tham số đường dẫn. | `BE-Jujitsu/apps/*/src/main.ts`, `apps/*/src/features/*/dto` |
| Mã lỗi HTTP đúng (400, 401, 403, 404) | `400` sai DTO, `401` thiếu/sai token, `403` thiếu quyền, `404` không có bản ghi, `409` vi phạm quy tắc nghiệp vụ, `503`/`504` do gateway trả khi service tắt/quá hạn. | Swagger: `https://api.anhpddev.com/api/docs` |
| Định dạng lỗi thống nhất | Mọi lỗi trả `IErrorBody { statusCode, code, message, requestId, service }`; FE đổi `code` sang câu tiếng Việt. | `BE-Jujitsu/libs/contracts/src/lib/error-body.ts`, [`errors.ts`](../src/lib/http/errors.ts) |
| Module – Controller – Service, DI | Mỗi feature một module; controller chỉ nhận request; service xử lý; repository tiêm qua constructor (`@InjectRepository`). | `BE-Jujitsu/apps/*/src/features/*` |
| ≥ 1 Interceptor | `TimeoutInterceptor`: quá 15 giây trả `408 REQUEST_TIMEOUT`, đăng ký `useGlobalInterceptors` ở 5 service. | `BE-Jujitsu/libs/interceptors/src/lib/timeout.interceptor.ts` |
| ≥ 1 Exception Filter | `ServiceExceptionFilter` (5 service) và `GatewayExceptionFilter` (gateway) đổi mọi lỗi sang `IErrorBody`; lỗi không mong đợi thành 500, ghi stack vào log, không lộ chi tiết. | `BE-Jujitsu/libs/interceptors/src/lib/service-exception.filter.ts`, `BE-Jujitsu/apps/gateway/src/common/gateway-exception.filter.ts` |

## 8. Render và SEO

| Tiêu chí của đề | Đã làm | Minh chứng |
| --- | --- | --- |
| Chọn đúng CSR/SSR/SSG/ISR và ghi lý do | `/`, `/giai/[eventId]`: ISR `revalidate = 60` + `generateStaticParams`. `/lich-thi-dau`, `/bang-dau`, `/ket-qua`: SSR theo `searchParams`, prefetch rồi hydrate. Khu BTC, Admin, trọng tài: CSR sau proxy. `/login`, `/dang-ky`: tĩnh. Lý do từng trang ở báo cáo chính mục 4. | [`app/page.tsx`](../src/app/page.tsx), [`giai/[eventId]/page.tsx`](../src/app/giai/%5BeventId%5D/page.tsx), [`lich-thi-dau/page.tsx`](../src/app/lich-thi-dau/page.tsx) |
| `loading.tsx` / `error.tsx` | 6 `loading.tsx`, 6 `error.tsx` ở gốc và từng khu (btc, admin, headjudge, judge), `not-found.tsx` gốc. | [`app/loading.tsx`](../src/app/loading.tsx), [`app/error.tsx`](../src/app/error.tsx), [`app/not-found.tsx`](../src/app/not-found.tsx) |
| Metadata API | 62 trang khai `metadata`; trang công khai dùng `publicPageMetadata(path)` sinh title, description, canonical, Open Graph, Twitter card; layout gốc chèn JSON-LD `WebSite`. | [`seo.ts`](../src/lib/seo.ts), [`layout.tsx`](../src/app/layout.tsx) |
| sitemap, robots | `sitemap.ts` liệt kê trang công khai và trang từng giải; `robots.ts` chặn khu nội bộ. | [`sitemap.ts`](../src/app/sitemap.ts), [`robots.ts`](../src/app/robots.ts) |

## Yêu cầu chung khác

| Tiêu chí của đề | Đã làm |
| --- | --- |
| Git commit theo tính năng, nhánh + pull request | Conventional Commits; làm trên nhánh `feat/*`, gộp qua pull request; GitHub Actions chạy lint, test, build, typecheck. |
| Có `.env.example`, không commit secret | [`.env.example`](../.env.example) ở FE; `.env.example` ở gốc BE và từng service; `.env` thật nằm trong `.gitignore`; khóa ký JWT sinh bằng script, không commit. |
| Giao diện dùng được trên điện thoại | Trang công khai, `/login`, `/dang-ky` không tràn ngang ở 375–390 px (ảnh ở báo cáo chính mục 6). |
