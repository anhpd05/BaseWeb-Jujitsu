// Tạo và tải file Excel (.xlsx) ngay trên trình duyệt. Thư viện write-excel-file chỉ nạp khi người dùng bấm xuất,
// không nằm trong bundle của màn.
import type { Row } from "write-excel-file/browser";

/** Một trang tính: tên (hiện ở tab dưới Excel), dòng tiêu đề in đậm, các dòng dữ liệu (ô trống: null). */
export interface IXlsxSheet {
  name: string;
  header: string[];
  rows: (string | number | null)[][];
}

// Ký tự Excel cấm trong tên trang tính; tên tối đa 31 ký tự.
const SHEET_NAME_FORBIDDEN = /[[\]:*?/\\]/g;
const SHEET_NAME_MAX = 31;

/** Tên trang tính hợp lệ cho Excel: bỏ ký tự cấm, cắt 31 ký tự, tên trùng (không phân biệt hoa thường) thêm " (2)". */
export function toSheetNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((raw) => {
    const base = raw.replace(SHEET_NAME_FORBIDDEN, " ").trim() || "Trang";
    for (let n = 1; ; n++) {
      const suffix = n === 1 ? "" : ` (${n})`;
      const name = base.slice(0, SHEET_NAME_MAX - suffix.length) + suffix;
      if (!used.has(name.toLowerCase())) {
        used.add(name.toLowerCase());
        return name;
      }
    }
  });
}

/** Ghi các trang tính thành một file .xlsx và tải về máy; lỗi ghi file thì ném ra để nút xuất báo lỗi. */
export async function downloadXlsx(fileName: string, sheets: IXlsxSheet[]): Promise<void> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const names = toSheetNames(sheets.map((s) => s.name));
  await writeXlsxFile(
    sheets.map((s, i) => ({
      sheet: names[i],
      stickyRowsCount: 1,
      data: [s.header.map((value) => ({ value, fontWeight: "bold" as const })), ...s.rows] satisfies Row[],
    })),
  ).toFile(fileName);
}
