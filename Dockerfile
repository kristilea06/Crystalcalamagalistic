# Production image: build the Vite frontend, then serve the built frontend and the
# API from one Express process (server/serve.js) so the owner cookie stays first-party.
# The journal data lives in /app/data — mount a persistent volume there.

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY --from=build /app/web/dist ./web/dist
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["node", "server/serve.js"]
