// Hàm nhỏ dùng chung của màn Lịch thi đấu công khai.

// Đệm số thành 2 chữ số cho đồng hồ (7 → "07").
export const pad = (n: number) => String(n).padStart(2, "0");

// Chữ thay tên ở góc chưa có người: "Thắng trận 12", trận nguồn chưa có số thì "Chờ kết quả".
export const feederText = (bout: number | null): string => (bout != null ? `Thắng trận ${bout}` : "Chờ kết quả");
