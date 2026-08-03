FROM node:20-alpine
WORKDIR /app/services/user-service

COPY services/user-service/package.json ./
RUN npm install --omit=dev

COPY services/user-service/src ./src
COPY shared /app/shared

ENV NODE_ENV=production
EXPOSE 4001
CMD ["node", "src/index.js"]
