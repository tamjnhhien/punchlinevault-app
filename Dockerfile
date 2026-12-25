# The JavaScript output is the same on every CPU, so it is built once on the build
# machine's own architecture. Only the stages that hold native binaries are per-platform.
ARG NODE_IMAGE=node:22-alpine

FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund

FROM --platform=$BUILDPLATFORM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate \
  && npm run build \
  && rm -rf .next/standalone/node_modules/sharp .next/standalone/node_modules/@img \
  && npx esbuild prisma/seed.ts --bundle --platform=node --target=node22 --format=esm \
       --outfile=dist/seed.mjs \
       --banner:js="import{createRequire}from'node:module';const require=createRequire(import.meta.url);"

# Only the Prisma CLI, at the version in the lockfile, for `prisma migrate deploy`.
FROM ${NODE_IMAGE} AS migrator
WORKDIR /migrator
COPY package-lock.json /tmp/
RUN --mount=type=cache,target=/root/.npm \
  v() { node -p "require('/tmp/package-lock.json').packages['node_modules/$1'].version"; } \
  && npm init -y > /dev/null \
  && npm install --no-audit --no-fund "prisma@$(v prisma)" "dotenv@$(v dotenv)"

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  PORT=3000 \
  HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

COPY --from=migrator --chown=nextjs:nodejs /migrator/node_modules /migrator/node_modules
COPY --chown=nextjs:nodejs prisma.config.ts /migrator/
COPY --chown=nextjs:nodejs prisma/schema.prisma /migrator/prisma/schema.prisma
COPY --chown=nextjs:nodejs prisma/migrations /migrator/prisma/migrations
COPY --from=builder --chown=nextjs:nodejs /app/dist/seed.mjs /migrator/seed.mjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --chown=nextjs:nodejs public ./public
COPY --chown=nextjs:nodejs examples ./examples
COPY --chmod=755 docker-entrypoint.sh /usr/local/bin/

USER nextjs
EXPOSE 3000
# Node rather than wget: it ignores any HTTP_PROXY that Docker passes into the container.
HEALTHCHECK --interval=10s --timeout=6s --start-period=60s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "server.js"]
