FROM node:20-alpine
WORKDIR /app/services/notification-service

COPY services/notification-service/package.json ./
RUN npm install --omit=dev

COPY services/notification-service/src ./src
COPY shared /app/shared

ENV NODE_ENV=production
EXPOSE 4004
CMD ["node", "src/index.js"]
