# Đo hiệu năng (Lighthouse)

Đo ngày 09/12/2026 trên bản `next build` + `next start`, Lighthouse mặc định (giả lập điện thoại, CPU chậm 4 lần), trang `/`.

| Hạng mục | Điểm |
|---|---|
| Performance | 72 (LCP 1,4 s, CLS 0, TBT 1,77 s) |
| Accessibility | 100 |
| Best practices | 100 |
| SEO | 100 |

- Trang `/` render phía server; JS tải về khoảng 250 KB, trang nặng 823 KB. TBT cao do giả lập CPU chậm.
- Đã tách `next/dynamic` cho modal của Video và Nhiệm vụ; `useMemo`/`memo` ở các danh sách nặng.
- Chưa có số đo "trước" (lúc các trang công khai còn render phía client); chưa đo Profiler.
- Giao diện điện thoại (375px): `/`, `/giai/9`, `/lich-thi-dau`, `/bang-dau`, `/ket-qua`, `/login` không tràn ngang.
