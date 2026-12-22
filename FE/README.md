# HAGL Fan Club — Frontend

Frontend gồm ứng dụng HAGL Fan Club trên mobile (React Native, Expo, TypeScript) và Admin Portal trên web (React, Vite, TypeScript). Backend dự kiến dùng NestJS, Prisma và PostgreSQL; khi backend chưa sẵn sàng, cả hai frontend chạy bằng dữ liệu mô phỏng.

## Yêu cầu

- Node.js 20 trở lên và npm.
- Expo Go hoặc Android Studio/iOS Simulator để chạy ứng dụng mobile trên thiết bị giả lập.
- Backend NestJS và PostgreSQL chỉ cần khi muốn kiểm tra kết nối API.

## Cài đặt

Mở terminal tại thư mục `FE`:

```powershell
cd FE
npm ci
```

### Chạy Mobile App

```powershell
cd FE
npm start
```

Hoặc dùng lệnh `npm run android` / `npm run ios` để mở emulator/simulator đã cài đặt. Quét QR bằng Expo Go để chạy trên thiết bị thật; thiết bị và máy chạy Metro cần cùng mạng khi dùng chế độ LAN.

Kiểm tra TypeScript:

```powershell
cd FE
npm run typecheck
```

### Chạy Admin Portal

Mở terminal thứ hai:

```powershell
cd FE\admin-web
npm ci
npm run dev
```

Mở URL Vite in trong terminal (mặc định `http://localhost:5173`). Tạo bản build production bằng `npm run build`.

## Dữ liệu và cấu hình API

Mặc định mobile và Admin sử dụng mock data; dữ liệu Admin mock được lưu trên trình duyệt bằng `localStorage`. Các bản ghi mô phỏng được đánh dấu để không bị nhầm là dữ liệu trận đấu thật.

### Mobile

Tạo `FE/.env` từ `.env.example`:

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000/api/v1
EXPO_PUBLIC_USE_MOCK=true
```

- Android Emulator: `10.0.2.2` trỏ về máy host.
- iOS Simulator: thường dùng `http://localhost:8000/api/v1`.
- Thiết bị thật: thay host bằng địa chỉ LAN của máy chạy backend.
- Chỉ đổi `EXPO_PUBLIC_USE_MOCK=false` sau khi backend có các API cần thiết bên dưới. Khởi động lại Expo sau khi đổi biến môi trường.

API prefix thống nhất theo BE là `/api/v1` (chuỗi `/api/v11` trong tài liệu thiết kế là lỗi gõ). Mobile API client xử lý response envelope hiện tại của backend:

```json
{
  "statusCode": 200,
  "message": "Request successful.",
  "data": [],
  "timestamp": "2026-01-01T00:00:00.000Z",
  "path": "/api/v1/matches"
}
```

Các API FE sử dụng:

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | `/api/v1/matches?page=1&limit=100` | Lịch thi đấu; FE ưu tiên LIVE, trận sắp tới gần nhất, rồi trận đã kết thúc gần nhất |
| GET | `/api/v1/matches/:id` | Chi tiết trận đấu |
| GET | `/api/v1/matches/:id/lineups` | Đội hình |
| GET | `/api/v1/matches/:id/events` | Timeline sự kiện |
| GET | `/api/v1/news` | Danh sách tin đã xuất bản |
| GET | `/api/v1/moments` | Stories/Moments trên Home |

`GET /api/v1/home` trong thiết kế BE là endpoint tổng hợp tùy chọn; FE hiện tải trận, tin tức và khoảnh khắc độc lập để mỗi khu vực có loading/error state riêng.

### Admin Web

Tạo `FE/admin-web/.env.local` khi chuyển sang API:

```dotenv
VITE_USE_MOCK=false
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Admin adapter gửi Bearer token đọc từ `sessionStorage` với key `hagl-admin-access-token`. Portal hiện chưa có màn hình đăng nhập; cần bổ sung luồng đăng nhập để lưu token do API xác thực cấp trước khi bật chế độ API. Không đặt access token có quyền quản trị vào `VITE_*` environment variables vì các biến này được đóng gói và hiển thị trong browser.

Các API Admin được FE dự kiến sử dụng:

| Method | Endpoint | Mục đích |
|---|---|---|
| GET | `/api/v1/admin/matches` | Danh sách trận cho Admin |
| POST | `/api/v1/admin/matches` | Tạo trận |
| GET | `/api/v1/admin/matches/:id` | Chi tiết trận, bao gồm bản nháp |
| PATCH | `/api/v1/admin/matches/:id` | Sửa thông tin trận |
| DELETE | `/api/v1/admin/matches/:id` | Xóa trận |
| PUT | `/api/v1/admin/matches/:id/result` | Lưu tỷ số và danh sách sự kiện như một thao tác |
| PATCH | `/api/v1/admin/matches/:id/publish` | Xuất bản kết quả lên Fan App |
| GET | `/api/v1/admin/activity-logs` | Nhật ký thao tác chỉ đọc |
| GET | `/api/v1/teams`, `/api/v1/competitions`, `/api/v1/players` | Tra cứu ID khi tạo trận/lưu sự kiện |

FE chuyển `SCHEDULED` từ BE thành `UPCOMING` trên giao diện. Trận chưa diễn ra không hiển thị tỷ số; trạng thái LIVE từ API chỉ được xem là dữ liệu thật khi BE trả `isSimulation: false`. Nếu BE không xác nhận nguồn LIVE, UI giữ trạng thái đó là mô phỏng.

## Đối chiếu BE và phần còn cần hoàn thiện

Trong `BE/src/app.module.ts` hiện chỉ đăng ký `NewsModule`; controller matches, home, moments và Admin matches chưa được triển khai. Vì vậy chế độ mock là chế độ chạy đầy đủ hiện tại. Admin Dashboard chỉ lấy số trận từ API; các metric nội dung/cầu thủ/store, dữ liệu chờ duyệt và cảnh báo vẫn là demo trong mock mode, còn module nội dung chưa có CRUD UI. Chế độ API không hiển thị số liệu demo cho các phần này. Chỉ cần bổ sung các nội dung dưới đây để hoàn thành luồng FE đã phân công:

1. **Matches (bắt buộc):** triển khai public list/detail/lineups/events và các route Admin trong bảng trên. API list/detail Admin cũng cần có `GET /admin/matches` và `GET /admin/matches/:id`, hiện bản thiết kế mới liệt kê POST/PATCH/DELETE. Dùng `PATCH` cho cập nhật như quy ước API chung.
2. **Kết quả và xuất bản (bắt buộc):** thiết kế BE chưa có API lưu kết quả nguyên tử hoặc thao tác xuất bản. FE cần `PUT /admin/matches/:id/result` để lưu tỷ số+sự kiện cùng nhau và `PATCH /admin/matches/:id/publish` để chỉ công khai sau khi Admin xác nhận. Trước khi xuất bản, public API không được trả kết quả/event nháp.
3. **Moment/Story (bắt buộc cho Stories trên Home):** chưa có model hoặc endpoint. Bổ sung tối thiểu model chứa tiêu đề, mô tả, URL media, loại media, thời điểm xuất bản và trạng thái; public `GET /moments`. CRUD Admin chỉ cần nếu phạm vi quản trị bao gồm biên tập Moments.
4. **Dữ liệu trận:** Prisma `Match` hiện chưa có `round`, dấu thời gian cập nhật live hoặc cờ mô phỏng. Bổ sung `round`, `updatedAt`/`liveDataUpdatedAt` và `isSimulation` (hoặc trường tương đương) để FE hiển thị đúng. Chỉ trả `matchMinute`/`liveDataUpdatedAt` khi có nguồn cập nhật thực tế. Không cần thêm bảng thống kê/đối đầu nếu chưa có nguồn dữ liệu xác thực; FE chỉ hiển thị các phần này khi API cung cấp dữ liệu.
5. **Activity Log:** Admin FE có màn hình nhật ký, nhưng BE hiện chưa có model hoặc `GET /admin/activity-logs`. Nếu yêu cầu nhật ký vẫn thuộc phạm vi bàn giao, cần lưu log ở các thao tác quản trị và cung cấp API chỉ đọc; nếu không, bỏ mục nhật ký khỏi phạm vi Admin thay vì dùng dữ liệu mẫu trong chế độ API.
6. **Xác thực Admin:** BE hiện có `AdminJwtGuard`, nhưng API đăng nhập trong thiết kế chưa được đăng ký triển khai. Cần hoàn thành login trả access token và một màn đăng nhập FE trước khi mở Admin Portal ra khỏi môi trường mock.

API Home tổng hợp không bắt buộc vì các endpoint nội dung/trận có thể tải độc lập; không cần thêm endpoint chỉ để lặp lại dữ liệu đã có. API tin tức public/Admin đã có controller trong BE. Story/Moment và matches là các thiếu hụt chức năng rõ ràng; những thông tin phong độ, đối đầu, thống kê chỉ nên bổ sung khi có dữ liệu thực.

## Cấu trúc thư mục

```text
FE/
  src/          Mobile App (Expo)
  admin-web/    Admin Portal (Vite)
```
