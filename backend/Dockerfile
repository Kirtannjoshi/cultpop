# ─── Production Dockerfile for CultPop Express API ────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY . .

# Run as non-root user
USER node

EXPOSE 5000

CMD ["node", "server.js"]

