# Ghi chú migration — nhánh `feat/demo-vo-si-nhiem-vu` (BE)

Entity đã xong, **chưa có migration** (máy dev không có `.env`/kết nối DB; không được viết SQL tay).
Làm ở máy có `.env` trỏ đúng DB, trên nhánh BE `feat/demo-vo-si-nhiem-vu`.

## Bảng mới

| Service | Bảng |
| --- | --- |
| competition | `pro_leagues`, `pro_fighters`, `pro_events`, `pro_bouts`, `pro_rank_tables`, `pro_rank_rows` |
| identity | `missions`, `user_missions`, `coin_transactions`, `login_streaks` |

`/public/athletes` không thêm bảng. Không có cột `users.coin_balance`: số dư Xu = tổng `coin_transactions`.

## Các bước

```powershell
npx nx run competition:migration-generate --name=ProLeaguesFightersEvents
npx nx run identity:migration-generate --name=MissionsCoinsStreak
npx nx test competition --skip-nx-cache
npx nx test identity --skip-nx-cache
```

1. Mở file migration vừa sinh, kiểm tra chỉ có CREATE bảng/index/FK ở trên; **không có DROP/ALTER bảng cũ**.
2. Báo nhóm (Quân, Tú, anhpd) trước khi chạy `migrate` trên DB chung.
3. Chạy:

```powershell
npx nx run competition:migrate
npx nx run identity:migrate
```

4. Commit file migration lên cùng nhánh BE. Không DROP/TRUNCATE khi chưa hỏi, giữ `synchronize: false`.

## Sau khi migrate

- Quyền mới (`PRO_*`, `MISSIONS_*`, `USERS_WALLET_VIEW`) nằm trong catalog: kiểm tra route scanner/seed quyền đã đồng bộ, rồi gán cho vai trò cần dùng trong CMS.
- Seed nhiệm vụ qua CMS `/admin/missions` (mã mẫu: `DAILY_LOGIN`, `WATCH_VIDEO_3`, `WATCH_LIVE`, `VIEW_ATHLETE_5`, `READ_RULES`, `LOGIN_5_DAYS`). Tắt `BUY_PRODUCT` vì chưa có phía server tự cộng.
- Web: PRO vẫn chạy mock cho tới khi đặt `NEXT_PUBLIC_REAL_SERVICES=competition/admin/pro`.
