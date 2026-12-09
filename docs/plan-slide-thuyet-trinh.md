# Plan slide thuyết trình cuối kỳ – ViJJ (LTWNC)

Nguồn: `Báo cáo cuối kỳ LTWNC ViJJ (1).docx` + 3 codebase (Web `BaseWeb-Jujitsu`, BE `BE_Web/BE-Jujitsu`, App `ReactNative/jujistu-app`).
Công cụ: Canva (MCP) để dựng slide; skill `slide-design-rules` để rà bố cục/chữ.
Cách làm: từng bước, mỗi bước chốt với bạn rồi mới sang bước sau.

## Bước 1 – đã chốt

- Thời lượng 10–15 phút, ~20 slide.
- Theme Đại hội X: nền navy, dải 6 màu, đỏ nhấn, Barlow Condensed in hoa, góc vuông.
- Mỗi người trình bày phần mình làm: Đức Anh (kiến trúc, auth, bảo mật) · Quân (chuẩn bị giải, commerce, BE API) · Tú (bốc thăm/chấm điểm, render/SEO, hiệu năng).
- App mobile RN: 1 slide điểm cộng.

## Các bước làm (chốt từng bước)

| Bước | Việc | Chốt với bạn |
|---|---|---|
| 1 | Khung chung | Thời lượng, số slide, ai trình bày phần nào, phong cách (theme Đại hội X navy/đỏ hay template Canva) |
| 2 | Dàn ý từng slide | Duyệt danh sách slide bên dưới: thêm/bớt/gộp |
| 3 | Nội dung chữ từng slide | Tiêu đề + 3–5 ý / slide, số liệu lấy đúng báo cáo |
| 4 | Sơ đồ & hình | Sơ đồ kiến trúc, luồng request, bảo vệ nhiều lớp; ảnh chụp màn hình web + app |
| 5 | Dựng trên Canva | Tạo design, đổ nội dung, xem lại từng nhóm slide |
| 6 | Speaker notes + kịch bản nói | Lời nói cho từng slide, thời gian từng phần |
| 7 | Câu hỏi phản biện | Bộ câu hỏi dễ bị hỏi + câu trả lời, theo phần mỗi người phụ trách |

## Dàn ý đề xuất (~20 slide, ~15 phút) – bám mục a–h của đề

| # | Slide | Nội dung chính (nguồn báo cáo) | Mục đề |
|---|---|---|---|
| 1 | Bìa | Tên đề tài, GVHD, 3 thành viên + MSV | – |
| 2 | Bài toán | 3 vấn đề: sai số/chậm, không kiểm soát quyền, không có kênh công khai (1.1) | a |
| 3 | Người dùng & vai trò | 6 nhóm: SUPER_ADMIN, BTC (vai trò tùy chỉnh), HEAD_REFEREE, giám định (PIN), fan, khách (Bảng 1.1) | a |
| 4 | Vòng đời một giải | 11 bước tạo giải → công bố, dạng timeline (Bảng 1.3) | a |
| 5 | Chức năng đã làm | Theo phân hệ, đánh dấu phần chưa xong (scoring service, ISR…) (Bảng 1.2) | a |
| 6 | Vì sao kiến trúc C | So sánh A/B/C: SEO, chia module, API dùng chung (Bảng 2.1) | b |
| 7 | Kiến trúc tổng thể | Sơ đồ Web + App → Gateway → identity/competition/commerce/scoring → PG/Mongo/Redis (Hình 2.1, Bảng 2.2) | b |
| 8 | Luồng một request | 6 bước proxy → TanStack → axios → gateway → guard/pipe → service (2.3) | b |
| 9 | Cấu trúc thư mục & CSDL | Cây `features/` FE + BE, bảng dữ liệu theo service (2.5) | b |
| 10 | TypeScript | strict, 1 chỗ `any`, generic `useApiMutation<V,R>`, `Tabs<T>`, type guard (3.1) | d |
| 11 | Pattern React | `<Access>` + HOC `withAccess`, Compound `<Tabs>`, hook generic (3.2) | d |
| 12 | Quản lý state | TanStack Query / Zustand / Context – vì sao từng cái, vì sao không Redux (Bảng 3.1) | d |
| 13 | Xác thực | JWT RS256 + JWKS, access 15', refresh HttpOnly xoay vòng, refreshInFlight (3.6.1) | c |
| 14 | Ma trận phân quyền | Bảng 6 vai trò × chức năng + ví dụ "Nhân viên đăng ký" (Bảng 3.4) | c |
| 15 | Bảo vệ nhiều lớp | 5 lớp: proxy.ts → `<Access>` → gateway → Guard → service lọc theo userId (3.6.3) | c |
| 16 | Backend & API | DTO + ValidationPipe, bảng mã lỗi 400–504, Exception Filter, IErrorBody (3.7) | b/c |
| 17 | Render & SEO | Bảng render theo loại trang, metadata/sitemap/robots, loading/error (3.8) | d |
| 18 | Hiệu năng | Lighthouse 72 / 100 / 100 / 100, code-splitting, phân trang (3.4 + docs/hieu-nang.md) | e |
| 19 | Kiểm thử | BE 43 file ~273 case; FE 10 file test; App 74 file test; coverage | e |
| 20 | Demo giao diện | Ảnh chụp: login, dashboard BTC, duyệt đăng ký, sơ đồ nhánh, bảng điều khiển trọng tài, app fan | f |
| 21 | Phân công | Bảng 3 người + % đóng góp (Bảng 1.4, đối chiếu commit) | g |
| 22 | Kết luận | Đạt được / hạn chế / hướng phát triển | h |
| 23 | Q&A | – | – |

## Bước 3 – Nội dung chữ từng slide (bản nháp chờ duyệt)

Quy tắc (skill `slide-design-rules`): tiêu đề dạng chủ đề ngắn, một ý/slide, chữ ≥ 24px, ưu tiên bảng/sơ đồ/số lớn thay cho gạch đầu dòng, lời nói để ở speaker notes (bước 6).
Nền: navy cho slide 1, 21 và slide chương; nội dung nền sáng; đỏ nhấn duy nhất cho slide 14 (5 lớp bảo vệ).

### Danh sách tiêu đề (đọc riêng phải ra câu chuyện)
1 ViJJ · 2 Bài toán · 3 Người dùng · 4 Vòng đời một giải · 5 Chức năng · 6 Lựa chọn kiến trúc · 7 Kiến trúc tổng thể · 8 Luồng một request · 9 Cấu trúc mã và dữ liệu · 10 TypeScript và pattern React · 11 Quản lý state · 12 Xác thực · 13 Ma trận phân quyền · 14 Bảo vệ nhiều lớp · 15 Backend và API · 16 Render và SEO · 17 Hiệu năng và kiểm thử · 18 Giao diện · 19 Ứng dụng người hâm mộ · 20 Phân công · 21 Kết luận

### Chi tiết

**1. ViJJ** – nền navy, logo Đại hội X + icon Jujitsu
- XÂY DỰNG NỀN TẢNG QUẢN LÝ VÀ CHẤM ĐIỂM GIẢI ĐẤU JUJITSU ViJJ
- Lập trình Web nâng cao · GVHD: ThS. Ngô Văn Nhận
- Phạm Đức Anh B23DCCC014 · Tạ Đăng Quân B23DCCC137 · Lê Anh Tú B23DCCC169

**2. Bài toán** – 3 cột, mỗi cột 1 vấn đề
- Sai số, chậm: một dữ liệu nhập lại nhiều lần (Excel, Zalo, sổ giấy)
- Không kiểm soát quyền: ai có file cũng sửa được, không biết ai duyệt
- Không có kênh công khai: khán giả, HLV không xem được lịch, kết quả
- Dòng dưới: "Áp dụng cho môn Jujitsu – Đại hội Thể thao toàn quốc lần thứ X, 2026"

**3. Người dùng** – bảng 3 cột (Nhóm · Vai trò · Dùng để)
- SUPER_ADMIN · quản lý tài khoản, vai trò, quyền
- Ban tổ chức · vai trò tùy chỉnh · tạo giải, duyệt, cân, bốc thăm, xếp lịch
- Trọng tài chính · HEAD_REFEREE · điều hành sàn, cấp PIN
- Giám định · PIN tại sân · chấm điểm trên tablet
- Người hâm mộ · user · giỏ hàng, đơn hàng (app fan)
- Khách · không đăng nhập · xem lịch, bảng đấu, kết quả

**4. Vòng đời một giải** – timeline ngang 11 mốc, 3 nhóm màu (Chuẩn bị · Tổ chức · Công bố)
- Tạo giải → Hạng mục → CLB, VĐV → Đăng ký → Duyệt → Cân → Khóa hạng mục → Bốc thăm → Xếp lịch → Thi đấu → Công bố
- Chú thích: "Bước sau chỉ mở khi bước trước xong – chỉ bốc thăm được hạng mục đã khóa"

**5. Chức năng** – bảng Phân hệ · Chức năng · Trạng thái
- Định danh: đăng ký, đăng nhập, token, vai trò, quyền · Xong
- Chuẩn bị giải: giải, hạng mục, CLB, VĐV, trọng tài · Xong
- Đăng ký: cá nhân/đồng đội, duyệt, cân, khóa · Xong
- Tổ chức: bốc thăm, xếp lịch, phân công, kết quả, huy chương · Xong
- Chấm điểm: bảng trọng tài, tablet, 3 màn hiển thị · Một phần (service scoring đang làm, FE mô phỏng bằng Zustand)
- Thương mại & nội dung: sản phẩm, đơn, SePay, video, thông báo · Xong
- Công khai: lịch, bảng đấu, kết quả · Xong

**6. Lựa chọn kiến trúc** – bảng so sánh A/B/C, cột C tô nhấn
- Tiêu chí: SEO trang công khai · Nghiệp vụ lớn chia 3 người · API dùng chung cho app/tablet · Bảo vệ nhiều lớp · Độ phức tạp
- Kết luận 1 dòng: "C: Next.js App Router + NestJS REST – đáp ứng cùng lúc SEO, chia module, API dùng chung"

**7. Kiến trúc tổng thể** – sơ đồ khối (vẽ lại, nhãn là chữ thật)
- Web Next.js · App React Native → API Gateway :3000 (CORS, JWKS, x-request-id, timeout 10s, Swagger)
- → identity :3001 (PostgreSQL, Redis) · competition :3002 (PostgreSQL, MongoDB) · commerce :3004 (PostgreSQL, Redis) · scoring :3003 (MongoDB, Redis – đang phát triển)
- Chú thích: "Mỗi service một kho dữ liệu, không truy vấn chéo"

**8. Luồng một request** – 6 bước dọc, ví dụ mở /btc/athletes
- 1 proxy.ts kiểm cookie + JWT + vai trò → sai thì /login?next=
- 2 AuthProvider khôi phục phiên, AthletesView gọi useAthletes()
- 3 TanStack Query → axios + Bearer; 401 thì refresh một lần
- 4 Gateway kiểm JWKS, xóa header x-user-* giả
- 5 Guard kiểm quyền ATHLETES_LIST (403) · ValidationPipe kiểm DTO (400)
- 6 Controller → Service → TypeORM → JSON, cache ở TanStack

**9. Cấu trúc mã và dữ liệu** – 2 nửa
- Trái: cây `features/<feature>/` → components · hooks.ts · model.ts · store.ts · index.ts (6 miền, 24 feature; chỉ import qua index.ts)
- Phải: bảng dữ liệu – identity: users, admins, roles, permissions · competition: events, categories, clubs, athletes, registrations, matches, slots (+ videos MongoDB) · commerce: products, variants, orders, payments, ipn_logs

**10. TypeScript và pattern React** – 2 cột
- TypeScript: strict cả FE/BE · cả FE chỉ 1 chỗ `any` (có chú thích) · generic `useApiMutation<V,R>`, `usePagination<T>`, `Tabs<T>` · type guard roles trong proxy.ts · `PermissionCode` dùng chung qua libs/contracts
- Pattern: `<Access perm hide>` ẩn nút/hiện 403 · HOC `withAccess(View, perm)` khai quyền 1 lần · Compound `<Tabs>/<Tabs.List>/<Tabs.Panel>`
- Đoạn code ngắn: `<Access perm="VIDEOS_CREATE" hide><Button>Thêm video</Button></Access>`

**11. Quản lý state** – bảng 3 dòng lớn
- Dữ liệu server → TanStack Query: cache, loading/error, retry, invalidate sau khi ghi
- State toàn cục → Zustand: phiên (axios đọc ngoài React), giải đang chọn, trạng thái sàn, toast, sidebar
- Ít đổi → Context + useMemo: khu đang mở, người dùng
- Dòng dưới: "Không chọn Redux: state toàn cục còn lại nhỏ, Zustand không cần Provider/slice/reducer"

**12. Xác thực** – sơ đồ token
- Access token JWT RS256 · 15 phút · mang roles, perms · kiểm bằng JWKS, không gọi identity mỗi request
- Refresh token cookie HttpOnly · 7 ngày · xoay vòng; dùng lại token cũ → thu hồi cả phiên
- FE: 401 → một lần refresh chung (refreshInFlight) → gửi lại; thất bại → /login?next=
- Chặn dò mật khẩu theo email + IP bằng Redis (429)

**13. Ma trận phân quyền** – bảng 6 vai trò × 6 chức năng (✓ / – / "theo quyền")
- Ví dụ dưới bảng: vai trò "Nhân viên đăng ký" có REGISTRATIONS_LIST, _CREATE, ATHLETES_LIST → thấy màn đăng ký, nút Duyệt bị ẩn, gọi thẳng API → 403

**14. Bảo vệ nhiều lớp** – SLIDE NHẤN (nền đỏ), sơ đồ 5 tầng chồng
- 1 proxy.ts (Next) – chặn route theo JWT + vai trò
- 2 `<Access>` – ẩn giao diện (không thay kiểm tra server)
- 3 API Gateway – kiểm chữ ký, xóa header giả
- 4 Guard service – mặc định chặn, route phải khai @Public/@UserRoute/@AdminRoute; quên khai → service không chạy
- 5 Service – lọc theo userId, kiểm lại quy tắc nghiệp vụ (409)

**15. Backend và API** – trái code DTO ngắn, phải bảng mã lỗi
- ValidationPipe toàn cục: whitelist, forbidNonWhitelisted, transform
- `CreateAthleteDto` (4 dòng) · DbIdPipe/ObjectIdPipe chặn id sai dạng
- Mã lỗi: 400 DTO sai · 401 token · 403 thiếu quyền · 404 không có · 409 nghiệp vụ · 429 dò mật khẩu · 503/504 service
- IErrorBody { statusCode, code, message, requestId, service } – GatewayExceptionFilter

**16. Render và SEO** – bảng Loại trang · Cách render · Lý do
- Công khai /lich-thi-dau, /bang-dau, /ket-qua · SSG + CSR dữ liệu · metadata cho SEO, dữ liệu đổi liên tục
- Nội bộ /btc, /admin, /headjudge · CSR sau proxy · riêng từng tài khoản, robots chặn
- Màn điểm, tablet · CSR · thời gian thực
- /login, 404, sitemap, robots · SSG / sinh lúc build
- Dòng dưới: 12 file loading/error/not-found · publicPageSeo ném lỗi nếu trang công khai thiếu SEO

**17. Hiệu năng và kiểm thử** – trái 4 số lớn Lighthouse, phải bảng test
- Lighthouse (09/12/2026, giả lập điện thoại): Performance 72 · Accessibility 100 · Best practices 100 · SEO 100
- Tối ưu: tách bundle theo route · dynamic import mock + modal nặng · useMemo có lý do · phân trang mọi bảng
- Test: BE 43 file ~273 case (Jest, chạy trong GitHub Actions) · Web 10 file (Vitest + RTL) · App 74 file (Jest)

**18. Giao diện** – lưới 4 ảnh chụp có chú thích
- Đăng nhập chọn khu · Dashboard BTC · Sơ đồ nhánh bốc thăm · Bảng điều khiển trọng tài chính

**19. Ứng dụng người hâm mộ** – 2–3 ảnh điện thoại + 3 ý
- React Native 0.87, TanStack Query, NativeWind
- Giải đấu, VĐV, video, cửa hàng, vé, nhiệm vụ, thông báo
- Dùng chung REST API với web – lý do chọn kiến trúc C

**20. Phân công** – bảng Thành viên · Phụ trách · % đóng góp
- Phạm Đức Anh · Gateway, identity, JWT/JWKS, khung FE (HTTP, proxy, AuthContext, đăng nhập, tài khoản/vai trò) · __%
- Tạ Đăng Quân · competition chuẩn bị giải, đăng ký, duyệt, cân; commerce · __%
- Lê Anh Tú · bốc thăm, lịch, trọng tài, kết quả; chấm điểm; trang công khai, SEO · __%

**21. Kết luận** – nền navy, 3 cột
- Đạt được: số hóa trọn vòng đời giải · kiến trúc C, 5 lớp bảo vệ · ~273 test BE · SEO 100
- Hạn chế: service scoring chưa xong · chưa có số Lighthouse "trước" · coverage FE còn thấp
- Hướng phát triển: chấm điểm thời gian thực (WebSocket) · ISR cho trang công khai · LoggingInterceptor dùng chung
- Cuối slide: "Cảm ơn thầy và các bạn – Hỏi đáp"

## Bước 4 – Sơ đồ và ảnh

Đã chốt: sơ đồ vẽ thẳng trên Canva · Claude tự chụp web + app + Lighthouse · slide 18 tách 18a (BTC) và 18b (trọng tài) → tổng 22 slide.

Ảnh báo cáo đã tách vào `docs/slide-assets/report-images/` (thứ tự theo báo cáo):
image1 logo bìa · image2 Hình 2.1 kiến trúc · image3 4.1 đăng nhập · image4 4.2 đăng nhập sai · image5 4.3 dashboard BTC · image6 4.4 danh sách giải · image7 4.5 hạng mục · image8 4.6 VĐV · image9 4.7 CLB · image10 4.8 đăng ký · image11 4.9 duyệt · image12 4.11 cân/khóa · image13 4.12 sơ đồ thi đấu · image14 4.14 xếp lịch · image15 4.16 bàn điều khiển trọng tài · image16 4.17 màn hiển thị điểm

Lưu ý: Hình 2.1 là sơ đồ **mục tiêu 800.000 người dùng** (RabbitMQ, ×3 bản, Cloud Storage…) – quá dày cho slide và khác hệ thống đang chạy. Slide 7 vẽ lại bản rút gọn; Hình 2.1 chỉ để dự phòng khi bị hỏi mở rộng.

### Sơ đồ cần vẽ (nhãn là chữ thật, sửa được trên Canva)

| Slide | Sơ đồ | Thành phần |
|---|---|---|
| 4 | Timeline 11 bước | 3 nhóm: Chuẩn bị (1–3) · Đăng ký (4–7) · Tổ chức & công bố (8–11) |
| 7 | Kiến trúc rút gọn | Web, App → Gateway → identity / competition / commerce / scoring → PostgreSQL / MongoDB / Redis |
| 8 | Luồng request | 6 ô dọc nối mũi tên, mỗi ô ghi mã lỗi trả ra (302 / 401 / 403 / 400) |
| 12 | Vòng đời token | Đăng nhập → access 15' + refresh cookie → 401 → refresh 1 lần → gửi lại / về /login |
| 14 | 5 lớp bảo vệ | 5 tầng chồng từ trình duyệt xuống DB, cạnh mỗi tầng: chặn gì |

### Ảnh chụp theo slide

| Slide | Ảnh |
|---|---|
| 1 | image1 logo + icon Jujitsu (`src/lib/dai-hoi-assets.ts`) |
| 5 | (không ảnh – bảng) |
| 18 | image3 đăng nhập · image5 dashboard BTC · image11 duyệt đăng ký · image13 sơ đồ thi đấu |
| 18 (tiếp, hoặc slide nền) | image15 bàn điều khiển trọng tài · image16 màn hiển thị điểm |
| 19 | `slide-assets/app/home.png` · `shop.png` · `vdv.png` (chụp 09/12 trên emulator Pixel 6a; `giai-dau.png` dự phòng, chỉ 1 giải) |
| 17 | `slide-assets/lighthouse/home-desktop.png` (ảnh báo cáo) + bản HTML/JSON cùng thư mục |

### Lighthouse đo lại 09/12/2026 (`next build` + `next start`, Lighthouse 12)

| Trang | Chế độ | Perf | A11y | Best | SEO | LCP | TBT |
|---|---|---|---|---|---|---|---|
| `/` | Desktop | **96** | 100 | 100 | 100 | 1,3 s | 90 ms |
| `/` | Mobile (CPU chậm 4×) | 60 | 100 | 100 | 100 | 4,3 s | 1,23 s |
| `/lich-thi-dau` | Mobile | 46 | 96 | 96 | 100 | 5,4 s | 6,57 s |

Mobile đo lúc máy đang chạy emulator nên thấp hơn số 72 trong `docs/hieu-nang.md`. Slide 17 đề xuất dùng số desktop + ghi rõ "desktop"; giữ số mobile để trả lời nếu bị hỏi.

## Điểm lệch giữa báo cáo và code hiện tại (cần chốt)

- Báo cáo ghi "FE chưa có test" nhưng web đã có 10 file test (`Access.test.tsx`, `ui.test.tsx`, `guards.test.ts`…). Slide nên ghi số hiện tại.
- Lighthouse: chỉ có số "sau" (72/100/100/100, ngày 09/12/2026), chưa có số "trước" và chưa có Profiler – đề yêu cầu trước/sau.
- App React Native (fan: tournaments, athletes, videos, shop, tickets, missions…, 74 file test) gần như không có trong báo cáo.
- Báo cáo còn ghi chú nháp: "[Nhóm đối chiếu lại bảng trên…]", "[Nếu giảng viên yêu cầu trang đăng ký…]", Kết luận nhắc "Chương 6" nhưng không có Chương 6.
- Bảng phân công chưa có % đóng góp (đề mục g yêu cầu).
- Báo cáo bảng 3.6 ghi trang công khai là "SSG + CSR dữ liệu", nhưng `next build` hiện báo `/lich-thi-dau`, `/ket-qua` là ƒ (render theo yêu cầu – SSR). Slide 16 cần ghi đúng theo code.
- App fan: thẻ Shop đang có sản phẩm "Đai đen test ảnh" (dữ liệu thử) – nên xóa trước khi demo/chụp lại.
