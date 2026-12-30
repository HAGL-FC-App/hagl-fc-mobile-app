# HAGL Fan Club — Mobile App, Admin Web Portal & Backend API

Ứng dụng di động dành cho cổ động viên CLB Bóng đá Hoàng Anh Gia Lai (HAGL FC), đi kèm hệ thống quản trị Admin Web Portal và REST API Backend.

## Android 1.2.1 · Bản thử trên nhánh Dung

**[Tải trực tiếp APK Android 1.2.1 (94,5 MB)](https://github.com/HAGL-FC-App/hagl-fc-mobile-app/releases/download/v1.2.1/HAGL-FC-1.2.1.apk)** — Không cần đăng nhập GitHub hay giải nén.

[Ghi chú phát hành và mã SHA-256](https://github.com/HAGL-FC-App/hagl-fc-mobile-app/releases/tag/v1.2.1) · [Admin Web](https://hagl-fc-api-2w22.onrender.com/admin/) · [API Render](https://hagl-fc-api-2w22.onrender.com/api/v1/home)

### Không cài APK mới thì có thấy dữ liệu mới không?

**Có, nếu APK đang dùng kết nối cùng API Render.** Khi có mạng và ứng dụng tải lại dữ liệu, bạn sẽ thấy các thay đổi ở những mục phiên bản đó đã hỗ trợ, gồm tin đã xuất bản, lịch thi đấu, tỷ số, hồ sơ cầu thủ và sản phẩm. Nếu màn hình vẫn hiện nội dung cũ, hãy đóng hẳn ứng dụng rồi mở lại. Các bản dùng dữ liệu mẫu cục bộ hoặc máy chủ khác sẽ không nhận cập nhật từ Render.

| Bản Android đang dùng | Tin tức trên trang chủ | Giao diện và tính năng |
| --- | --- | --- |
| 1.0.0 và 1.1.0 | Tối đa 20 tin mới nhất, dù máy chủ có 25 tin | Vẫn dùng giao diện của bản đã cài |
| 1.2.0 | Xem tối đa 25 tin bằng nút **Xem thêm tin** | Có liên kết đến bài gốc khi có nguồn, đã bỏ mục tiểu sử cầu thủ |
| 1.2.1 | Giữ cách xem tin của 1.2.0 | Thêm biểu tượng ứng dụng, màn hình khởi động và huy hiệu HAGL chính thức |

### Điểm mới khi nâng cấp

- **1.2.1** dùng [logo gốc từ website CLB HAGL](https://haglfc.vn/images/logo/hagl.png) trên trang chủ, đầu trang, màn hình đội bóng, thẻ và chi tiết trận đấu. Logo HAGL được đóng gói trong APK. Với các đội khác, ứng dụng hiển thị logo từ API nếu có và dùng chữ viết tắt khi ảnh không tải được.
- **1.2.0** hiển thị 10 tin đầu tiên và cho xem thêm từng nhóm tối đa 10 bài. Nút **Xem nguồn** mở bài viết gốc. Mục tiểu sử đã được gỡ khỏi giao diện cầu thủ.
- **1.1.0** cập nhật cách hiển thị mùa giải, vòng đấu và đội hình riêng của hai đội, đồng thời bổ sung hình thay thế khi thiếu ảnh cầu thủ.

### Dữ liệu trên Render và Admin Web

- Tại thời điểm phát hành 1.2.1, ứng dụng có 25 tin kèm ảnh, 47 trận đấu và 27 hồ sơ cầu thủ. Hai cầu thủ số 1 và 39 đã được bổ sung quốc tịch Việt Nam.
- [Tác vụ thu tin](https://github.com/HAGL-FC-App/hagl-fc-mobile-app/actions/workflows/news-review.yml) chạy theo lịch 6 giờ một lần. Tin mới vào Admin Web dưới dạng bản nháp. Chỉ các bài đã được quản trị viên xuất bản mới hiện trong ứng dụng, tối đa 25 bài mới nhất.
- Quản trị viên có thể bổ sung quốc tịch, ngày sinh, chiều cao, cân nặng và ảnh cầu thủ trong Admin Web. Tài khoản và đơn hàng hiện có được giữ nguyên khi cập nhật dữ liệu.

### Cài APK 1.2.1

1. Trên điện thoại Android, [tải HAGL-FC-1.2.1.apk](https://github.com/HAGL-FC-App/hagl-fc-mobile-app/releases/download/v1.2.1/HAGL-FC-1.2.1.apk).
2. Nếu đã cài bản thử trước, hãy chắc chắn bạn nhớ thông tin đăng nhập rồi gỡ bản cũ. Mỗi bản thử dùng khóa ký riêng nên Android không cho cài đè. Gỡ ứng dụng sẽ xóa dữ liệu lưu cục bộ trên điện thoại.
3. Mở `HAGL-FC-1.2.1.apk` trong thư mục tải xuống, chọn **Cài đặt** và đăng nhập lại bằng tài khoản cũ để xem đơn hàng đã lưu trên Render.

**Lưu ý cho bản thử.** Đơn COD chỉ dùng để mô phỏng. Không giao hàng hoặc thu tiền. Phục hồi mật khẩu cần cấu hình SMTP, URL đặt lại và bật `EXPO_PUBLIC_PASSWORD_RESET` khi build.

[Liên kết APK cũ trên Drive](https://drive.google.com/file/d/1R7rqHH7slxuB-7fYoR9huZwbFlYhf1Hw/view?usp=sharing) · [Các bản build](https://github.com/HAGL-FC-App/hagl-fc-mobile-app/actions/workflows/android-pilot.yml) · [Hướng dẫn bàn giao](docs/android-pilot.md) · [Sentry Dashboard](https://chien-1q.sentry.io/) · [Khai báo hỗ trợ AI](AI_ASSISTANCE.md)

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
