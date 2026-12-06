FROM node:26-alpine AS build
WORKDIR /src/EZMailer
COPY --from=hauth-lib / /src/hauth-lib
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /src/EZMailer
COPY --from=hauth-lib / /src/hauth-lib
COPY --from=build /src/EZMailer/package.json ./
COPY --from=build /src/EZMailer/node_modules node_modules
COPY --from=build /src/EZMailer/dist dist
USER node
ENV APP_PORT=4300
EXPOSE 4300
CMD ["sh", "-c", "npm run --silent migration:run && exec node dist/main.js"]
