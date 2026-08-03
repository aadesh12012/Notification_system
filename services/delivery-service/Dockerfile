FROM node:20-alpine
WORKDIR /app/services/delivery-service

COPY services/delivery-service/package.json ./
RUN npm install --omit=dev

COPY services/delivery-service/src ./src
COPY shared /app/shared

ENV NODE_ENV=production
EXPOSE 4003
CMD ["node", "src/index.js"]
