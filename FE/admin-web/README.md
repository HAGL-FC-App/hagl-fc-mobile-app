# HAGL Fan Club — Admin Web Portal

Admin Web Portal độc lập xây dựng bằng React, TypeScript và Vite, kết nối trực tiếp với các Admin APIs (`/api/v1/admin/...`) của Backend NestJS.

## Cài đặt & Chạy

```powershell
cd FE\admin-web
Copy-Item .env.example .env
npm ci
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`. Build production bằng:
```powershell
npm run build
```

## Cấu hình môi trường (`FE/admin-web/.env`)

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_USE_MOCK=false
```

- Không lưu access token quản trị vào biến `VITE_*`.
- Khi `VITE_USE_MOCK=false`, cổng quản trị yêu cầu đăng nhập bằng tài khoản có `role = ADMIN` (`POST /api/v1/auth/login`), lưu token trong `sessionStorage` và tự động làm mới token (`POST /api/v1/auth/refresh`) khi hết hạn.

## Các phân hệ quản trị đã kết nối Backend

| Phân hệ | API Backend sử dụng |
|---|---|
| Xác thực Admin | `POST /api/v1/auth/login`, `/refresh`, `/logout` |
| Quản lý nội dung | `GET/POST/PATCH/DELETE /api/v1/admin/news`, `/categories`, `/:id/publish`, `/:id/unpublish`, `/:id/feature` |
| Quản lý trận đấu | `GET/POST/PATCH/DELETE /api/v1/admin/matches`, `PUT /:id/events`, `PATCH /:id/confirm`, `GET /api/v1/matches/:id` |
| Quản lý đội hình | `GET/POST/PATCH /api/v1/admin/club/players`, `DELETE /api/v1/admin/players/:id`, `GET/POST/PATCH/DELETE /api/v1/admin/club/staff`, `PUT /api/v1/admin/matches/:id/lineups` |
| Quản lý cửa hàng & đơn hàng | `GET/POST/PATCH/DELETE /api/v1/admin/products`, `/categories`, `GET /api/v1/admin/orders`, `PATCH /api/v1/admin/orders/:id/status` |
| Dữ liệu tham chiếu | `GET /api/v1/admin/teams`, `GET /api/v1/admin/competitions` |
