"use client";

import { useState } from "react";
import { IconButton } from "./Button";

/** Client-side paging over an in-memory list. Page resets when `resetKey` changes (e.g. filters). */
export function usePagination<T>(rows: T[], size: number, resetKey?: unknown) {
  const [state, setState] = useState({ page: 0, key: resetKey });
  const page = state.key === resetKey ? state.page : 0;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages - 1);
  const go = (p: number) => setState({ page: Math.max(0, Math.min(pages - 1, p)), key: resetKey });
  return {
    rows: rows.slice(current * size, (current + 1) * size),
    page: current,
    pages,
    total: rows.length,
    size,
    go,
    prev: () => go(current - 1),
    next: () => go(current + 1),
  };
}

export type Pagination = ReturnType<typeof usePagination>;

/** "1–5 / 9" with prev/next. Hidden when everything fits on one page, unless `always`. */
export function Pager({ p, always }: { p: Pagination; always?: boolean }) {
  if (!always && p.pages <= 1) return null;
  const from = p.page * p.size + 1;
  const label = p.total ? `${from}–${Math.min(p.total, from + p.size - 1)} / ${p.total}` : "0 kết quả";
  return (
    <div className="pager">
      <span className="lab">{label}</span>
      <IconButton icon="back" label="Trang trước" disabled={p.page === 0} onClick={p.prev} />
      <IconButton icon="chevron" label="Trang sau" disabled={p.page >= p.pages - 1} onClick={p.next} />
    </div>
  );
}
