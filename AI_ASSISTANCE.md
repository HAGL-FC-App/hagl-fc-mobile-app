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
