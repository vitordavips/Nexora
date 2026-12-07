# Contexto de build = raiz do repositório (precisa de packages/shared).
FROM node:22-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend --workspace @nexora/shared --include-workspace-root --ignore-scripts
COPY packages/shared packages/shared
COPY backend backend
RUN cd backend && npx prisma generate && npm run build

FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend --workspace @nexora/shared --include-workspace-root --omit=dev --ignore-scripts
COPY backend/prisma backend/prisma
RUN cd backend && npx prisma generate
COPY --from=build /app/backend/dist backend/dist
USER node
WORKDIR /app/backend
EXPOSE 3000
# Aplica migrations pendentes e sobe a API.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
