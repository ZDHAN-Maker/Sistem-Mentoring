# syntax=docker/dockerfile:1
# Membangun landing page + aplikasi React, lalu menyajikannya lewat Caddy (HTTPS otomatis).

FROM node:22-alpine AS app
WORKDIR /src
COPY Front-end/package.json Front-end/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY Front-end/ ./
ARG VITE_API_URL
ARG VITE_LANDING_URL
ARG VITE_TURN_URL=
ARG VITE_TURN_USERNAME=
ARG VITE_TURN_CREDENTIAL=
RUN npm run build

FROM node:22-alpine AS landing
WORKDIR /src
COPY Landing-page/package.json Landing-page/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY Landing-page/ ./
ARG VITE_API_URL
ARG VITE_APP_URL
ARG VITE_LANDING_URL
ARG VITE_CONTACT_URL=
ARG VITE_TERMS_URL=
ARG VITE_PRIVACY_URL=
RUN npm run build

FROM caddy:2-alpine
COPY docker/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=app /src/dist /srv/app
COPY --from=landing /src/dist /srv/landing
