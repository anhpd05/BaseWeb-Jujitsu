# Web quản trị (Next.js) — one container of the docker compose stack (báo cáo kiến trúc, mục 5.1).
# nginx routes app.<domain> here; the container listens on 3100 inside the Docker network only.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_VENUE_URL
# Không truyền --build-arg NEXT_PUBLIC_REAL_SERVICES (vd. identity) thì image trả lời mọi request bằng mock.
ARG NEXT_PUBLIC_REAL_SERVICES
# Domain công khai cho sitemap.xml / robots.txt (sinh lúc build); bỏ trống thì dùng https://anhpddev.com.
ARG SITE_URL
# Gateway thật mà /api/* của chính web chuyển tới (rewrites trong next.config.ts, ghi vào bản build). Image chấm tại sân
# (BE-Jujitsu/docker-compose.venue.yml) đặt biến này và để trống NEXT_PUBLIC_API_URL; lúc chạy cũng phải đặt lại để
# proxy.ts và trang công khai render phía server đọc được.
ARG DEV_API_PROXY_TARGET
ENV DOCKER_BUILD=1 NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL NEXT_PUBLIC_VENUE_URL=$NEXT_PUBLIC_VENUE_URL NEXT_PUBLIC_REAL_SERVICES=$NEXT_PUBLIC_REAL_SERVICES SITE_URL=$SITE_URL DEV_API_PROXY_TARGET=$DEV_API_PROXY_TARGET NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production PORT=3100 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
RUN addgroup -S web && adduser -S web -G web
COPY --from=build --chown=web:web /app/.next/standalone ./
COPY --from=build --chown=web:web /app/.next/static ./.next/static
COPY --from=build --chown=web:web /app/public ./public
USER web
EXPOSE 3100
CMD ["node", "server.js"]
