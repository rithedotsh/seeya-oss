# Seeya self-hosted image. Prebuilt: ghcr.io/rithesh-commits/seeya. Build: docker build -t seeya .
# Easiest way to run it is docker compose (see docker-compose.yml and README).
# Nothing about your install is baked in: SITE_URL and every other setting are read when
# the container starts, so the same image works for any domain.

FROM node:22-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_OUTPUT=standalone
RUN pnpm build

FROM node:22-slim AS run
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    ALBUM_LOCAL_DIR=/data/album
WORKDIR /app
RUN groupadd --system seeya && useradd --system --gid seeya seeya \
 && mkdir -p /data/album && chown -R seeya:seeya /data
COPY --from=build --chown=seeya:seeya /app/.next/standalone ./
COPY --from=build --chown=seeya:seeya /app/.next/static ./.next/static
COPY --from=build --chown=seeya:seeya /app/public ./public
COPY --from=build --chown=seeya:seeya /app/assets ./assets
COPY --from=build --chown=seeya:seeya /app/db ./db
COPY --from=build --chown=seeya:seeya /app/scripts/migrate.mjs ./scripts/migrate.mjs
# Optional demo party: docker compose exec app node scripts/seed-demo.mjs
COPY --from=build --chown=seeya:seeya /app/scripts/seed-demo.mjs ./scripts/seed-demo.mjs
COPY --from=build --chown=seeya:seeya /app/scripts/demo ./scripts/demo
USER seeya
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
# Apply any new database migrations, then start the server.
CMD ["sh", "-c", "node scripts/migrate.mjs && node server.js"]
