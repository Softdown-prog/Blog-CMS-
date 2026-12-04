FROM node:24-bookworm-slim AS web
WORKDIR /build/web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY apps/web/ ./
COPY apps/api/src/editorial/ /build/api/src/editorial/
RUN npm run build

FROM node:24-bookworm-slim AS api
WORKDIR /build/api
COPY apps/api/package.json apps/api/package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY apps/api/ ./
RUN npm run build && npm prune --omit=dev --ignore-scripts --no-audit --no-fund

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3000 CMS_WEB_DIR=/app/web
WORKDIR /app
COPY --from=api /build/api/dist ./dist
COPY --from=api /build/api/node_modules ./node_modules
COPY --from=web /build/web/dist/blog-web/browser ./web
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health',{signal:AbortSignal.timeout(2000)}).then(async r=>{if(!r.ok||(await r.json()).status!=='ok')process.exitCode=1}).catch(()=>{process.exitCode=1})"]
CMD ["node", "dist/main.js"]
