# Báo cáo bài tập lớn cuối kỳ — ViJJ

**Học viện Công nghệ Bưu chính Viễn thông · Viện Khoa học Kỹ thuật Bưu điện**  
**Học phần:** Lập trình Web nâng cao  
**Đề tài:** Xây dựng nền tảng quản lý và chấm điểm giải đấu Jujitsu ViJJ  
**Giảng viên hướng dẫn:** ThS. Ngô Văn Nhận  
**Mã nhóm:** ……  
**Thành viên:** Phạm Đức Anh (B23DCCC014), Tạ Đăng Quân (B23DCCC137), Lê Anh Tú (B23DCCC169)

**Mã nguồn:** [Frontend — BaseWeb-Jujitsu](https://github.com/anhpd05/BaseWeb-Jujitsu) · [Backend — BE-Jujitsu](https://github.com/anhpd05/BE-Jujitsu)  
**Triển khai:** [Web](https://anhpddev.com) · [Swagger API](https://api.anhpddev.com/api/docs)

**Tài liệu kèm theo:** [Yêu cầu kỹ thuật và cách đáp ứng](yeu-cau-ky-thuat.md) · [Kiểm thử và hiệu năng (Lighthouse)](kiem-thu-va-hieu-nang.md)

## Mục lục

1. [Đề tài, người dùng và chức năng](#de-tai)
2. [Kiến trúc, cấu trúc thư mục và cơ sở dữ liệu](#kien-truc)
3. [Ma trận phân quyền và các lớp bảo vệ](#phan-quyen)
4. [Các lựa chọn kỹ thuật](#lua-chon-ky-thuat)
5. [Minh chứng hiệu năng và kiểm thử](#minh-chung)
6. [Ảnh giao diện](#giao-dien)
7. [Phân công và đóng góp](#phan-cong)
8. [Kết luận](#ket-luan)

<a name="de-tai"></a>

## 1. Đề tài, người dùng và chức năng

### 1.1. Bài toán

ViJJ là nền tảng số cho giải đấu Jujitsu, gồm hai mảng trên cùng một hệ thống:

- **Vận hành giải đấu (B2B):** ban tổ chức quản lý giải từ hồ sơ vận động viên (VĐV), đăng ký, cân, bốc thăm, xếp lịch, phân công trọng tài tới chấm điểm tại sân và công bố kết quả; có thêm nhánh giải chuyên nghiệp (PRO) với event, võ sĩ và bảng xếp hạng.
- **Hệ sinh thái người hâm mộ (B2C):** trang công khai, app người hâm mộ, thông báo đẩy, video, nhiệm vụ nhận Xu và cửa hàng bán đồ thanh toán qua SePay.

Hệ thống thay cho cách làm thủ công (Excel, Zalo, sổ giấy, chấm điểm trên giấy), tránh nhập lại cùng một dữ liệu nhiều lần, kiểm soát được ai được làm gì và cho khán giả một kênh chính thức để xem lịch, bảng đấu, kết quả.

### 1.2. Người dùng và vai trò

*Bảng 1. Nhóm người dùng và nhiệm vụ.*

| Nhóm | Khu sử dụng | Nhiệm vụ |
| --- | --- | --- |
| Khách | Trang công khai | Xem trang chủ, trang giải, lịch thi đấu, bảng đấu, kết quả, không cần đăng nhập. |
| Người hâm mộ (`FAN`) | `/dang-ky`, app người hâm mộ | Đăng ký, đăng nhập; làm nhiệm vụ nhận Xu; giỏ hàng, đặt hàng, thanh toán SePay; nhận thông báo đẩy, xem video. |
| Nhân viên BTC (`ADMIN`, `STAFF`, vai trò tùy chỉnh) | `/btc`, `/admin` | Tổ chức giải và vận hành thi đấu; quản lý nội dung, PRO, cửa hàng theo đúng quyền được gán. |
| Trọng tài chính (`HEAD_REFEREE`) | `/headjudge` | Điều hành trận tại sàn: đồng hồ, duyệt giám định, duyệt phiếu chấm, chốt hiệp, ghi kết quả, điều khiển màn chiếu. |
| Giám định | `/judge` (tablet) | Ghép tablet với sàn bằng PIN, chấm điểm từng hiệp. |
| Quản trị hệ thống (`SUPER_ADMIN`) | `/admin` | Toàn quyền; quản lý tài khoản nội bộ, người dùng, vai trò và quyền. |

### 1.3. Danh sách chức năng

Web có **66 trang** (route trong [`src/app`](../src/app)), backend có **6 service** NestJS với hơn 180 endpoint REST và kênh Socket.IO tại sân. Toàn bộ chức năng dưới đây đã hoàn thành.

*Bảng 2. Khu Ban tổ chức — tổ chức giải (`/btc`).*

| Màn | Chức năng |
| --- | --- |
| Dashboard | Tổng quan giải đang làm việc: số VĐV, hồ sơ chờ duyệt, hạng mục đã khóa, trận hôm nay, việc cần xử lý. |
| Giải đấu | Tạo, sửa, xóa giải; thời gian, địa điểm, mốc mở/đóng đăng ký; kết thúc giải; ẩn khỏi trang công khai; xuất sơ đồ thi đấu ra file. |
| Hạng cân & nội dung | Quản lý loại hình (discipline); tạo hạng mục hàng loạt theo giới tính × nhóm tuổi × hạng cân; sửa, xóa hạng mục. |
| Câu lạc bộ | Thêm, sửa, xóa CLB/đoàn (tên, viết tắt, tỉnh thành). |
| Vận động viên | Danh sách có tìm kiếm, lọc, phân trang; tạo, sửa, xóa hồ sơ (CCCD, ngày sinh, giới tính, cân nặng, CLB); hồ sơ VĐV công khai cho app. |
| Nhập đăng ký | BTC nhập thay CLB: đăng ký cá nhân và đồng đội theo từng đơn vị; kiểm VĐV khớp giới tính, tuổi, hạng cân. |
| Xác nhận đăng ký | Duyệt, từ chối, truất quyền, duyệt tất cả; sửa thông tin chụp lại (snapshot) của hồ sơ. |
| Khóa danh sách | Khóa, mở khóa từng hạng mục; hạng mục đã khóa không nhận thêm đăng ký (`409`). |
| Sơ đồ thi đấu | Cấu hình thể thức (loại trực tiếp, vòng tròn, tránh cùng CLB gặp sớm); bốc thăm, bốc lại; chỉnh vị trí slot, đổi góc xanh/đỏ; xác nhận bản nháp; công bố sơ đồ. |

*Bảng 3. Khu Ban tổ chức — vận hành thi đấu (`/btc`).*

| Màn | Chức năng |
| --- | --- |
| Lịch thi đấu | Xếp trận vào sàn theo ngày, đánh số trận, cảnh báo xung đột; xem trước màn khán giả; công bố lịch. |
| Cân võ sĩ | Danh sách cân theo ngày thi đấu, ghi cân nặng từng VĐV, chốt kết quả cân. |
| Trận đấu | Danh sách trận theo giải, lọc theo ngày/sàn; xem chi tiết, ghi và sửa kết quả; người thắng tự vào vòng sau. |
| Hồ sơ trọng tài | Danh mục trọng tài (cấp bậc, đơn vị, liên hệ); xem chi tiết hồ sơ. |
| Trọng tài của giải | Mời trọng tài vào giải, gợi ý ứng viên, nhận theo đơn vị, sửa, gỡ. |
| Phân công | Phân công trọng tài theo sàn và ngày: danh sách tổ trọng tài, xếp ghế, tạo đề xuất tự động, duyệt đề xuất, chốt phân công chính thức. |
| Kết quả | Bục trao giải từng hạng mục, chỉnh huy chương, tổng sắp huy chương theo đoàn. |

*Bảng 4. Khu Admin CMS (`/admin`).*

| Nhóm | Màn | Chức năng |
| --- | --- | --- |
| Tổng quan | Tổng quan hệ thống | Số liệu chung của nền tảng. |
| Trọng tài | Hồ sơ trọng tài | Tạo, sửa, xóa, xem hồ sơ trọng tài dùng chung cho mọi giải. |
| Nội dung | Video | Dán link YouTube, hệ thống tự lấy tiêu đề, ảnh, thời lượng; gắn video với giải, trận, VĐV; sửa, xóa. |
| Nội dung | Thông báo | Soạn thông báo theo giải, sửa, xóa; **gửi thông báo đẩy** tới app qua Firebase Cloud Messaging, ghi trạng thái gửi. |
| Nội dung | Nhiệm vụ & Xu | Tạo nhiệm vụ ngày/tuần (đăng nhập, đọc luật, xem video, mua hàng), số Xu thưởng; sửa, xóa; xem ví Xu của người dùng. |
| PRO | Hệ thống giải | Quản lý league của giải chuyên nghiệp. |
| PRO | Event PRO | Event đơn ngày với thẻ đấu (fight card): thêm, xóa, đổi thứ tự trận; ghi kết quả (người thắng, cách thắng). |
| PRO | Võ sĩ PRO | Hồ sơ võ sĩ chuyên nghiệp: thêm, sửa, xóa. |
| PRO | Xếp hạng | Bảng xếp hạng theo hạng cân, quy tắc tính điểm; tính lại từ kết quả, sửa/thêm/xóa dòng, công bố. |
| Cửa hàng | Sản phẩm | Sản phẩm và biến thể (size, màu, giá, tồn kho), ảnh; tạo, sửa, ẩn, xóa. |
| Cửa hàng | Đơn hàng | Danh sách, chi tiết đơn; duyệt, giao hàng, báo đã giao, hoàn tất, hủy; hoàn tiền. |
| Hệ thống | Tài khoản nội bộ | Tạo, sửa, khóa tài khoản nội bộ, gán vai trò. |
| Hệ thống | Vai trò & quyền | Tạo, sửa, xóa vai trò; tick từng quyền (mỗi quyền là một endpoint). |

*Bảng 5. Khu trọng tài và giám định (`/headjudge`, `/judge`).*

| Màn | Chức năng |
| --- | --- |
| Chọn giải & sàn | Trọng tài chính chọn giải, ngày, sàn đang điều hành; nhận gói dữ liệu ngày thi đấu. |
| Bàn điều khiển | Mở trận; đồng hồ hiệp (bắt đầu, tạm dừng, đặt lại, chỉnh giây, đặt thời lượng); duyệt, từ chối, gỡ giám định; duyệt, sửa, mở lại phiếu chấm; xác nhận hiệp; hiệp phụ; ghi kết quả trận. |
| Giám sát | Theo dõi trạng thái các sàn. |
| Trình chiếu 1, 2, Đồng hồ | Màn hiển thị điểm, tên VĐV, đồng hồ cho khán giả tại sân, cập nhật thời gian thực. |
| Tablet, Observer | Màn tablet cho bàn và màn quan sát. |
| Giám định: đăng nhập bàn, ghép PIN, bảng chấm | Giám định nhập PIN ghép với sàn, chờ trọng tài duyệt, chấm điểm và gửi phiếu từng hiệp. |

*Bảng 6. Trang công khai và app người hâm mộ.*

| Phần | Chức năng |
| --- | --- |
| Trang chủ, trang giải | Giới thiệu giải đang diễn ra, danh sách giải công khai, trang riêng từng giải (SEO). |
| Lịch thi đấu | Lịch theo ngày và sàn, trận đang đấu, tự cuộn, tự làm mới; dùng được trên điện thoại. |
| Bảng đấu, kết quả | Sơ đồ nhánh đã công bố của từng hạng mục; bục trao giải và tổng sắp huy chương. |
| Tài khoản fan | Đăng ký, đăng nhập, hồ sơ cá nhân (`/me`). |
| Nhiệm vụ & Xu | Danh sách nhiệm vụ, báo tiến độ, nhận thưởng, ví Xu, chuỗi đăng nhập liên tiếp. |
| Cửa hàng | Xem sản phẩm, giỏ hàng, đặt hàng, thanh toán SePay (VietQR), theo dõi, hủy và xác nhận nhận hàng. |
| Nội dung | Thông báo đẩy theo giải, video, hồ sơ VĐV công khai. |

### 1.4. Các nghiệp vụ khó

| Nghiệp vụ | Cách làm |
| --- | --- |
| Vòng đời giải nhiều trạng thái | Đăng ký `PENDING → CONFIRMED / REJECTED / DISQUALIFIED`; hạng mục khóa mới được bốc thăm; sơ đồ nháp → công bố; lịch nháp → công bố. Bước sai thứ tự trả `409`. |
| Sinh sơ đồ và xếp lịch | Hàm thuần sinh nhánh loại trực tiếp/vòng tròn, tránh cùng CLB gặp sớm, đánh số trận, xếp trận vào sàn theo ngày. |
| Thanh toán SePay | Đơn `PENDING_PAYMENT` giữ hàng 15 phút → IPN SePay (kiểm `x-secret-key`, ghi nhật ký IPN để không xử lý trùng) → `PAID` → `APPROVED` → `SHIPPING` → `DELIVERED` → `COMPLETED`; hủy đơn đã trả → `REFUND_PENDING` → `REFUNDED`; job tự hủy đơn quá hạn và trả lại kho. |
| Chấm điểm tại sân | `scoring-venue` chạy trên laptop trong LAN, Redis ghi AOF nên mất điện không mất trận; Socket.IO tới bàn, tablet, màn chiếu; outbox đồng bộ lên `scoring` khi có mạng; `scoring` báo “trận đã xong” sang `competition` qua RabbitMQ. |
| Phân quyền theo mã quyền | Mỗi endpoint quản trị gắn một mã quyền; service không chạy nếu có route admin chưa khai quyền. |
| Refresh token xoay vòng | Mỗi lần làm mới cấp token mới; dùng lại token cũ thì thu hồi cả phiên (phát hiện token bị đánh cắp). |

**Đối chiếu điều kiện đề tài tự chọn (mục 4 của đề):**

| Điều kiện | Đề tài ViJJ |
| --- | --- |
| Đủ 8 nhóm yêu cầu chung | Đạt, đối chiếu ở [yeu-cau-ky-thuat.md](yeu-cau-ky-thuat.md). |
| ≥ 3 vai trò (tính cả khách) | 6 nhóm người dùng (Bảng 1). |
| ≥ 5 thực thể có quan hệ | Hơn 30 entity; phần lõi thi đấu có 11 bảng liên kết khóa ngoại (Hình 5). |
| Nghiệp vụ khó ngoài CRUD | 6 nghiệp vụ ở mục 1.4. |
| Được giảng viên duyệt | Đã duyệt đề xuất. |

<a name="kien-truc"></a>

## 2. Kiến trúc, cấu trúc thư mục và cơ sở dữ liệu

### 2.1. Kiến trúc

Nhóm chọn **kiến trúc C: Next.js App Router + NestJS REST API**, xác thực bằng JWT do service identity cấp. Lý do: trang công khai cần SEO (Next.js dựng HTML sẵn); nghiệp vụ lớn cần chia module cho 3 người (NestJS Module – Controller – Service); và cùng một REST API phải phục vụ web, app người hâm mộ và thiết bị chấm điểm.

![Sơ đồ khối theo lớp của kiến trúc ViJJ](bao-cao-images/hinh-03-tong-quan.png)

*Hình 1. Sơ đồ khối theo lớp: người dùng → cổng vào → lớp ứng dụng → lớp dữ liệu, cùng hệ thống ngoài (SePay, Cloud Storage) và mạng tại sân.*

![Sơ đồ triển khai ViJJ](bao-cao-images/hinh-01-kien-truc-demo.png)

*Hình 2. Sơ đồ triển khai: gateway, các service, kho dữ liệu, mạng LAN tại sân, SePay.*

![Phân rã lớp ứng dụng](bao-cao-images/hinh-04-phan-ra-ung-dung.png)

*Hình 3. Phân rã lớp ứng dụng: API Gateway và các service nghiệp vụ.*

*Bảng 7. Thành phần backend.*

| Thành phần | Trách nhiệm | Lưu trữ |
| --- | --- | --- |
| gateway | Điểm vào duy nhất: CORS, kiểm JWT bằng JWKS, sinh `x-request-id`, chuyển `/api/<service>/**`, cắt request quá 10 giây, Swagger chung. | — |
| identity | Tài khoản fan và nội bộ, vai trò, quyền, cấp JWT RS256, JWKS, phiên, chặn dò mật khẩu, nhiệm vụ và Xu. | PostgreSQL, Redis |
| competition | Giải, hạng mục, CLB, VĐV, đăng ký, cân, sơ đồ, lịch, trận, kết quả, trọng tài, PRO, thông báo, video. | PostgreSQL, MongoDB, Redis |
| commerce | Sản phẩm, giỏ hàng, đơn hàng, thanh toán SePay, hoàn tiền. | PostgreSQL, Redis |
| scoring | Gói ngày thi đấu cho sân, lưu và tra cứu phiếu chấm. | MongoDB |
| scoring-venue | Chạy trên laptop tại sân: trạng thái trận, đồng hồ, phiếu chấm thời gian thực (Socket.IO), outbox đồng bộ. | Redis cục bộ |

Các service gọi nhau qua TCP (ví dụ `scoring` gọi `competition` để mở trận) và RabbitMQ (sự kiện trận đã xong).

![Mạng tại sân](bao-cao-images/hinh-06-mang-san.png)

*Hình 4. Mạng tại sân: tablet → router → laptop sân → Internet → gateway.*

### 2.2. Cấu trúc thư mục

- **Frontend:** [`src/app`](../src/app) chứa route và layout; [`src/features`](../src/features) chia theo nghiệp vụ (identity, competition, commerce, scoring, public-site…), mỗi feature có `components/`, `hooks.ts`, `model.ts`, `index.ts`; [`src/api`](../src/api) chứa hàm gọi REST theo service; [`src/store`](../src/store), [`src/context`](../src/context), [`src/lib`](../src/lib) chứa phần dùng chung; [`src/proxy.ts`](../src/proxy.ts) chặn route ở server.
- **Backend (Nx monorepo):** `apps/<service>/src/features/<feature>` gồm `*.module.ts`, `*.controller.ts`, `*.service.ts`, `dto/`, `entities/` và test `*.spec.ts`; `libs/` chứa contract, guard, interceptor, cấu hình dùng chung.

### 2.3. Cơ sở dữ liệu

PostgreSQL + TypeORM (có migration) cho dữ liệu cần ràng buộc quan hệ; MongoDB + Mongoose cho phiếu chấm, thông báo, video; Redis cho phiên, chặn dò mật khẩu, giỏ hàng và trạng thái trận tại sân. Mỗi service chỉ đọc, ghi kho dữ liệu của mình.

![Kho dữ liệu riêng của từng service](bao-cao-images/hinh-05-du-lieu.png)

*Hình 5. Kho dữ liệu riêng của từng service.*

![ERD phần thi đấu](bao-cao-images/erd-competition.png)

*Hình 6. Sơ đồ quan hệ dữ liệu phần thi đấu (competition).*

![ERD tài khoản và phân quyền](bao-cao-images/erd-identity.png)

*Hình 7. Sơ đồ quan hệ dữ liệu tài khoản và phân quyền (identity).*

Ngoài hai sơ đồ trên: identity còn có `missions`, `user_missions`, `coin_transactions`, `login_streaks`; competition có nhánh PRO (`pro_leagues`, `pro_events`, `pro_bouts`, `pro_fighters`, `pro_rank_tables`, `pro_rank_rows`); commerce có `products`, `product_variants`, `shop_orders`, `shop_order_items`, `payments`, `payment_ipn_logs`.

<a name="phan-quyen"></a>

## 3. Ma trận phân quyền và các lớp bảo vệ

*Bảng 8. Ma trận phân quyền. “Theo quyền” nghĩa là backend kiểm mã quyền gắn với route.*

| Tác vụ | Khách | Người hâm mộ | Nhân viên BTC | Trọng tài chính | Giám định | `SUPER_ADMIN` |
| --- | --- | --- | --- | --- | --- | --- |
| Xem trang công khai | Có | Có | Có | Có | Có | Có |
| Đăng ký tài khoản fan | Có | — | — | — | — | — |
| Nhiệm vụ, ví Xu, giỏ hàng, đặt và thanh toán đơn của mình | — | Có | — | — | — | — |
| Tổ chức giải: giải, CLB, VĐV, đăng ký, sơ đồ, lịch, cân | — | — | Theo quyền | Theo quyền | — | Có |
| Trọng tài, phân công, kết quả | — | — | Theo quyền | Theo quyền | — | Có |
| Video, thông báo, nhiệm vụ | — | — | Theo quyền | — | — | Có |
| PRO: event, võ sĩ, xếp hạng | — | — | Theo quyền | — | — | Có |
| Sản phẩm, đơn hàng, hoàn tiền | — | — | Theo quyền | — | — | Có |
| Điều hành sàn | — | — | — | Có | — | Có |
| Chấm điểm trên tablet | — | — | — | — | Có (PIN) | — |
| Tài khoản nội bộ, vai trò, quyền | — | — | — | — | — | Có |

Quyền là danh mục đóng `ALL_PERMISSIONS` (`libs/contracts`), mỗi quyền gắn với đúng một endpoint. `SUPER_ADMIN` tạo vai trò và tick quyền trên giao diện, không phải sửa mã nguồn.

![Luồng xác thực](bao-cao-images/hinh-07-xac-thuc.png)

*Hình 8. Luồng đăng nhập, kiểm JWT tại gateway và service, làm mới token.*

**Bảo vệ nhiều lớp:**

1. **Route ở FE:** [`src/proxy.ts`](../src/proxy.ts) chặn `/btc`, `/admin`, `/headjudge` khi thiếu phiên, sai chữ ký JWT (kiểm qua JWKS) hoặc sai vai trò, chuyển về `/login?next=…`.
2. **Giao diện:** [`Access`](../src/components/layout/Access.tsx) và HOC `withAccess` ẩn nút hoặc hiện màn 403 khi thiếu quyền.
3. **API Gateway:** kiểm chữ ký JWT ở mọi request có `Authorization`, xóa header `x-user-*` do client tự gửi.
4. **Guard của service:** `AccessTokenGuard` mặc định chặn mọi route; route phải khai `@Public()`, `@UserRoute()` hoặc `@AdminRoute('<mã quyền>')`, thiếu quyền trả `403`.
5. **Tầng xử lý dữ liệu:** service kiểm lại quyền sở hữu và quy tắc nghiệp vụ, ví dụ `OrdersService.getMyOrder(userId, code)` chỉ tìm đơn của chính người gọi; đăng ký vào hạng mục đã khóa trả `409`.

<a name="lua-chon-ky-thuat"></a>

## 4. Các lựa chọn kỹ thuật

**TypeScript.** FE và BE bật `strict: true`; chỗ `any` duy nhất trong FE nằm ở lớp HTTP giả và có chú thích lý do. Generic tự viết: [`useApiMutation<V, R>`](../src/lib/query.ts), [`usePagination<T>`](../src/components/ui/Pager.tsx), `Tabs<T extends string>`, `withAccess<P>`. Utility type dùng rộng rãi (`Record`, `Partial`, `Pick`, `Omit`, `Exclude`…). Type guard: `isDefined`, `isNonEmptyString` trong [`src/lib/guards.ts`](../src/lib/guards.ts). Kiểu dùng chung giữa các tầng: FE dùng chung kiểu cho API, store và component; BE dùng chung `libs/contracts` (danh mục quyền, thân lỗi `IErrorBody`) cho gateway và mọi service.

**Pattern React.** Dùng cả ba pattern đề gợi ý. **HOC** `withAccess` ([`withAccess.tsx`](../src/components/layout/withAccess.tsx)): kiểm quyền giống hệt nhau ở mọi màn quản trị, nên bọc một lần ở chỗ export; màn bên trong không phải biết về quyền. **Render Props** `<Access perm>{(allowed) => …}</Access>` ([`Access.tsx`](../src/components/layout/Access.tsx)) cho nút cần biết có quyền để vô hiệu hóa thay vì ẩn. **Compound Component** `Card.Header` / `Card.Body` / `Card.Footer` ([`Card.tsx`](../src/components/ui/Card.tsx)). Hai custom hook generic: `useApiMutation` gom toast thành công/lỗi và làm mới cache cho mọi thao tác ghi; `usePagination` phân trang mọi danh sách và tự về trang đầu khi bộ lọc đổi.

**Quản lý state.** TanStack Query quản lý dữ liệu từ server (cache, loading/error, làm mới sau khi ghi). **Zustand** giữ state toàn cục: phiên đăng nhập, giải đang làm việc, trạng thái trận trên sàn, sidebar, toast. Chọn Zustand thay Redux Toolkit vì phần state toàn cục còn lại nhỏ, và axios, socket cần đọc/ghi state ngoài React qua `getState()`/`setState()` mà không cần Provider, slice, thunk. **React Context** ([`AuthContext`](../src/context/AuthContext.tsx)) cho thông tin ít thay đổi (người dùng, khu đang mở), giá trị bọc `useMemo`.

**Backend và API.** Mỗi feature là một NestJS module; controller chỉ nhận request, service xử lý, repository được tiêm qua DI. DTO + `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) kiểm đầu vào ở server. Mã lỗi đúng chuẩn: `400` sai DTO, `401` thiếu hoặc sai token, `403` thiếu quyền, `404` không có bản ghi, `409` vi phạm quy tắc nghiệp vụ. Mọi lỗi trả cùng định dạng `IErrorBody` (`statusCode`, `code`, `message`, `requestId`, `service`). **Interceptor:** `TimeoutInterceptor` cắt request quá hạn. **Exception Filter:** `ServiceExceptionFilter` và `GatewayExceptionFilter` đưa mọi lỗi về `IErrorBody`. Swagger tự sinh từ DTO tại `/api/docs`.

**Chấm điểm thời gian thực.** Luồng mở trận, chấm điểm và chốt kết quả:

![Luồng mở trận](bao-cao-images/hinh-08-luong-1a-mo-tran.png)

*Hình 9. Mở trận: laptop sân → gateway → scoring → competition.*

![Luồng chấm điểm trực tiếp](bao-cao-images/hinh-09-luong-1b-cham-diem.png)

*Hình 10. Chấm điểm trực tiếp qua Socket.IO tại sân.*

![Luồng chốt kết quả](bao-cao-images/hinh-10-luong-1c-chot-ket-qua.png)

*Hình 11. Chốt kết quả: outbox đồng bộ lên scoring, sự kiện trận xong sang competition.*

*Bảng 9. Chiến lược render theo loại trang.*

| Trang | Chiến lược | Lý do |
| --- | --- | --- |
| [`/`](../src/app/page.tsx), [`/giai/[eventId]`](../src/app/giai/%5BeventId%5D/page.tsx) | ISR, `revalidate = 60`; trang giải có `generateStaticParams`. | Nội dung ít đổi, cần SEO; trang dựng sẵn và tự làm mới mỗi phút. |
| [`/lich-thi-dau`](../src/app/lich-thi-dau/page.tsx), [`/bang-dau`](../src/app/bang-dau/page.tsx), [`/ket-qua`](../src/app/ket-qua/page.tsx) | SSR theo `searchParams`, prefetch trên server rồi hydrate; client làm mới định kỳ. | HTML đầu đã có dữ liệu đúng giải cho máy tìm kiếm; trong ngày thi đấu dữ liệu đổi liên tục. |
| Khu BTC, Admin, trọng tài, giám định | CSR sau lớp proxy; màn sân nhận dữ liệu qua socket. | Dữ liệu riêng từng tài khoản, nhiều tương tác, không cần index. |
| `/login`, `/dang-ky` | Tĩnh (SSG). | Nội dung cố định. |

**SEO và trang lỗi:** Metadata API qua [`publicPageMetadata`](../src/lib/seo.ts) (title, description, canonical, Open Graph), JSON-LD WebSite, [`sitemap.ts`](../src/app/sitemap.ts), [`robots.ts`](../src/app/robots.ts); [`loading.tsx`](../src/app/loading.tsx), [`error.tsx`](../src/app/error.tsx) ở gốc và từng khu, [`not-found.tsx`](../src/app/not-found.tsx).

<a name="minh-chung"></a>

## 5. Minh chứng hiệu năng và kiểm thử

Chi tiết, ảnh chụp báo cáo Lighthouse và ảnh chụp terminal khi chạy test ở file riêng: **[kiem-thu-va-hieu-nang.md](kiem-thu-va-hieu-nang.md)**. Tóm tắt:

| Hạng mục | Kết quả |
| --- | --- |
| Lighthouse `/lich-thi-dau` (điện thoại) | Performance **46 → 71**, LCP **6,6 s → 1,2 s**, CLS 0, SEO 100 |
| Lighthouse trang chủ | Điện thoại 75 → **96**; máy tính **96** / 100 / 100 / 100 |
| Test frontend (Vitest + RTL) | **86/86** test qua, 17 file |
| Coverage frontend | Statements **62,21%**, Lines **63,32%**, Functions **54,84%** (ngưỡng 50%) |
| Test backend (Jest) | **592/592** test qua, 65 suite, 15 project |

| Trước tối ưu | Sau tối ưu |
| --- | --- |
| <img src="slide-assets/lighthouse/lich-thi-dau-truoc.png" alt="Lighthouse trước tối ưu, Performance 46" width="420"> | <img src="slide-assets/lighthouse/lich-thi-dau-sau.png" alt="Lighthouse sau tối ưu, Performance 71" width="420"> |

*Hình 12. Lighthouse điện thoại của `/lich-thi-dau` trước và sau tối ưu.*

Đối chiếu đủ 8 nhóm yêu cầu kỹ thuật của đề, từng tiêu chí kèm đường dẫn file: **[yeu-cau-ky-thuat.md](yeu-cau-ky-thuat.md)** — cả 8 nhóm **Đạt**.

<a name="giao-dien"></a>

## 6. Ảnh giao diện

Ảnh web chụp trên nhánh `feat/scoring-dot-4-venue`. Các màn theo giải sử dụng dữ liệu môn Jujitsu của Đại hội Thể thao toàn quốc lần thứ X.

| Đăng nhập nội bộ | Đăng ký người hâm mộ |
| --- | --- |
| <img src="bao-cao-images/giao-dien/login.png" alt="Đăng nhập nội bộ trên điện thoại" width="300"> | <img src="bao-cao-images/giao-dien/dang-ky-mobile.png" alt="Đăng ký tài khoản người hâm mộ trên điện thoại" width="300"> |

*Hình 13. Đăng nhập và đăng ký trên điện thoại.*

| Dashboard giải | Quản lý giải |
| --- | --- |
| ![Dashboard ban tổ chức](bao-cao-images/giao-dien/btc-dashboard.png) | ![Quản lý giải đấu](bao-cao-images/giao-dien/btc-giai-dau.png) |
| **Hạng cân & nội dung** | **Vận động viên** |
| ![Hạng cân và nội dung](bao-cao-images/giao-dien/btc-hang-can.png) | ![Vận động viên Đoàn Hà Nội](bao-cao-images/giao-dien/btc-vdv.png) |
| **Câu lạc bộ** | **Nhập đăng ký** |
| ![Câu lạc bộ](bao-cao-images/giao-dien/btc-clb.png) | ![Đăng ký thi đấu của Đoàn Hà Nội](bao-cao-images/giao-dien/btc-nhap-dang-ky.png) |
| **Xác nhận đăng ký** | **Khóa danh sách** |
| ![Xác nhận đăng ký](bao-cao-images/giao-dien/btc-xac-nhan-dk.png) | ![Khóa danh sách](bao-cao-images/giao-dien/btc-khoa-danh-sach.png) |
| **Danh sách sơ đồ** | **Chi tiết sơ đồ** |
| ![Sơ đồ thi đấu](bao-cao-images/giao-dien/btc-so-do.png) | ![Sơ đồ Jiu-Jitsu Gi Nam 62kg](bao-cao-images/giao-dien/btc-so-do-chi-tiet.png) |
| **Lịch thi đấu** | **Cân võ sĩ** |
| ![Xếp lịch thi đấu](bao-cao-images/giao-dien/btc-lich.png) | ![Danh sách cân theo ngày](bao-cao-images/giao-dien/btc-can.png) |
| **Kết quả từng trận** | **Trọng tài của giải** |
| ![Danh sách trận đã kết thúc](bao-cao-images/giao-dien/btc-tran-dau.png) | ![Trọng tài của giải](bao-cao-images/giao-dien/btc-tt-cua-giai.png) |
| **Hồ sơ trọng tài** | |
| ![Hồ sơ trọng tài](bao-cao-images/giao-dien/btc-ho-so-tt.png) | |

*Hình 14. Khu Ban tổ chức.*

| Chọn sàn | Bàn điều khiển trọng tài chính |
| --- | --- |
| ![Chọn sàn tại Đại hội](bao-cao-images/giao-dien/tt-chon-san.png) | ![Bàn điều khiển trọng tài chính](bao-cao-images/giao-dien/tt-ban-dieu-khien.png) |
| **Ghép thiết bị giám định** | **Bảng nhập điểm giám định** |
| ![Màn ghép bằng PIN](bao-cao-images/giao-dien/gd-ghep-cap.png) | ![Giám định nhập phiếu điểm](bao-cao-images/giao-dien/gd-cham-diem.png) |
| **Duyệt phiếu** | **Giám sát** |
| ![Duyệt phiếu điểm hiệp](bao-cao-images/giao-dien/tt-duyet-phieu.png) | ![Giám sát phiếu đã duyệt](bao-cao-images/giao-dien/tt-giam-sat.png) |
| **Trình chiếu 1** | **Trình chiếu 2** |
| ![Trình chiếu điểm tại sân](bao-cao-images/giao-dien/tt-trinh-chieu-1.png) | ![Trình chiếu theo hiệp và giám định](bao-cao-images/giao-dien/tt-trinh-chieu-2.png) |
| **Đồng hồ** | **Tablet điều khiển đồng hồ** |
| ![Màn đồng hồ tại sân](bao-cao-images/giao-dien/tt-dong-ho.png) | ![Tablet điều khiển đồng hồ](bao-cao-images/giao-dien/tt-tablet.png) |
| **Observer** | |
| ![Observer theo dõi điểm hai góc](bao-cao-images/giao-dien/tt-observer.png) | |

*Hình 15. Diễn tập chấm trận Fighting Nam 62kg từ gói ngày của Đại hội trên venue riêng; điểm diễn tập không ghi về cloud.*

| Trang chủ công khai | Trang chi tiết giải |
| --- | --- |
| ![Trang chủ công khai](bao-cao-images/giao-dien/pub-trang-chu.png) | ![Trang chi tiết giải Đại hội](bao-cao-images/giao-dien/pub-giai.png) |
| **Lịch thi đấu trên máy tính** | **Lịch thi đấu trên điện thoại** |
| ![Lịch thi đấu Đại hội trên máy tính](bao-cao-images/giao-dien/pub-lich-thi-dau.png) | <img src="bao-cao-images/giao-dien/pub-lich-thi-dau-mobile.png" alt="Lịch thi đấu Đại hội trên điện thoại" width="300"> |

*Hình 16. Trang công khai và lịch thi đấu Đại hội.*

| Tổng quan hệ thống | Hồ sơ trọng tài |
| --- | --- |
| ![Tổng quan hệ thống](bao-cao-images/giao-dien/admin-tong-quan.png) | ![Quản lý trọng tài](bao-cao-images/giao-dien/admin-trong-tai.png) |
| **Video YouTube** | **Thông báo giải** |
| ![Video Jujitsu tham khảo](bao-cao-images/giao-dien/admin-video.png) | ![Thông báo mẫu của Đại hội](bao-cao-images/giao-dien/admin-thong-bao.png) |
| **Nhiệm vụ & Xu** | **Event và hệ thống giải PRO** |
| ![Nhiệm vụ và Xu](bao-cao-images/giao-dien/admin-nhiem-vu.png) | ![Event và hệ thống giải PRO](bao-cao-images/giao-dien/admin-event-pro.png) |
| **Võ sĩ PRO** | **Xếp hạng PRO** |
| ![Hồ sơ võ sĩ PRO](bao-cao-images/giao-dien/admin-vo-si-pro.png) | ![Bảng xếp hạng PRO](bao-cao-images/giao-dien/admin-xep-hang.png) |
| **Sản phẩm** | **Đơn hàng** |
| ![Danh mục sản phẩm](bao-cao-images/giao-dien/admin-san-pham.png) | ![Quản lý đơn hàng](bao-cao-images/giao-dien/admin-don-hang.png) |
| **Tài khoản nội bộ** | **Vai trò và quyền** |
| ![Tài khoản nội bộ](bao-cao-images/giao-dien/admin-tai-khoan.png) | ![Vai trò và quyền](bao-cao-images/giao-dien/admin-vai-tro.png) |

*Hình 17. Admin CMS. Video SEA Games là tư liệu tham khảo; các màn PRO dùng dữ liệu demo của nhánh.*

| Trang chủ | Giải đấu | Danh sách VĐV | Cửa hàng |
| --- | --- | --- | --- |
| <img src="slide-assets/app/home.png" alt="Trang chủ app người hâm mộ" width="200"> | <img src="slide-assets/app/giai-dau.png" alt="Giải đấu trên app" width="200"> | <img src="slide-assets/app/vdv.png" alt="Danh sách vận động viên trên app" width="200"> | <img src="slide-assets/app/shop.png" alt="Cửa hàng trên app" width="200"> |

*Hình 18. App người hâm mộ dùng chung backend.*

<a name="phan-cong"></a>

## 7. Phân công và đóng góp

*Bảng 10. Phân công công việc (số commit không tính merge commit).*

| Thành viên | Công việc cụ thể | Commit FE / BE | % đóng góp |
| --- | --- | ---: | ---: |
| Phạm Đức Anh | API Gateway; identity (đăng ký, đăng nhập, JWT RS256 + JWKS, refresh token, vai trò, quyền, nhiệm vụ & Xu); khung FE (tầng HTTP, proxy, AuthContext, store phiên); Admin CMS hệ thống, video, thông báo đẩy, PRO; hạ tầng, CI, triển khai. | 43 / 134 | …% |
| Tạ Đăng Quân | Chuẩn bị giải: giải, loại hình, hạng mục, CLB, VĐV, đăng ký, duyệt, cân, khóa danh sách; commerce (sản phẩm, giỏ hàng, đơn hàng, thanh toán SePay, hoàn tiền) và các màn tương ứng. | 17 / 8 | …% |
| Lê Anh Tú | Tổ chức thi đấu: bốc thăm, sơ đồ nhánh, xếp lịch, trọng tài, phân công, kết quả; phân hệ chấm điểm (scoring, scoring-venue, bàn trọng tài, tablet, màn chiếu); trang công khai và SEO. | 17 / 9 | …% |

<a name="ket-luan"></a>

## 8. Kết luận

**Kết quả đạt được:** ViJJ số hóa trọn vòng đời một giải Jujitsu, từ tạo giải, đăng ký, duyệt, cân, khóa, bốc thăm, xếp lịch, phân công trọng tài, chấm điểm tại sân tới công bố kết quả; có nhánh giải PRO với event, võ sĩ, bảng xếp hạng; Admin CMS quản lý video, thông báo đẩy, nhiệm vụ & Xu, cửa hàng bán đồ thanh toán qua SePay; trang công khai chuẩn SEO và app người hâm mộ dùng chung API. Đề tài đáp ứng đủ 8 nhóm yêu cầu kỹ thuật ([yeu-cau-ky-thuat.md](yeu-cau-ky-thuat.md)), với RBAC theo mã quyền và bảo vệ 5 lớp, 86 test frontend và 592 test backend đều qua, Lighthouse trang lịch trên điện thoại tăng từ 46 lên 71, LCP giảm từ 6,6 s xuống 1,2 s.

**Hạn chế:** TBT trang lịch trên điện thoại còn khá cao do hydrate danh sách trận dài kèm hiệu ứng đồ họa; FE và BE chưa dùng chung một package kiểu dữ liệu; chưa có test end-to-end trên trình duyệt.

**Hướng phát triển:** ảo hóa danh sách trận và cập nhật lịch qua socket thay cho poll; tách package kiểu dùng chung cho FE và BE; bổ sung test end-to-end bằng Playwright; mở rộng bán vé theo ngày thi đấu và soát vé QR.
