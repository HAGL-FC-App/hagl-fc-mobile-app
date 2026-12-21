# HAGL Fan Club Admin Web

Admin Portal độc lập viết bằng React, TypeScript và Vite. Cấu hình cài đặt, chạy, chế độ mock và các API BE cần có được ghi tại [README frontend](../README.md#cài-đặt).

## Chạy nhanh

```powershell
cd FE\admin-web
npm ci
npm run dev
```

Portal dùng mock data trong trình duyệt mặc định. Để kết nối BE, tạo `.env.local` với `VITE_USE_MOCK=false` và `VITE_API_BASE_URL=http://localhost:8000/api/v1`; BE phải triển khai các route Admin trận đấu được mô tả trong README frontend.

Không đưa token quản trị vào biến `VITE_*`. Khi hoàn tất đăng nhập, lưu access token trong `sessionStorage` bằng key `hagl-admin-access-token`; chức năng đăng nhập hiện chưa được triển khai.
