# HAGL Fan Club 1.0.0 · Bản thử Android

## Dành cho người thử

1. Nhận **HAGL-FC.apk** trực tiếp từ nhóm. Nếu nhận tệp ZIP, giải nén trước. Trên Android 13, chạm vào APK và xác nhận cài đặt. Chỉ cấp quyền cài từ nguồn đã xác minh, rồi tắt lại quyền sau khi cài.
2. Mở app khi có Internet. Lần mở đầu có thể cần chờ máy chủ khởi động. Nếu tải thất bại, thử lại sau khoảng một phút.
3. Dùng biệt danh và email giả riêng, ví dụ `fan-p01-458@example.org` (thay mã và số cho mỗi người). Dùng mật khẩu mới dài 8–72 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt. Có thể bỏ trống điện thoại khi đăng ký. Bản thử chưa gửi mail khôi phục mật khẩu.
4. Đơn COD chỉ dùng để thử. Không giao hàng, chuyển khoản hoặc thu tiền. Khi app hỏi địa chỉ, dùng dữ liệu giả như “Địa chỉ thử nghiệm 01” và “0900000000”. Không nhập thông tin cá nhân thật. Hủy đơn sau khi kiểm tra.
5. Gửi phản hồi cho người điều phối. Ghi tên màn hình, thao tác, kết quả mong đợi và điều thực tế xảy ra. Che email, tên, địa chỉ và số điện thoại trong ảnh.

## Dành cho nhóm

Trước khi mời 5 người ngoài nhóm, một thành viên cần tải đúng APK và tự cài trên Android 13 (API 33). Kiểm tra cả Wi-Fi và mạng di động khi tắt Metro và máy chủ local. Chưa dùng kết quả trình duyệt để kết luận APK hoạt động.

- Dùng cùng một tệp và mã SHA-256 cho cả 5 người. Kiểm tra mã trên Windows bằng `Get-FileHash .\HAGL-FC.apk -Algorithm SHA256`.
- Xin phép trước khi chụp ảnh hay ghi hình. Dùng mã P01 đến P05, không lưu mật khẩu, token hoặc thông tin giao hàng. Lưu kết quả riêng, không đưa dữ liệu cá nhân lên GitHub.
- Mời từng người tự tìm trận sắp tới, xem đội hình trận đã kết thúc, đọc một tin, tìm cầu thủ, chọn sản phẩm, đăng ký và đặt đơn. Đóng mở app, kiểm tra lịch sử và hủy đơn.
- Ghi theo từng tác vụ trong [mẫu quan sát](pilot-observations.csv). Ghi nhận mức cần hỗ trợ, khó khăn và đề xuất. Hỏi về độ dễ dùng, hữu ích và hài lòng theo thang 1–5. Không điền kết quả thay người tham gia.
- Nếu cần dữ liệu Sentry, thêm biến Actions **EXPO_PUBLIC_SENTRY_DSN** trước khi build, xác minh sự kiện `screen_view` và `api_result` từ một máy nội bộ. Không đặt token quản trị trong biến public. DSN thêm sau khi build không có tác dụng với APK cũ.
- Đối chiếu tỷ lệ hoàn thành độc lập với lỗi hoặc độ trễ API. Tạo issue cho vướng mắc, sửa và kiểm tra lại cùng tác vụ khi khả thi.

## Bàn giao và triển khai

- GitHub Actions → Android pilot → chọn lượt chạy thành công → tải artifact theo commit. ZIP chứa APK, `commit.txt` và `SHA256SUMS`. Nhóm tải khi đăng nhập GitHub và chia sẻ riêng APK cho người thử. Artifact có thời hạn. Trong lần phát hành chính thức cần tạo đường dẫn tải bền vững.
- Workflow chạy khi thay đổi app hoặc workflow trên Dung hay main. Mỗi lần chạy tạo khóa ký thử riêng trên runner. Muốn thay bằng bản khác có chữ ký khác, gỡ app cũ trước, thao tác này xóa dữ liệu local. Dùng EAS với cùng một khóa được nhóm quản lý khi cần nâng cấp tại chỗ.
- API dùng [Render](https://hagl-fc-api-2w22.onrender.com/api/v1/home). Blueprint đọc `render.yaml` ở nhánh Dung, service chạy từ `BE`. Docker áp dụng migration trước khi chạy API. Dữ liệu mẫu chỉ khởi tạo khi chưa có người dùng và đội bóng. Không chạy lệnh seed thủ công trên dữ liệu đang sử dụng.
- Sau merge, giữ dịch vụ hiện tại và xác minh nguồn triển khai trước khi xóa nhánh Dung. Chuyển nguồn Blueprint và web service sang main nếu muốn triển khai các thay đổi từ main. Kiểm tra lại URL trong workflow và FE/eas.json nếu đổi dịch vụ. Không tạo database thứ hai. Theo dõi hạn 30 ngày của Postgres Free trong Dashboard và lên kế hoạch trước ngày chấm.
- PR #10 chưa tích hợp. Nếu thay đổi thứ tự merge, rà soát lại `BE/src/modules/orders/orders.service.ts`, kiểm thử tồn kho, hủy đơn, phân trang sản phẩm và trạng thái admin trước khi phát hành.

## Kiểm tra nội bộ đã thực hiện

- Backend build, TypeScript, 28 unit test và 1 E2E kiểm tra route gốc trên PostgreSQL cục bộ.
- PostgreSQL riêng với dữ liệu mẫu. Chạy seed hai lần, kiểm tra hai đội hình dự kiến gồm 22 vị trí. Thử hai yêu cầu đồng thời cho một sản phẩm còn một chiếc và hai lượt hủy cùng đơn. Mỗi thao tác chỉ thành công một lần, tồn kho khôi phục đúng.
- Expo Web với API Render. Năm tab tải dữ liệu, đăng ký qua giỏ hàng, tạo đơn COD, hủy, tải lại trang và đọc lại đơn đã hủy từ API. Đây là kiểm tra của nhóm, không tính vào 5 người thử ngoài nhóm.
- Kiểm tra điều hướng trên Expo Web ở kích thước 390 × 850. Mở [thông báo](qa-web/updates.png) và chi tiết tin, lọc [trận sắp diễn ra](qa-web/upcoming.png), xem [đội hình trận đã kết thúc](qa-web/lineup.png) và tìm hồ sơ cầu thủ theo số áo 25. Đây là ảnh trình duyệt với dữ liệu minh họa.
