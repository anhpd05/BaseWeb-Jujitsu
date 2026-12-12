import { NAV, screenUrl, type Role } from "@/lib/navigation";
import type { PermCode } from "@/lib/permissions";

// Nhóm màn hình theo khu vực sử dụng, gồm cả các trang dành cho khán giả.
export type SitemapArea = Role | "public";

interface ISitemapEntry {
  area: SitemapArea;
  title: string;
  group: string;
  href: string;
  perm?: PermCode;
}

const SCREEN_NAMES: Record<string, string> = {
  adEvents: "Giải đấu PRO",
  tablet: "Điều khiển đồng hồ trên máy tính bảng",
  observer: "Theo dõi điểm",
};

// Danh sách đường dẫn hiện hành: dùng danh mục điều hướng chung, bổ sung các trang không có trong thanh bên.
export const SITEMAP: ISitemapEntry[] = [
  ...(["btc", "admin", "headjudge"] as const).flatMap((area) =>
    NAV[area].flatMap(({ group, items }) => items.filter(({ key }) => key !== "sitemap").map(({ key, title, perm }) => ({
      area,
      title: SCREEN_NAMES[key] ?? title,
      group,
      href: screenUrl(area, key),
      perm,
    }))),
  ),
  { area: "judge", title: "Đăng nhập giám định", group: "Điều hành trận", href: "/judge/login" },
  { area: "judge", title: "Ghép thiết bị chấm điểm", group: "Điều hành trận", href: "/judge/pairing" },
  { area: "judge", title: "Bảng chấm điểm", group: "Điều hành trận", href: "/judge/judgeBoard" },
  { area: "public", title: "Lịch thi đấu", group: "Theo dõi giải", href: "/lich-thi-dau" },
  { area: "public", title: "Bảng đấu", group: "Theo dõi giải", href: "/bang-dau" },
  { area: "public", title: "Kết quả", group: "Theo dõi giải", href: "/ket-qua" },
];

// Các nội dung nghiệp vụ còn chờ chốt với liên đoàn, hiển thị cùng danh mục trang ở màn Sitemap (tên, mô tả).
export const OPEN_DECISIONS: [string, string][] = [
  ["Bộ luật", "Dùng luật của liên đoàn nào, phiên bản nào; thi đấu có đai (gi) hay không đai (no-gi) theo từng loại hình."],
  ["Cấu trúc nội dung", "Có thêm đai, cấp kỹ năng, nhóm master hay hạng mở (không giới hạn cân) không."],
  ["Đội / Duo", "Số người mỗi đội, điều kiện tham gia, cùng hay khác đơn vị, cách thay người."],
  ["Hồ sơ", "Giấy tờ bắt buộc, quy định với VĐV chưa đủ tuổi, cách che thông tin cá nhân."],
  ["Nhiều nội dung", "Mỗi VĐV được đăng ký tối đa bao nhiêu nội dung, có được thi khác loại hình, xử lý trùng lịch thi hoặc trùng giờ cân."],
  ["Loại sơ đồ", "Một hay hai huy chương đồng, có vòng vớt, chia bảng hay loại kép."],
  ["Xếp hạt giống", "Xếp theo xếp hạng, đai hay đơn vị; quy tắc tách các VĐV cùng đơn vị."],
  ["Cân", "Cân theo giải, theo ngày hay theo trận; mức dung sai, võ phục khi cân, cân lại, ai được quyết định ngoại lệ."],
  ["Vai trò trọng tài", "Hiện phân công 3 trọng tài nhưng bảng chấm có 5 vị trí. Cần chốt số lượng và tên vai trò."],
  ["Cách tính điểm", "Điểm, lợi thế, phạt, thắng tuyệt đối, khóa siết, xử thua và cách phân định khi hòa."],
  ["Đồng hồ", "Thời lượng theo độ tuổi và loại hình, thời gian nghỉ, tạm dừng y tế, hiệp phụ. Không dùng lại số liệu của MMA."],
  ["Kết quả", "Danh mục thắng, thua, không có kết quả, xử thua, bỏ cuộc và cách xác định người đi tiếp."],
  ["Duyệt đăng ký", "BTC nhập đăng ký thay đơn vị rồi xác nhận. Cần chốt ai được chuyển từng trạng thái, có thêm trạng thái nào không và cách lưu lịch sử thao tác."],
  ["Huy chương", "Cách xử lý đồng hạng, số huy chương đồng, thắng do đối thủ vắng mặt có được huy chương không, cách xếp khi bằng điểm tổng sắp."],
  ["Vé và thanh toán", "Chưa có màn loại vé, đơn vé và soát vé. Phần giao diện làm được trên dữ liệu mẫu; thanh toán và hoàn tiền thật cần nối với cổng thanh toán SePay."],
  ["Ứng dụng người hâm mộ", "Theo báo cáo kiến trúc, người hâm mộ dùng ứng dụng di động thay vì web quản trị. Các trang công khai (lịch thi đấu, bảng đấu, kết quả) giữ lại để trình diễn; công nghệ ứng dụng và máy tính bảng chấm điểm chờ nhóm xác nhận."],
];
