# Builds the Angular app and serves it with nginx (non-root), which also proxies /api to the api service.
FROM --platform=$BUILDPLATFORM node:26.13.1-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
# Install scripts stay blocked as in development (DECISIONS.md); the prebuilt platform binaries are enough.
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

FROM nginxinc/nginx-unprivileged:1.31.1-alpine
ARG VERSION=dev
ARG REVISION=unknown
ARG CREATED=unknown
ARG SOURCE=unknown
LABEL org.opencontainers.image.title="coffeeshop-web" \
      org.opencontainers.image.version="$VERSION" \
      org.opencontainers.image.revision="$REVISION" \
      org.opencontainers.image.created="$CREATED" \
      org.opencontainers.image.source="$SOURCE"
# Picks up Alpine security fixes released after the base tag (CI's Trivy gate fails on fixable CRITICAL vulnerabilities).
USER root
RUN apk upgrade --no-cache
COPY security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist/web/browser /usr/share/nginx/html
USER 101
EXPOSE 8080
