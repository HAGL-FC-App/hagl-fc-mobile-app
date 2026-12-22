# HAGL Fan Club — Frontend (Mobile App & Admin Portal)

Frontend gồm **Mobile App** (React Native, Expo, TypeScript) và **Admin Web Portal** (React, Vite, TypeScript), kết nối trực tiếp với Backend NestJS + PostgreSQL tại `/api/v1`.

## Yêu cầu

- Node.js 20 trở lên và npm.
- Expo Go trên điện thoại Android/iOS hoặc Android Emulator / iOS Simulator.
- Backend NestJS đang chạy (local tại `http://localhost:8000/api/v1` hoặc URL server đã deploy).

## Cài đặt & Chạy Mobile App

```powershell
cd FE
Copy-Item .env.example .env
npm ci
npx expo start -c
```

Kiểm tra TypeScript:
```powershell
cd FE
npm run typecheck
```

### Cấu hình biến môi trường (`FE/.env`)

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000/api/v1
EXPO_PUBLIC_USE_MOCK=false
EXPO_PUBLIC_SENTRY_DSN=
```

### Giám sát ứng dụng (Sentry — Assignment 3 Mục 4.3)
- Ứng dụng tích hợp `@sentry/react-native` tại `FE/src/services/monitoring.ts`:
  - Tự động ghi nhận crash/exception, phiên sử dụng (`enableAutoSessionTracking`), luồng chuyển màn hình (`trackScreenView`), hành động chính (`trackEvent`) và lỗi/thời gian phản hồi API (`trackApiRequest`, `captureApiError`).
  - Tạo project React Native miễn phí tại https://sentry.io và dán `DSN` vào biến `EXPO_PUBLIC_SENTRY_DSN` trong `FE/.env` để kích hoạt.

- **Android Emulator**: `http://10.0.2.2:8000/api/v1`
- **iOS Simulator**: `http://localhost:8000/api/v1`
- **Thiết bị thật cùng Wi-Fi**: thay `10.0.2.2` bằng IP LAN máy chạy Backend (hoặc dùng Cloudflare Tunnel `https://<subdomain>.trycloudflare.com/api/v1` khi Wi-Fi chặn giao tiếp nội bộ).
- **Bản phát hành (APK)**: trỏ về URL Backend đã deploy (HTTPS).

> Khởi động lại Expo (`npx expo start -c`) mỗi khi thay đổi `FE/.env`.

## Danh sách API Backend Mobile App đang sử dụng

| Module | Method & Endpoint | Mục đích |
|---|---|---|
| Auth | `POST /api/v1/auth/register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password` | Xác thực & quản lý phiên JWT |
| Auth | `PATCH /api/v1/auth/change-password` | Đổi mật khẩu |
| Users | `GET /api/v1/users/me`, `PUT /api/v1/users/me` | Xem & cập nhật hồ sơ cá nhân |
| Home | `GET /api/v1/home`, `/home/featured-news` | Dữ liệu trang chủ & khoảnh khắc nổi bật |
| Matches | `GET /api/v1/matches?page=1&limit=100`, `GET /api/v1/matches/:id` | Lịch thi đấu, chi tiết, đội hình, sự kiện |
| Competitions | `GET /api/v1/competitions/:id/club-overview`, `/standings` | Phong độ 5 trận & bảng xếp hạng |
| Club | `GET /api/v1/club/players`, `/club/players/:id`, `GET /api/v1/club/staff` | Đội hình cầu thủ & ban huấn luyện HAGL |
| News | `GET /api/v1/news` | Tin tức chính thức của CLB |
| Products | `GET /api/v1/products`, `GET /api/v1/products/:id` | Danh mục & chi tiết sản phẩm HAGL Store |
| Orders | `GET /api/v1/orders`, `POST /api/v1/orders`, `POST /api/v1/orders/:id/cancel` | Đặt hàng, lịch sử & hủy đơn hàng |

## Build Android APK

```powershell
cd FE
npx eas build -p android --profile preview
```

## Cấu trúc thư mục

```text
FE/
├── src/
│   ├── components/    # Component dùng chung (common/, mobile/)
│   ├── hooks/         # React Query & Auth/Cart hooks
│   ├── layouts/       # MobileLayout (SafeArea), MobileStackLayout
│   ├── pages/mobile/  # Màn hình 5 phân hệ: home, matches, shop, team, account
│   ├── routes/        # Bottom Navigation 5 tab & Native Stack
│   ├── services/      # apiClient (auto refresh token) và các service API
│   ├── store/         # Zustand stores (authStore, cartStore, notificationStore)
│   ├── styles/        # Design System "Pleiku Athletic Pulse"
│   ├── types/         # TypeScript models
│   └── utils/         # Validation (Zod), formatters
└── admin-web/         # Admin Web Portal (xem FE/admin-web/README.md)
```
