# Hosting (Hostinger)

Live site: https://anhpddev.com
Verified 2026-12-10: `/` redirects (307) to `/lich-thi-dau` (set in `next.config.ts`); `/lich-thi-dau` returns 200.

## Plan

| Item | Value |
|---|---|
| Plan | `hostinger_unlimited_v6` (order `1010273512`) |
| Disk | 50 GB |
| RAM | 3072 MB |
| CPU cores | 2 |
| Inodes | 600000 |
| Max processes | 120 |
| PHP workers | 60 |
| Websites / bandwidth | unlimited |

Website type: Node.js, username `u957070523`, Node 22, npm.

## Git repository

Main repo: `anhpd05/BaseWeb-Jujitsu` (private), branch `master`. The team works here.
Hostinger's GitHub connection is on `anhpd05`, so every push to `master` auto-deploys to https://anhpddev.com.

Replaced repo: `dangquan18/BaseWeb-Jujitsu` is no longer used (Hostinger cannot read it, and it is not updated).

Deploy a change:

```bash
git pull origin master
git push origin master
```

Teammates need collaborator access to the private repo (GitHub > Settings > Collaborators).

## Build settings on Hostinger

| Setting | Value | Why |
|---|---|---|
| Build script | `build:webpack` (`next build --webpack`) | Turbopack crashes on Hostinger build servers (PostCSS worker exits before connecting; Hostinger documents an old glibc for Next.js 16.3.3+). |
| Output directory | `.next` | Left empty, the build succeeds but publish fails with `Deployment failed unexpectedly`. |
| `experimental.cpus` | `1` (in `next.config.ts`) | Without it Next.js opens 61 build workers (it counts host CPUs) and the build dies with `OS can't spawn worker thread (os error 11)`. The 120-process cap is the likely limit. |
| Environment variables | Xem bảng "Biến môi trường trên Hostinger" bên dưới | Giá trị `NEXT_PUBLIC_*` được nhúng lúc build: sửa xong phải build lại. FE ở `anhpddev.com` và API ở `api.anhpddev.com` cùng site nên cookie refresh `SameSite=Strict` của admin vẫn được gửi. Origin HTTPS chính xác của FE phải có trong `CORS_ORIGINS` của gateway (request gửi kèm cookie); domain khác site như `cms.aixstar.bond` không gửi được cookie refresh nên refresh luôn 401. Server FE phải gọi được `${NEXT_PUBLIC_API_URL}/api/identity/.well-known/jwks.json` (proxy kiểm JWT). Deploy ở domain khác `anhpddev.com` thì đặt thêm `SITE_URL` cho sitemap/robots. |

## Biến môi trường trên Hostinger

Đặt ở hPanel, trong phần cài đặt build của website Node.js (mục Environment variables). Giá trị dưới đây đối chiếu với
code JS của bản đang chạy ngày 15/12/2026.

| Biến | Giá trị đang dùng | Tác dụng |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.anhpddev.com` | Gốc API của gateway cho mọi request tới BE thật |
| `NEXT_PUBLIC_REAL_SERVICES` | `identity,competition/admin/pro,venue,scoring` | Đích đi BE thật; đích không có trong danh sách thì dùng backend giả `src/mocks`, trừ các đường dẫn luôn đi BE thật (`ALWAYS_REAL_PATHS` trong `src/lib/http/custom.axios.ts`) |
| `NEXT_PUBLIC_VENUE_URL` | `https://venue.anhpddev.com/api/venue` | Bật chế độ venue (cùng mục `venue` ở trên) cho bàn trọng tài chính, giám định, màn chiếu |

Không đặt `NEXT_PUBLIC_API_URL` và `NEXT_PUBLIC_REAL_SERVICES` thì các đích chưa bỏ mock dùng backend giả.

Cách kiểm build đã nhận biến: mở một file `/_next/static/chunks/*.js` của trang `/headjudge/tournaments` và tìm chuỗi
`venue.anhpddev.com` và `identity,competition/admin/pro,venue,scoring`.

## Chấm điểm bằng venue trên VPS

Bàn trọng tài chính, giám định, màn chiếu trên `https://anhpddev.com` gọi venue ở `https://venue.anhpddev.com` (BE
`scoring-venue`, xem `BE-Jujitsu/Docs/api-scoring-venue.md` mục 7). Đã bật từ ngày 15/12/2026 bằng `NEXT_PUBLIC_VENUE_URL`
và mục `venue,scoring` trong `NEXT_PUBLIC_REAL_SERVICES` (bảng trên). Bỏ hai giá trị này rồi build lại thì màn chấm dùng
store giả trong trình duyệt, không qua venue.

Phía VPS: Coolify → service `scoring-venue` → Domains phải có `venue.anhpddev.com` cổng `3006` (thiếu thì domain trả 503
và chứng chỉ không hợp lệ). `https://anhpddev.com` phải nằm trong `CORS_ORIGIN` của venue (đã ghi trong
`docker-compose.apps.yml`). Kiểm nhanh: `https://venue.anhpddev.com/api/venue/health` trả 200.

Màn chấm: bàn `/headjudge/tournaments` (nhập `VENUE_DESK_CODE` của Coolify), giám định `/judge/login`, màn chiếu
`/headjudge/display1..3`, Tablet `/headjudge/tablet`.

Bàn chọn giải ở màn Chọn sàn (ô Giải đấu + nút “Tải lịch”); venue kéo mọi ngày đã công bố. Trận vừa mở chưa duyệt hiệp
thì nút “LEAVE MAT” trên bàn điều khiển cho sang sàn khác.

## Troubleshooting

- hPanel: Websites > anhpddev.com > Dashboard > "Triển khai cuối cùng" > "Xem chi tiết" shows the build log.
- Build fails in `next build` with a Turbopack/PostCSS error: confirm the build script is `build:webpack`.
- `os error 11` during "Collecting page data": confirm `experimental.cpus` is still `1`.
- Build completes but the deploy fails: confirm output directory is `.next`.
