# Backend

## Chạy bằng Docker

```powershell
cd BE
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up --build -d
```

API: `http://localhost:8000/api/v1`

Mailpit: `http://localhost:8025`

```powershell
docker compose down
```

## Chạy local

```powershell
cd BE
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run prisma:generate
npm run prisma:deploy
npm run start:dev
```

## API

- Auth: register, login, refresh, logout, forgot/reset password, change password.
- News: public read APIs and admin CRUD.
- Matches: `GET /matches`, `GET /matches/:id` (schedule, scores, events, lineups).
