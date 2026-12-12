# Docker Course Notes: React + Tailwind + shadcn/ui site, built from the markdown notes.
#
#   docker build -t docker-notes .
#   docker run --rm -p 8080:8080 docker-notes      → http://localhost:8080
#
# The build context is the project root, because the site reads ../docker-*.md at build time.

# ── Stage 1: build the static site ─────────────────────────────────────────────
FROM node:24-slim AS build
WORKDIR /app/web

# Dependencies first: this layer stays cached until package*.json change (chapter 060)
COPY web/package.json web/package-lock.json ./
# (no BuildKit-only features, so the legacy builder used by old docker-compose v1 works too)
RUN npm ci --no-audit --no-fund && npm cache clean --force

# The notes (content) and the app source
COPY docker-*.md /app/
COPY web/ ./
RUN npm run build

# ── Stage 2: serve it with unprivileged nginx (chapters 061 and 065) ───────────
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

LABEL org.opencontainers.image.title="docker-course-notes" \
      org.opencontainers.image.description="Docker course notes: fundamentals to advanced"

COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html

# Runs as the non-root "nginx" user (uid 101) and listens on 8080, so no root is needed to bind
USER 101
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
