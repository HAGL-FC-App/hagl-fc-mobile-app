# HAGL FC Backend

REST API cho ứng dụng HAGL FC, xây dựng bằng NestJS, Prisma và PostgreSQL.

## Yêu cầu

- **Docker:** Docker Desktop với Docker Compose v2.
- **Chạy local:** Node.js 22.x, npm và PostgreSQL 16.

## Chạy bằng Docker

Từ thư mục repository:

```powershell
Set-Location BE
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up --build -d
docker compose ps
```

Docker tự chạy migration khi backend khởi động.

- API: `http://localhost:8000/api/v1`
- Mailpit: `http://localhost:8025`
- Log backend: `docker compose logs -f backend`
- Dừng service: `docker compose down` (giữ lại database volume)

## Chạy local

Có thể dùng PostgreSQL cài trên máy hoặc chạy PostgreSQL và Mailpit bằng Docker:

```powershell
Set-Location BE
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d postgres mailpit
```

Nếu dùng PostgreSQL trong Docker, đặt `DATABASE_URL` trong `.env` trỏ đến `127.0.0.1:5433`. Nếu dùng PostgreSQL cài trên máy, tạo database `hagl_fc` và cập nhật `DATABASE_URL` theo cấu hình của bạn. Với backend local, đặt `SMTP_HOST=127.0.0.1`.

```powershell
npm ci
npm run prisma:generate
npm run prisma:deploy
npm run start:dev
```

API: `http://localhost:8000/api/v1`

## Cấu hình và dữ liệu

- `.env.example` chứa cấu hình phát triển. Đổi JWT secrets và mật khẩu mẫu trước khi triển khai.
- Prisma schema: `prisma/schema.prisma`; migrations: `prisma/migrations/`.
- Không có dữ liệu bóng đá hoặc tài khoản Admin mặc định. Đăng ký tài khoản, cấp role `ADMIN` trong database phát triển, rồi tạo đội HAGL với `isPrimaryClub: true`.
- Các API cần đội chính sẽ trả `503` cho đến khi HAGL được cấu hình.

## Cấu trúc

```text
prisma/                 Schema, migrations và seed.mjs (dữ liệu mẫu)
src/
├── auth/               Xác thực JWT, Refresh Token và phân quyền
├── common/             Response chuẩn hóa và xử lý lỗi dùng chung
├── modules/
│   ├── home/           Trang chủ
│   ├── news/           Tin tức & chuyên mục
│   ├── matches/        Trận đấu, đội hình, sự kiện, xác nhận kết quả
│   ├── competitions/   Đội bóng, giải đấu, bảng xếp hạng, phong độ
│   ├── club/           Cầu thủ và ban huấn luyện
│   ├── products/       Sản phẩm HAGL Store, phân loại & tồn kho
│   ├── orders/         Đặt hàng, hủy đơn & quản lý đơn hàng
│   └── users/          Hồ sơ cá nhân người dùng (/users/me)
├── prisma/             PrismaService dùng chung
├── app.module.ts
└── main.ts
test/                   E2E tests
```

## Nạp dữ liệu mẫu

Sau khi tạo tài khoản Admin, chạy lệnh sau để nạp dữ liệu mẫu (Đội bóng HAGL `isPrimaryClub: true`, giải LPBank V.League 1, cầu thủ, ban huấn luyện, trận đấu, tin tức và sản phẩm HAGL Store):

```powershell
node prisma/seed.mjs
```

## Lệnh thường dùng

```powershell
npm test
npm run lint
npm run build
npm run prisma:studio
```

API dùng prefix `/api/v1`. Football APIs ưu tiên HAGL; Teams, Competitions và lịch đấu theo giải có thể trả về dữ liệu toàn giải. Admin APIs yêu cầu access token role `ADMIN`.
