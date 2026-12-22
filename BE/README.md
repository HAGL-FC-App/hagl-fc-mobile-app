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
- Public matches: `GET /matches`, `GET /matches/:id` (HAGL fixtures and results).
- Squad: `GET /club/players`, `GET /club/players/:id`, `GET /club/staff`.
- Standings: `GET /competitions/:competitionId/standings` returns the league table and marks HAGL; `/club-overview` returns HAGL form, rank, next/live match, recent results, and points gap to top three.
- Admin football: manage teams, competitions, matches, HAGL roster/staff, match lineups, and events. Mark HAGL with `isPrimaryClub: true`; only confirmed finished scores count in standings. Editing a result requires confirming it again.
