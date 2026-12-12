# Hệ thống Jujitsu chạy thế nào? (bản kể bằng lời thường)

Bản này kể từng luồng như kể chuyện, không cần biết lập trình. Bản kỹ thuật đầy đủ nằm ở `hoc-toan-bo-luong-web-be-app.md`.

## 0. Bức tranh lớn: một cái nhà hàng

Hệ thống có 3 phần, giống một nhà hàng:

| Phần | Ví như | Ai dùng | Làm gì |
|---|---|---|---|
| **Web** (BaseWeb-Jujitsu) | Quầy quản lý | Ban tổ chức (BTC), trọng tài, và khách xem công khai | Tạo giải, xếp lịch, chấm điểm, duyệt đơn hàng |
| **BE** (backend) | Nhà bếp + kho sổ sách | Không ai nhìn thấy | Giữ toàn bộ dữ liệu, kiểm tra ai được làm gì, tính toán |
| **App điện thoại** | Khách ngồi bàn | Người hâm mộ | Xem giải, xem vận động viên (VĐV), mua đồ, làm nhiệm vụ nhận xu |

**Quy tắc quan trọng nhất:** web và app **không tự giữ dữ liệu**. Cả hai chỉ "gọi món" cho BE và hiển thị những gì BE trả về. Muốn biết sự thật là gì, hỏi BE.

Một yêu cầu đi từ màn hình tới BE thường qua 3 chặng:

> Người dùng bấm nút → web/app gửi yêu cầu → BE kiểm tra rồi trả lời → màn hình vẽ lại.

BE chia thành nhiều "tổ" nhỏ, mỗi tổ lo một việc: **identity** (tài khoản), **competition** (giải đấu), **commerce** (bán hàng), **scoring** (chấm điểm) và một **gateway** (cổng, mọi yêu cầu đi qua đây trước).

---

## 1. Đăng nhập: "thẻ ra vào" và "thẻ gia hạn"

Dùng chung cho web, app và BE.

1. Bạn nhập email và mật khẩu.
2. BE kiểm tra đúng thì đưa **hai thẻ**:
   - **Thẻ ra vào** (access token), sống **15 phút**. Mỗi lần xin việc gì thì đưa thẻ này ra.
   - **Thẻ gia hạn** (refresh token), sống **7 ngày**. Chỉ dùng để đổi lấy thẻ ra vào mới.
3. Hết 15 phút, thẻ ra vào hỏng. Thay vì bắt bạn đăng nhập lại, hệ thống đem thẻ gia hạn đi đổi **cặp thẻ mới**, thẻ gia hạn cũ bị thu hồi. Bạn không nhận ra gì cả.
4. Nếu có kẻ ăn cắp thẻ gia hạn cũ rồi đem dùng lại, BE phát hiện thẻ đã bị thu hồi và **từ chối**. Có một khoảng nới 15 giây để tránh hiểu lầm khi hai yêu cầu gửi đồng thời.
5. Hết 7 ngày hoặc bị từ chối thì bạn phải đăng nhập lại.

**Khác nhau giữa web và app:**
- **Web** cất thẻ gia hạn trong "hộp kín" của trình duyệt (cookie HttpOnly), mã chạy trên trang không đọc được.
- **App** cất cả hai thẻ trong "két sắt" của điện thoại (Keychain trên iPhone, Keystore trên Android).

**Mẹo hay:** nếu cùng lúc có 5 yêu cầu bị báo "thẻ hết hạn", hệ thống chỉ đi đổi thẻ **một lần** rồi cho cả 5 dùng chung. Sau đó thử lại yêu cầu cũ đúng một lần, không lặp vô hạn.

---

## 2. Ai được vào đâu: hai lớp bảo vệ (web)

Giống tòa nhà có **bảo vệ cổng** và **khóa từng phòng**:

1. **Bảo vệ cổng (proxy):** chưa đăng nhập mà gõ địa chỉ trang quản trị thì bị đẩy về trang đăng nhập ngay, nhanh, chưa cần hỏi BE. Chỉ để bạn đỡ thấy trang trống.
2. **Khóa từng phòng (BE):** dù qua được cổng, mỗi việc cụ thể vẫn được BE kiểm tra: "tài khoản này có quyền làm việc này không?". Có chữ ký hợp lệ không, hết hạn chưa, vai trò gì.

Vì sao cần cả hai? Lớp 1 chỉ để người dùng thấy thuận tiện. **Lớp 2 mới là bảo mật thật.** Nếu ai đó lách được lớp 1, họ vẫn không làm được gì khi BE từ chối.

Trên màn hình, nút nào cần quyền thì bị **ẩn** nếu bạn không có quyền đó. Nhưng đó cũng chỉ là cho gọn, BE vẫn kiểm tra lại.

---

## 3. Luồng của Ban tổ chức (web)

### 3.1. Tạo giải và quản lý VĐV
BTC tạo một giải, điền thông tin, quản lý danh sách VĐV và câu lạc bộ. Giải có 3 trạng thái nối nhau: **Sắp diễn ra → Đang diễn ra → Đã kết thúc**. Có cờ "công khai": tắt cờ thì khách không thấy giải trên trang công khai.

### 3.2. Xếp lịch thi đấu
1. BTC kéo thả các trận vào khung giờ và sàn đấu.
2. Mỗi thay đổi được đếm: "**1 thay đổi chưa lưu**".
3. BTC bấm **lưu nháp** (chưa công bố cho ai) rồi mới **công bố**.
4. Nếu BTC bấm "Hủy" hoặc cố rời trang khi còn thay đổi chưa lưu, trình duyệt hỏi lại: "Lịch còn thay đổi chưa lưu nháp, bạn chắc muốn rời?". Đây là cái chống mất công vô ý.
5. Chọn bỏ thay đổi thì lịch quay về đúng bản đã lưu.

### 3.3. Bốc thăm và sơ đồ thi đấu
BTC cấu hình cách bốc thăm, hệ thống chia VĐV vào các nhánh (sơ đồ loại trực tiếp). BTC xem lại và **xác nhận** trước khi chốt. Nếu cần, BTC chỉnh tay một số cặp, hoặc chỉnh huy chương.

### 3.4. Thông báo
BTC soạn thông báo (có thể kèm ảnh). Có tùy chọn **gửi push** để bắn thông báo tới điện thoại. Trạng thái gửi được hiển thị bằng huy hiệu.

### 3.5. Kết quả và bảng tổng sắp
Sau khi các trận có kết quả, web cộng huy chương thành **bảng tổng sắp**: xếp theo số vàng, rồi bạc, rồi đồng. Hai đơn vị bằng hệt nhau thì **đồng hạng** (cùng thứ tự). Giải nào chưa có kết quả thì bảng hiện trạng thái trống, không báo lỗi.

### 3.6. Đơn hàng (shop) phía BTC
Đơn của khách đi qua các bước: **BTC duyệt → giao hàng → hoàn tất**. Nếu khách hủy đơn **đã trả tiền**, đơn chuyển sang "**chờ hoàn tiền**", rồi BTC chuyển tiền trả lại. Hoàn tiền là việc **con người** làm, hệ thống không tự trả.

### 3.7. Trạng thái "đang tải / lỗi / chưa có gì"
Mọi màn đều xử lý 3 tình huống để khỏi trống trơn khó hiểu:
- **Đang tải:** hiện khung chờ.
- **Lỗi mạng:** hiện thông báo lỗi kèm nút thử lại.
- **Chưa có dữ liệu** (ví dụ chưa có giải nào): hiện dòng "Chưa có giải đấu nào".

---

## 4. Chấm điểm trực tiếp tại sàn đấu

Hình dung một sàn đấu có bàn trọng tài:

1. Thiết bị tại sàn dùng một **chìa khóa riêng của sàn** (venue key) thay vì tài khoản người. Có chìa mới được gửi điểm.
2. Mỗi trận có nhiều **trọng tài**, mỗi người chấm riêng theo từng hiệp.
3. Điểm được gom lại, hệ thống tính tổng và xác định người thắng.
4. Trọng tài trưởng có màn riêng để theo dõi toàn bộ hệ thống chấm điểm.
5. Kết quả cập nhật lên màn hình công khai và vào bảng tổng sắp.

(Phần này mình mới nắm khung chính qua tài liệu, chưa kiểm từng bước chi tiết.)

---

## 5. Luồng của người hâm mộ trên app

### 5.1. Mở app
- Màn khởi động hiện **ít nhất 4 giây**, đồng thời app tự kiểm tra đã sẵn sàng chưa (đã đọc thẻ trong két sắt, đã nạp xong màn đầu...). Đủ điều kiện mới vào.
- **Khách chưa đăng nhập vẫn xem được hết:** giải, VĐV, sản phẩm. Chỉ khi bấm việc cần tài khoản (mua hàng, nhận thưởng) app mới đưa sang màn đăng nhập. Đăng nhập xong thì làm tiếp đúng việc đó.
- Có 5 tab dưới đáy: **Trang chủ, Shop, Giải đấu, VĐV, Nhiệm vụ**.

### 5.2. Đăng ký / đăng nhập
Điền email, mật khẩu, tên. Đăng ký xong app **tự đăng nhập luôn**. Không có mã OTP vì BE không hỗ trợ. Ô đồng ý chính sách **không bao giờ tích sẵn** (luật yêu cầu).

### 5.3. Xem giải và VĐV
- **Giải:** danh sách và **lịch thi đấu** lấy từ BE thật. Mỗi trận hiện một trong 3 nhãn: *ĐÃ XONG*, *ĐANG ĐẤU*, *CHƯA ĐẤU*. Góc nào chưa có người thì ghi "Chưa xác định". Ngày giờ quy đổi sang giờ Việt Nam.
- **Kết quả và tổng sắp** trong app hiện vẫn là **dữ liệu mẫu cố định**, chưa nối BE.
- **VĐV:** lấy từ BE. Không bao giờ hiện số CCCD hay ngày sinh (bảo vệ thông tin cá nhân).

### 5.4. Mua hàng (luồng dài nhất)
1. Xem sản phẩm, chọn loại/số lượng, bỏ vào giỏ. Giỏ lưu **trên BE**, đăng nhập máy khác vẫn thấy.
2. Điền thông tin giao hàng, bấm đặt. App gửi kèm một **mã chống trùng** (do app tự sinh). Nhờ đó, nếu bấm hai lần hay mạng chập chờn gửi lại, BE vẫn chỉ tạo **một đơn**.
3. Đơn có trạng thái "chờ thanh toán". App xin BE trang thanh toán SePay rồi mở trong một khung web nhỏ.
4. Khách trả tiền xong, trang SePay tự quay về một địa chỉ đặc biệt. App thấy địa chỉ đó thì **đóng khung thanh toán**.
5. App **hỏi lại BE mỗi 2 giây**, tối đa khoảng 30 giây: "đơn trả tiền xong chưa?". Khi đơn không còn "chờ thanh toán" thì hiện kết quả. (Vì tiền báo về BE qua đường riêng của SePay, có thể chậm vài giây.)
6. Đơn chưa trả thì có **đồng hồ đếm ngược**, vẫn bấm "Thanh toán lại" hoặc "Hủy" được. Đơn giao tới nơi thì có nút "Đã nhận hàng".

### 5.5. Nhiệm vụ và xu
- Có nhiệm vụ **hằng ngày** và **hằng tuần**: ví dụ xem video, xem hồ sơ VĐV, đăng nhập.
- Mỗi nhiệm vụ đi qua: **đang làm → nhận được thưởng → đã nhận**.
- Có 2 kiểu đếm: một số BE **tự đếm** (đăng nhập, mua hàng), số còn lại **app báo lên** (mở hồ sơ VĐV, xem video đủ 30 giây). App báo "lặng lẽ", lỗi cũng không làm phiền người dùng.
- Xu cộng vào **ví**. Hiện xu mới chỉ để xem, chưa đổi được gì.
- Có **chuỗi đăng nhập liên tiếp** (streak), nhận thưởng thêm.

---

## 6. Chuyện gì còn chưa xong (nói thẳng với thầy)

- **App chưa có thông báo đẩy** (push) dù BE đã có chức năng gửi. Hai bên chưa nối nhau.
- **Bản app chính thức (production) chưa có địa chỉ BE**, mới có địa chỉ thử nghiệm.
- **Vé, thông báo, video, kết quả, tổng sắp** trong app đang là dữ liệu mẫu.
- **Xóa tài khoản** trong app chưa làm được vì BE chưa có chức năng này.

---

## 7. Từ điển nhanh

| Từ | Nghĩa dễ hiểu |
|---|---|
| **BE (backend)** | Phần chạy ngầm, giữ dữ liệu và luật |
| **API** | Cửa sổ để web/app "gọi món" BE |
| **Token** | Cái thẻ chứng minh bạn đã đăng nhập |
| **Refresh token** | Thẻ gia hạn, đổi lấy thẻ mới |
| **Cache** | Bản chép tạm để khỏi hỏi lại BE liên tục |
| **Draft (nháp)** | Đã lưu nhưng chưa công bố |
| **Idempotency key** | Mã chống trùng, bấm hai lần vẫn chỉ ra một kết quả |
| **Polling** | Cứ vài giây lại hỏi một lần xem xong chưa |
| **WebView** | Khung trình duyệt nhỏ nằm trong app |
| **Mock (dữ liệu mẫu)** | Dữ liệu giả để làm giao diện trước khi có BE |
| **BTC** | Ban tổ chức |
| **VĐV** | Vận động viên |
