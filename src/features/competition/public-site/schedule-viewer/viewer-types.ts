// Kiểu dữ liệu của màn Lịch thi đấu công khai (Viewer); map-schedule.ts đổi response BE sang các kiểu này.

// Trạng thái trận trên màn: đã xong, đang đấu, sắp tới.
export type ViewerStatus = "done" | "live" | "upcoming";

// Nền của màn: xanh (màn LED, TV) hoặc trắng (điện thoại ngoài trời).
export type ViewerTheme = "dark" | "light";

// Một trận đã chuẩn hóa để hiện; góc `a` là đỏ, `b` là xanh. Góc chưa có người thì tên rỗng, có số trận nguồn.
export interface IViewerMatch {
  id: number;
  /** Số trận; null khi BE chưa đánh số. */
  no: number | null;
  round: string;
  disc: string;
  gender: string;
  weight: string;
  ageGroup: string | null;
  time: string;
  status: ViewerStatus;
  winCorner: "RED" | "BLUE" | "DRAW" | null;
  /** Chỉ dùng "WALKOVER" để gắn nhãn W.O. */
  resultType: string | null;
  aFeederBout: number | null;
  bFeederBout: number | null;
  aN: string;
  aY: string;
  aU: string;
  bN: string;
  bY: string;
  bU: string;
}

// Một sàn trong ngày: tên, giờ bắt đầu / kết thúc dự kiến, phút mỗi trận, danh sách trận theo hàng chờ.
export interface IViewerMat {
  id: number;
  name: string;
  start: string;
  end: string;
  matchMin: number;
  matches: IViewerMatch[];
}

// Một tab ngày: nhãn "Ngày n", ngày dd/MM/yyyy, các sàn.
export interface IViewerDay {
  label: string;
  date: string;
  mats: IViewerMat[];
}

// Số liệu 4 ô KPI của ngày đang xem.
export interface IViewerKpis {
  total: number;
  done: number;
  live: number;
  upcoming: number;
}

// Trận ở khung nổi bật: trận đang đấu, không có thì trận kế tiếp.
export interface ISpotlightMatch {
  match: IViewerMatch;
  matName: string;
  isLive: boolean;
}
