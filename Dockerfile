# syntax=docker/dockerfile:1

# ---- test: runs the unit tests (not part of the final image) ----
# docker build --target test -t english-grammar-quest:test .
FROM node:24-alpine AS test
WORKDIR /app
COPY package.json ./
COPY js ./js
COPY tests ./tests
COPY content ./content
RUN npm test

# ---- runtime: static files served by nginx (no build step needed) ----
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY index.html manifest.webmanifest sw.js /usr/share/nginx/html/
# Everything in content/ is served: content/index.json lists the books, and each lesson file is a JSON file.
COPY content /usr/share/nginx/html/content
COPY css /usr/share/nginx/html/css
COPY fonts /usr/share/nginx/html/fonts
COPY js /usr/share/nginx/html/js
COPY icons /usr/share/nginx/html/icons
COPY .well-known /usr/share/nginx/html/.well-known

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
