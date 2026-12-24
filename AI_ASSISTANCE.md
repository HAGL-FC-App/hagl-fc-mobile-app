# AI Assistance Disclosure

Tài liệu khai báo mức độ sử dụng AI trong quá trình phát triển mã nguồn theo Mục 5.3 của Assignment 3.

## Cấp độ đóng góp của AI

- **L1 — AI-Assisted Work**: AI gợi ý, giải thích, rà soát hoặc hỗ trợ gỡ lỗi; sinh viên thực hiện phần việc chính.
- **L2 — AI-Generated with Substantial Student Contributions**: AI tạo một phần mã nguồn ban đầu; sinh viên chỉnh sửa, tích hợp, kiểm thử và xác minh đáng kể.

## Chi tiết khai báo

| Thành phần | Công cụ AI & Cấp độ | Đóng góp của AI | Đóng góp & Xác minh của Sinh viên | Thành viên phụ trách |
|---|---|---|---|---|
| **Backend** | Gemini — L1/L2 | Hỗ trợ thiết kế cấu trúc API, sinh khung các module xử lý nghiệp vụ và viết test | Thiết kế database, hoàn thiện logic xử lý, chạy migration và kiểm thử API với PostgreSQL | *(Thành viên Backend 1 & 2)* |
| **Frontend (Mobile App)** | Antigravity (Gemini) — L2 | Hỗ trợ đồng bộ API client, tích hợp công cụ giám sát Sentry và hoàn thiện giao diện các màn hình | Tùy chỉnh giao diện, kết nối dữ liệu thực tế, kiểm tra TypeScript và kiểm thử trực tiếp trên thiết bị Android | Nguyễn Minh Chiến, Đặng Đình Thiên Quân |
| **Web Portal (Admin)** | Antigravity (Gemini) — L2 | Hỗ trợ đồng bộ API quản trị và xây dựng khung giao diện các phân hệ quản lý | Kiểm thử phân quyền đăng nhập Admin, thao tác thêm/sửa/xóa dữ liệu và xác minh đồng bộ sang Mobile App | Nguyễn Minh Chiến, Đặng Đình Thiên Quân |

## Nhánh Dung · Thử nghiệm Android trên Render

Dũng phụ trách phạm vi triển khai và bản thử. Công cụ sử dụng là OpenAI Codex. Mức đóng góp tạm ghi L3 đối với phần mã mới do công cụ tạo dưới đây, không áp dụng cho toàn bộ ứng dụng. Cần cập nhật theo đóng góp thực tế của từng thành viên sau khi rà soát.

| Phạm vi | Hỗ trợ của Codex | Quyết định và xác minh |
|---|---|---|
| render.yaml, BE/Dockerfile, BE/prisma/seed.mjs | Cấu hình Render, migration, dữ liệu mẫu và đội hình dự kiến | Dũng chọn Render Free, PostgreSQL mới, nhánh riêng. Công cụ kiểm tra triển khai và phản hồi API. |
| BE/src/modules/orders/orders.service.ts, BE/test | Kiểm soát tồn kho, hủy đơn, kiểm thử đồng thời, sửa kiểu HTTP trong bài E2E | Công cụ chạy test tự động và đối chiếu kết quả trên database thử. |
| FE/src, FE/eas.json, FE/check-api.cjs, .github/workflows/android-pilot.yml | Chỉnh luồng đặt hàng, trạng thái sản phẩm và tài khoản, thông báo, cấu hình API và quy trình tạo APK | Dũng yêu cầu bản thử trước merge và để cấu hình Sentry sau. Công cụ kiểm tra TypeScript và luồng mua hàng qua Expo Web với Render. |

Nhóm cần tự review các thay đổi, giải thích thiết kế, xác minh APK trên Android 13 và ghi minh chứng thực tế trước khi nộp. Các bài kiểm tra do công cụ chạy không thay thế phần kiểm chứng trực tiếp của sinh viên.
