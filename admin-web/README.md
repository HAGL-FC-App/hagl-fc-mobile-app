# HAGL Fan Club Admin Web

Standalone React + TypeScript admin portal. Start it with:

```powershell
cd admin-web
npm install
npm run dev
```

The portal uses browser-local mock data by default. Set `VITE_USE_MOCK=false` and
`VITE_API_BASE_URL` in an `admin-web/.env.local` file to connect the documented
REST endpoints in `src/services/adminApi.ts` when the backend is available.

Match edits, result updates, and publishing are separate actions. In mock mode,
new and changed data is marked as simulated and stored in local storage; saving
a result does not publish it to the fan app.
