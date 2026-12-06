FROM node:26-alpine AS build
WORKDIR /src/EZMailer/web
COPY --from=hauth-lib / /src/hauth-lib
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL VITE_HAUTH_ISSUER VITE_HAUTH_CLIENT_ID
RUN npm run build

FROM nginxinc/nginx-unprivileged:alpine
COPY <<'CONF' /etc/nginx/conf.d/default.conf
server {
    listen 8080;
    root /usr/share/nginx/html;
    server_tokens off;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location ~* \.(?:js|css|woff2?|ttf|eot|svg|png|jpe?g|gif|ico|webp)$ {
        try_files $uri =404;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
CONF
COPY --from=build /src/EZMailer/web/dist /usr/share/nginx/html
EXPOSE 8080
