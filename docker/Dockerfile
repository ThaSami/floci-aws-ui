# syntax=docker/dockerfile:1.7-labs

# ---------- Stage 1: build the static SPA ----------
FROM node:20-alpine AS builder

WORKDIR /app

# Install deps with a clean lock — leverage Docker layer caching by copying
# package.json + package-lock.json first.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# Copy the rest of the source and produce the static export at ./out.
COPY . .
RUN npm run build

# ---------- Stage 2: nginx runtime ----------
FROM nginx:1.27-alpine AS runtime

# Drop the default site, install our template + entrypoint.
RUN rm -f /etc/nginx/conf.d/default.conf
COPY docker/nginx.conf.template /etc/nginx/templates/floci.conf.template
COPY docker/entrypoint.sh /docker-entrypoint.d/30-floci-config.sh
RUN chmod +x /docker-entrypoint.d/30-floci-config.sh

# Static bundle from the builder stage.
COPY --from=builder /app/out /usr/share/nginx/html

# Defaults — every one of these is overridable at `docker run` time:
#   FLOCI_ENDPOINT       Internal address nginx proxies to (compose: http://floci:4566)
#   FLOCI_DISPLAY_URL    What the UI shows in the top bar and SDK snippets
#   FLOCI_DEFAULT_REGION AWS region the SDK clients claim
ENV FLOCI_ENDPOINT=http://localhost:4566 \
    FLOCI_DISPLAY_URL=http://localhost:4566 \
    FLOCI_DEFAULT_REGION=us-east-1

EXPOSE 8080

# nginx:alpine's stock entrypoint runs /docker-entrypoint.d/*.sh in order then
# execs nginx. Our entrypoint hook (30-floci-config.sh) renders the template
# and writes /_floci/config.js — both are pure side effects, no need to
# override CMD.
