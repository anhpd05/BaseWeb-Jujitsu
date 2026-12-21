import { Alert, Card, CardBody, CardHeader, KeyValue, PageHeader } from "@/components/ui";

// Hướng dẫn sử dụng tĩnh cho 3 vai trò vận hành giải: chỉ có nội dung, không gọi API.
const BTC_STEPS: [string, string][] = [
  ["1. Giải đấu", "Tạo giải, đặt thời gian và địa điểm."],
  ["2. Hạng cân & ND", "Khai báo hạng cân và nội dung thi đấu của giải."],
  ["3. CLB", "Thêm các câu lạc bộ tham dự."],
  ["4. Vận động viên", "Thêm hồ sơ vận động viên."],
  ["5. Nhập đăng ký", "Nhập đăng ký thi đấu cho từng CLB."],
  ["6. Xác nhận ĐK", "Duyệt các đăng ký hợp lệ."],
  ["7. Khóa danh sách", "Khóa danh sách từng nội dung, sau đó không nhận thêm đăng ký."],
  ["8. Sơ đồ thi đấu", "Tạo sơ đồ thi đấu cho từng nội dung đã khóa."],
  ["9. Lịch thi đấu", "Xếp trận vào sàn và công bố lịch."],
  ["10. Cân võ sĩ", "Cân võ sĩ sau khi đã công bố lịch."],
  ["11. Trận đấu", "Theo dõi các trận trong ngày."],
  ["12. Hồ sơ TT, Trọng tài của giải, Phân công", "Chọn trọng tài cho giải và phân công vào từng sàn."],
  ["13. Kết quả", "Xem kết quả và huy chương sau khi các trận được chốt."],
];

const HEADJUDGE_STEPS: [string, string][] = [
  ["1. Chọn giải & sàn", "Chọn giải và sàn phụ trách, rồi bấm Tải lịch."],
  ["2. Bàn điều khiển", "Cấp mã PIN hoặc mã QR cho các giám định của sàn."],
  ["3. Điều hành trận", "Bắt đầu trận, theo dõi điểm của giám định, xử lý tình huống."],
  ["4. Chốt kết quả", "Xác nhận người thắng khi trận kết thúc."],
  ["5. Màn phụ trên TV", "Mở màn phụ để khán giả xem điểm trên TV hoặc máy chiếu."],
];

const JUDGE_STEPS: [string, string][] = [
  ["1. Nhập PIN", "Nhập mã PIN gồm 6 chữ số do trọng tài chính cấp."],
  ["2. Chọn vị trí", "Chọn vị trí ngồi chấm điểm, rồi bấm SEND."],
  ["3. Chờ duyệt", "Chờ trọng tài chính duyệt thì mới vào được màn chấm điểm."],
  ["4. Chấm điểm", "Chấm điểm từng hiệp cho đến hết trận."],
];

export function GuideView() {
  return (
    <>
      <PageHeader eyebrow="Tổng quan" title="Hướng dẫn sử dụng" subtitle="Các bước cho Ban tổ chức, trọng tài chính và giám định" />
      <div className="stack">
        <Card>
          <CardHeader title="Ban tổ chức" />
          <CardBody>
            <p>Làm theo thứ tự các mục trên thanh bên, từ Giải đấu đến Kết quả.</p>
            <KeyValue items={BTC_STEPS} />
            <Alert tone="warn">Nội dung đã khóa danh sách thì không nhận đăng ký nữa. Cân võ sĩ chỉ làm sau khi đã công bố lịch.</Alert>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Trọng tài chính" />
          <CardBody>
            <KeyValue items={HEADJUDGE_STEPS} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Giám định" />
          <CardBody>
            <KeyValue items={JUDGE_STEPS} />
            <Alert tone="info">Giám định không cần tài khoản, chỉ cần mã PIN của sàn.</Alert>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
