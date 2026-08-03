FROM node:20-alpine
WORKDIR /app/services/order-service

COPY services/order-service/package.json ./
RUN npm install --omit=dev

COPY services/order-service/src ./src
COPY shared /app/shared

ENV NODE_ENV=production
EXPOSE 4002
CMD ["node", "src/index.js"]
