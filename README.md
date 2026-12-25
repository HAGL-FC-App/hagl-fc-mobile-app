# HAGL Fan Club — Mobile App, Admin Web Portal & Backend API

Ứng dụng di động dành cho cổ động viên CLB Bóng đá Hoàng Anh Gia Lai (HAGL FC), đi kèm hệ thống quản trị Admin Web Portal và REST API Backend.

## Bản thử Android 1.0.0

[Hướng dẫn cài đặt, kiểm thử và bàn giao](docs/android-pilot.md) · [Các bản build](https://github.com/HAGL-FC-App/hagl-fc-mobile-app/actions/workflows/android-pilot.yml) · [API Render](https://hagl-fc-api-2w22.onrender.com/api/v1/home) · [Sentry Dashboard](https://chien-1q.sentry.io/)

Bản thử dùng dữ liệu minh họa và chỉ nhận đơn COD mô phỏng. Không giao hàng hay thu tiền. Phục hồi mật khẩu cần cấu hình SMTP, URL đặt lại và bật EXPO_PUBLIC_PASSWORD_RESET khi build. Xem [khai báo hỗ trợ AI](AI_ASSISTANCE.md) cho thay đổi trên nhánh Dung.

Đường dẫn file apk cho người dùng thử ứng dụng: [APK](https://drive.google.com/file/d/1R7rqHH7slxuB-7fYoR9huZwbFlYhf1Hw/view?usp=sharing)

## Cấu trúc dự án

```text
hagl-fc-mobile-app/
├── BE/                 # Backend REST API (NestJS + Prisma + PostgreSQL)
├── FE/                 # Mobile App (React Native + Expo + TypeScript)
│   └── admin-web/      # Admin Web Portal (React + Vite + TypeScript)
├── AI_ASSISTANCE.md    # Khai báo sử dụng AI theo quy định Assignment 3
└── README.md           # Tài liệu tổng quan dự án
```

## Tính năng đã triển khai

### 1. Mobile App (`FE/`)
- **Trang chủ (`Home`)**: Khoảnh khắc Pleiku, Hero Match Card, Promo Banner, Tin tức nổi bật có nguồn tham chiếu, widget Tiếp lửa Phố Núi.
- **Trận đấu (`Matches`)**: Lọc theo trạng thái (`Tất cả`, `Trực tiếp`, `Sắp diễn ra`, `Đã kết thúc`) và giải đấu; Chi tiết trận đấu với đồng hồ đếm ngược, đặt nhắc lịch thông báo (`expo-notifications`), phong độ 5 trận, sân bóng chiến thuật hiển thị đội hình ra sân & dự bị, dòng thời gian sự kiện và thống kê trận đấu.
- **Cửa hàng (`Shop`)**: Danh mục sản phẩm chính hãng, tìm kiếm/lọc, chi tiết sản phẩm (Sticky Bottom Bar *Thêm vào giỏ hàng / Mua ngay*), Yêu thích, Giỏ hàng (tự động tính Freeship từ 500.000đ), đặt hàng (`POST /api/v1/orders`) và hủy đơn (`POST /api/v1/orders/:id/cancel`).
- **Đội tuyển (`Team`)**: Danh sách cầu thủ theo vị trí, tìm kiếm theo tên/số áo, Hồ sơ cầu thủ chi tiết, theo dõi & bình chọn MVP, danh sách Ban huấn luyện (`GET /api/v1/club/staff`).
- **Tài khoản (`Account`)**: Đăng nhập / Đăng ký / Quên mật khẩu / Đặt lại mật khẩu / Đổi mật khẩu (`JWT Access + Refresh Token`), Thẻ hội viên điện tử, Chỉnh sửa hồ sơ (`PUT /api/v1/users/me`), Quản lý đơn hàng và Cài đặt thông báo.
- **System States**: Skeleton Loading, Empty States, Error States, Offline Banner (`NetInfo`), Toast thông báo, Confirmation Dialog và Safe Area cho Android/iOS.

### 2. Admin Web Portal (`FE/admin-web/`)
- **Xác thực Admin**: Đăng nhập bằng tài khoản role `ADMIN`, tự động làm mới access token qua refresh token.
- **Dashboard**: Tổng quan số liệu bài viết, trận đấu, cầu thủ, sản phẩm và danh sách bài viết nháp chờ duyệt.
- **Quản lý nội dung**: CRUD bài viết tin tức, duyệt/xuất bản (`publish`/`unpublish`), gắn tin nổi bật (`feature`).
- **Quản lý trận đấu**: CRUD trận đấu, cập nhật tỷ số & dòng thời gian sự kiện, xác nhận & xuất bản kết quả (`confirm`).
- **Quản lý đội hình**: CRUD cầu thủ, ban huấn luyện và sắp xếp đội hình trận đấu (`PUT /api/v1/admin/matches/:id/lineups`).
- **Quản lý cửa hàng & đơn hàng**: CRUD sản phẩm (hình ảnh, size, tồn kho) và cập nhật trạng thái đơn hàng.
- **Nhật ký hoạt động**: Theo dõi lịch sử thao tác quản trị chỉ đọc.

### 3. Backend API (`BE/`)
- Prefix thống nhất: `/api/v1`
- Các module: `auth`, `users`, `home`, `news`, `matches`, `competitions`, `club`, `products`, `orders`.
- Response chuẩn hóa qua `ApiResponseInterceptor` và `HttpExceptionFilter`.

## Hướng dẫn chạy nhanh (Local Development)

### Bước 1: Chạy Backend & Database (`BE/`)
```powershell
cd BE
Copy-Item .env.example .env
# Đặt hai JWT secret riêng biệt, mỗi giá trị ít nhất 32 ký tự.
# Khi chạy trực tiếp trên máy, dùng cổng PostgreSQL mà docker compose công bố.
docker compose up -d postgres mailpit
npm ci
npm run prisma:generate
npm run prisma:deploy
npm run start:dev
```
API chạy tại `http://localhost:8000/api/v1`.

### Bước 2: Tạo tài khoản Admin & nạp dữ liệu mẫu
```powershell
# Đăng ký tài khoản
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/auth/register" -Method Post -ContentType "application/json" -Body '{"fullName":"Admin HAGL","email":"admin@haglfc.vn","password":"Hagl@2026","phone":"0912345678"}'

# Mở Prisma Studio đổi cột role của user thành ADMIN
cd BE
npm run prisma:studio

# Nạp dữ liệu mẫu (Đội bóng, Cầu thủ, BHL, Trận đấu, Tin tức, Sản phẩm)
node prisma/seed.mjs
```

### Bước 3: Chạy Admin Web Portal (`FE/admin-web/`)
```powershell
cd FE\admin-web
Copy-Item .env.example .env
npm ci
npm run dev
```
Mở trình duyệt tại `http://localhost:5173`.

### Bước 4: Chạy Mobile App (`FE/`)
```powershell
cd FE
Copy-Item .env.example .env
# Cập nhật EXPO_PUBLIC_API_BASE_URL trong FE/.env (10.0.2.2 cho Android Emulator, hoặc IP LAN / HTTPS URL cho thiết bị thật)
npm ci
npx expo start -c
```

## Build Android APK (EAS Build)
Cấu hình build APK nằm trong [FE/eas.json](FE/eas.json):
```powershell
cd FE
npx eas-cli@latest build -p android --profile preview
```

## Tài liệu chi tiết từng phân hệ
- [Backend README](BE/README.md)
- [Frontend Mobile README](FE/README.md)
- [Admin Web Portal README](FE/admin-web/README.md)
- [AI Assistance Disclosure](AI_ASSISTANCE.md)
