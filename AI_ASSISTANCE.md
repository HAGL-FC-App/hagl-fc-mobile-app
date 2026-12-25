# AI Assistance Disclosure

Tài liệu khai báo mức độ sử dụng AI trong quá trình phát triển mã nguồn theo Mục 5.3 của Assignment 3.

## Cấp độ đóng góp của AI

- **L1 — AI-Assisted Work**: AI gợi ý, giải thích, rà soát hoặc hỗ trợ gỡ lỗi; sinh viên thực hiện phần việc chính.
- **L2 — AI-Generated with Substantial Student Contributions**: AI tạo một phần mã nguồn ban đầu; sinh viên chỉnh sửa, tích hợp, kiểm thử và xác minh đáng kể.

## Chi tiết khai báo

| Thành phần | Công cụ AI & Cấp độ | Đóng góp của AI | Đóng góp & Xác minh của Sinh viên | Thành viên phụ trách |
|---|---|---|---|---|
| **Backend** | Gemini — L2 | Hỗ trợ thiết kế cấu trúc API, sinh khung các module xử lý nghiệp vụ và viết test | Thiết kế database, hoàn thiện logic xử lý, chạy migration và kiểm thử API với PostgreSQL | Trần Hữu Nguyên Sơn, Nguyễn Minh Phúc |
| **Frontend (Mobile App)** | Antigravity (Gemini) — L2 | Hỗ trợ đồng bộ API client, tích hợp công cụ giám sát Sentry và hoàn thiện giao diện các màn hình | Tùy chỉnh giao diện, kết nối dữ liệu thực tế, kiểm tra TypeScript và kiểm thử trực tiếp trên thiết bị Android | Nguyễn Minh Chiến, Đặng Đình Thiên Quân |
| **Web Portal (Admin)** | Antigravity (Gemini) — L2 | Hỗ trợ đồng bộ API quản trị và xây dựng khung giao diện các phân hệ quản lý | Kiểm thử phân quyền đăng nhập Admin, thao tác thêm/sửa/xóa dữ liệu và xác minh đồng bộ sang Mobile App | Nguyễn Minh Chiến, Đặng Đình Thiên Quân |
| **Triển khai Render & Android Pilot** | OpenAI Codex — L2 | Sinh cấu hình `render.yaml`, `BE/Dockerfile`, `BE/prisma/seed.mjs`, workflow build APK và luồng kiểm tra tồn kho | Quyết định cấu hình Render Free, chạy kiểm thử tự động; nhóm rà soát và kiểm chứng trực tiếp trên Android | Nguyễn Đăng Dũng |
| **Tổng hợp báo cáo LaTeX** | Antigravity (Gemini) — L1 | Hỗ trợ định dạng cấu trúc LaTeX từ dữ liệu thật của nhóm | Cung cấp số liệu khảo sát, ảnh Sentry và tự rà soát toàn bộ nội dung trước khi nộp | Nguyễn Minh Chiến, Đặng Đình Thiên Quân |

## Chi tiết phạm vi Triển khai & Thử nghiệm Android trên Render

Phần triển khai Render và bản thử Android do **Nguyễn Đăng Dũng** phụ trách với hỗ trợ của OpenAI Codex (mức **L2**):

| Phạm vi | Hỗ trợ của Codex | Quyết định và xác minh |
|---|---|---|
| `render.yaml`, `BE/Dockerfile`, `BE/prisma/seed.mjs` | Cấu hình Render, migration, dữ liệu mẫu và đội hình dự kiến | Nguyễn Đăng Dũng chọn Render Free, thiết lập PostgreSQL và kiểm tra triển khai cùng phản hồi API. |
| `BE/src/modules/orders/orders.service.ts`, `BE/test` | Kiểm soát tồn kho, hủy đơn, kiểm thử đồng thời, sửa kiểu HTTP trong bài E2E | Chạy test tự động và đối chiếu kết quả trên database thử. |
| `FE/src`, `FE/eas.json`, `FE/check-api.cjs`, `.github/workflows/android-pilot.yml` | Chỉnh luồng đặt hàng, trạng thái sản phẩm và tài khoản, thông báo, cấu hình API và quy trình tạo APK | Thiết lập bản thử, kiểm tra TypeScript và xác minh luồng mua hàng qua Expo Web với Render, sau đó nhóm kiểm chứng trên Android thật. |

Nhóm cần tự review các thay đổi, giải thích thiết kế, xác minh APK trên Android 13 và ghi minh chứng thực tế trước khi nộp. Các bài kiểm tra do công cụ chạy không thay thế phần kiểm chứng trực tiếp của sinh viên.
