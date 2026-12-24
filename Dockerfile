FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY app ./app
COPY build.mjs ./
COPY public ./public
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/public ./public
COPY app ./app
COPY package.json server.mjs ./
USER node
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node","server.mjs"]
