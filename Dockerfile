FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY scripts ./scripts
COPY src ./src
RUN npm run build

FROM node:24-alpine
COPY --from=build /app/dist/henmiss.mjs /app/
USER node
ENTRYPOINT ["node", "/app/henmiss.mjs"]
