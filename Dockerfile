# Seeya self-hosted image. Build:  docker build -t seeya .
# Easiest way to run it is docker compose (see docker-compose.yml and README).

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
# Used for link previews on pages built ahead of time. Set it to your public address.
ARG SITE_URL=http://localhost:3000
ENV SITE_URL=$SITE_URL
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
# Apply any new database migrations, then start the server.
CMD ["sh", "-c", "node scripts/migrate.mjs && node server.js"]
