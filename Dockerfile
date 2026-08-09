# syntax=docker/dockerfile:1.7

ARG NODE_VERSION=24.18.0

FROM node:${NODE_VERSION}-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# better-sqlite3 is deliberately compiled here, against the target Linux
# image and Node ABI. The host node_modules directory is never copied.
FROM base AS deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci \
  && npm rebuild better-sqlite3 --build-from-source \
  && node -e "const Database=require('better-sqlite3'); const db=new Database(':memory:'); db.prepare('select 1').get(); db.close()" \
  && npm cache clean --force

# This stage is used only for first-time database bootstrap and backup/restore
# tooling. It is not part of the production runtime image.
FROM deps AS migrator
COPY . .
RUN mkdir -p /app/data

FROM migrator AS builder
# Build-time URL is non-secret and is used only while Next renders the build.
# Runtime Better Auth values are supplied by Compose through .env.
ENV BETTER_AUTH_URL=http://localhost:3000 \
    BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000
RUN npm run db:migrate
RUN BETTER_AUTH_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))")" npm run build

FROM node:${NODE_VERSION}-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs \
  && mkdir -p /app/data \
  && chown nextjs:nodejs /app/data

# Next standalone output plus the static assets it references are the only
# application files copied into the runtime image.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# The SQLite helper scripts are operational tooling, not application source.
COPY --from=migrator --chown=nextjs:nodejs /app/ops ./ops
COPY --from=migrator --chown=nextjs:nodejs /app/migrations ./migrations
COPY --from=migrator --chown=root:root /app/ops/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

RUN chmod 0555 /usr/local/bin/docker-entrypoint.sh /app/ops/*.sh

VOLUME ["/app/data"]
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/en').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
