# AI Assistance Disclosure

Tài liệu này khai báo mức độ sử dụng công cụ AI trong quá trình phát triển dự án **HAGL Fan Club** theo quy định Mục 5.3 của Assignment 3.

## Quy ước cấp độ đóng góp của AI

- **L0 — Independent Work**: Sinh viên tự thực hiện hoàn toàn không có sự hỗ trợ của AI.
- **L1 — AI-Assisted Work**: AI gợi ý, giải thích, rà soát hoặc hỗ trợ gỡ lỗi; sinh viên thực hiện phần việc chính.
- **L2 — AI-Generated with Substantial Student Contributions**: AI tạo một phần mã nguồn ban đầu; sinh viên chỉnh sửa, tích hợp, kiểm thử và xác minh đáng kể.
- **L3 — Predominantly AI-Generated Work**: AI tạo phần lớn nội dung với mức độ chỉnh sửa hạn chế.

## Bảng khai báo chi tiết

| Thành phần / Module | Công cụ AI & Cấp độ | Đóng góp của AI | Đóng góp & Kiểm chứng của Sinh viên | Thành viên phụ trách |
|---|---|---|---|---|
| Thiết kế UI/UX & Figma Prototype | Gemini — L1 | Gợi ý cấu trúc nội dung mẫu và kịch bản Usability Testing | Thiết kế toàn bộ màn hình, hệ thống màu "Pleiku Athletic Pulse", thực hiện kiểm thử người dùng | *(Điền tên thành viên)* |
| Backend Core (`auth`, `news`, `matches`, `competitions`, `club`) | Gemini — L1/L2 | Hỗ trợ rà soát DTO, kiểm tra bảo mật JWT và viết test case | Thiết kế Prisma schema, triển khai API, chạy migration và kiểm thử unit/e2e | *(Điền tên thành viên)* |
| Backend Store & Users (`products`, `orders`, `users`, `seed.mjs`) | Antigravity (Gemini) — L2 | Hỗ trợ sinh module Products/Orders/Users và script seed dữ liệu mẫu | Kiểm tra quy tắc tồn kho, chạy `nest build`, nạp dữ liệu và kiểm thử luồng đặt hàng | *(Điền tên thành viên)* |
| Mobile App UI & API Integration (`FE/src/`) | Antigravity (Gemini) — L2 | Đồng bộ API client (auto refresh token), cập nhật giao diện theo Figma mockup, xử lý SafeArea trên Android | Chạy kiểm thử thực tế trên thiết bị Android, điều chỉnh UX và xác minh kết nối Backend | *(Điền tên thành viên)* |
| Admin Web Portal (`FE/admin-web/`) | Antigravity (Gemini) — L2 | Đồng bộ Admin API, bổ sung màn hình đăng nhập Admin và các module quản lý Nội dung, Đội hình, Cửa hàng | Kiểm thử đăng nhập phân quyền `ADMIN`, thao tác CRUD và xác minh dữ liệu đồng bộ sang Mobile App | *(Điền tên thành viên)* |
| Tài liệu README & Báo cáo | Antigravity (Gemini) — L1 | Hỗ trợ chuẩn hóa cấu trúc README và rà soát yêu cầu Assignment 3 | Rà soát độ chính xác kỹ thuật, bổ sung minh chứng thực tế và kết quả đánh giá người dùng | *(Điền tên thành viên)* |

## Lưu ý xác minh

Mọi thay đổi được AI hỗ trợ đều đã được nhóm chạy kiểm tra trực tiếp trên môi trường PostgreSQL + NestJS Backend, Admin Web Portal và thiết bị Android thực tế trước khi hoàn thiện bản phát hành.
