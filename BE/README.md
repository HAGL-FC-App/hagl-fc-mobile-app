# HAGL FC Backend

Backend REST API cho ứng dụng HAGL FC, được xây dựng bằng NestJS, Prisma ORM và PostgreSQL.

Repository hiện đang ở giai đoạn setup dự án và database. Phạm vi triển khai thuộc trách nhiệm của Thành viên 1:

- Trang chủ
- Tin tức và danh mục tin
- Trận đấu và giải đấu
- Đội bóng
- Cầu thủ
- Ban huấn luyện
- Đội hình và diễn biến trận đấu

Các model Account và E-commerce đã được thiết kế trong Prisma Schema để thống nhất database chung. Các API và service của thành viên 2 chưa được triển khai trong giai đoạn này.

## Yêu cầu môi trường

- Node.js 22 trở lên
- npm
- Docker Desktop hoặc PostgreSQL 16

## Cài đặt

```bash
cd BE
npm install
Copy-Item .env.example .env
npm run prisma:generate
```

Trong terminal khác với PowerShell, sao chép file bằng `cp .env.example .env`.

## Khởi tạo PostgreSQL bằng Docker

```bash
docker compose up -d postgres
```

Sau đó tạo migration/database:

```bash
npm run prisma:migrate -- --name init
npm run start:dev
```

API chạy tại `http://localhost:8000/api/v1`.

Nếu PostgreSQL đã có sẵn, cập nhật `DATABASE_URL` trong `.env` rồi chạy lại migration.

## Prisma

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:deploy
npm run prisma:studio
```

Quy tắc database:

- Chỉ dùng một `prisma/schema.prisma` chung.
- Chỉ thay đổi model thuộc domain của mình sau khi thống nhất với thành viên còn lại.
- Một người chịu trách nhiệm tích hợp migration khi có thay đổi schema tập thể.
- Không tạo nhiều `PrismaClient`; các module sử dụng `PrismaService` global.

## Cấu trúc thư mục

```text
src/
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts
├── app.module.ts
├── app.controller.ts
├── app.service.ts
└── main.ts
prisma/
└── schema.prisma
docker-compose.yml
.env.example
```

## Database nhóm nghiệp vụ

### Người dùng và xác thực

`users`, `user_addresses`, `refresh_tokens`, `user_favorites`

### Đội bóng và trận đấu

`teams`, `competitions`, `matches`, `players`, `staff`, `match_lineups`, `match_events`

### Tin tức

`news_categories`, `news`, `news_sources`

### Cửa hàng

`categories`, `products`, `product_variants`, `product_images`

### Đơn hàng

`orders`, `order_items`

## Quy ước API

- Base URL: `/api/v1`
- Trao đổi dữ liệu bằng JSON
- Danh sách hỗ trợ `page` và `limit`
- API quản trị yêu cầu JWT và quyền `ADMIN`
- Tạo đơn hàng và thao tác tồn kho phải dùng database transaction
