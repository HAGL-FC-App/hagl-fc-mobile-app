FROM node:22-bookworm-slim AS build

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY nest-cli.json tsconfig*.json ./
COPY src ./src
RUN npm run build

FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/package.json ./package.json

COPY admin-web ./admin-web

EXPOSE 8000

CMD ["sh", "-ec", "npm run prisma:deploy; if [ \"$SEED_EMPTY_DB\" = true ]; then node prisma/seed.mjs --empty-only; fi; if [ \"$RENDER_SERVICE_ID\" = srv-dcmi4bei0phs738jk51g ]; then node prisma/import-vleague.mjs; node prisma/publish-news.mjs; node prisma/club-release.mjs; unset HAGL_ADMIN_ONCE; fi; exec node dist/main.js"]
