FROM node:20-alpine AS build
WORKDIR /app

ARG VITE_USER_API
ARG VITE_ORDER_API
ARG VITE_DELIVERY_API
ARG VITE_NOTIFICATION_API
ENV VITE_USER_API=$VITE_USER_API \
    VITE_ORDER_API=$VITE_ORDER_API \
    VITE_DELIVERY_API=$VITE_DELIVERY_API \
    VITE_NOTIFICATION_API=$VITE_NOTIFICATION_API

COPY package.json package-lock.json* ./
RUN npm install

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
