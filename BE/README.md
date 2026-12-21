# Backend

## Docker

```powershell
cd BE
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up --build
```

API: `http://localhost:8000/api/v1`

Stop containers:

```powershell
docker compose down
```

## Local

```powershell
cd BE
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run start:dev
```
