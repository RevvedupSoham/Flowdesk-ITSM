FROM node:24-bookworm-slim
WORKDIR /app
COPY app ./app
COPY public ./public
COPY *.mjs package.json schema.sql ./
ENV NODE_ENV=production DATA_DIR=/var/data
CMD ["node","server.mjs"]
