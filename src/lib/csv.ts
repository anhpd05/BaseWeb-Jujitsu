// Client-side CSV export (UTF-8 with BOM so Excel shows Vietnamese correctly). No server round trip.

type Cell = string | number | null | undefined;

const esc = (v: Cell) => {
  const s = v == null ? "" : String(v);
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Downloads `rows` (first row = header) as `<name>.csv`. */
export function downloadCsv(name: string, rows: Cell[][]) {
  const text = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
