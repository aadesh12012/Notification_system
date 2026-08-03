# Notification System — Real-Time Order & Delivery Tracking

An event-driven microservices platform (inspired by food-delivery apps) that demonstrates
Kafka-based service decoupling and real-time, deduplicated push notifications over WebSocket.

## Architecture

```
user-service ──┐
order-service ─┼─► Kafka topics ─► notification-service ─► WebSocket ─► React frontend
delivery-service┘                        │
                                          ├─► MongoDB (notification log)
                                          ├─► Redis (event dedupe)
                                          └─► notification.dlq (failed events)
```

- **user-service** (`:4001`) — registers users, emits `user.registered`. MongoDB-backed.
- **order-service** (`:4002`) — places orders, manages status transitions, emits
  `order.placed` / `order.status_updated`. MongoDB-backed.
- **delivery-service** (`:4003`) — registers agents, assigns them to orders, tracks
  live location, emits `agent.assigned` / `agent.location_updated`. MongoDB-backed.
- **notification-service** (`:4004`) — consumes all events, deduplicates via Redis
  (`SETNX` with 24h TTL on `event_id`), persists a notification log to MongoDB, and
  pushes real-time updates to connected clients via Socket.IO. Failed messages are
  routed to the `notification.dlq` Kafka topic instead of crashing the consumer.
- **frontend** — Vite + React + Tailwind SPA for registering customers/agents, placing
  orders, assigning deliveries, simulating live location updates, and viewing a live
  notification feed (toasts + history).

All services use **MongoDB** (NoSQL) for storage, **Kafka** (KRaft mode, no ZooKeeper)
for eventing, and **Redis** for deduplication.

## Prerequisites

- Docker Desktop (with Docker Compose v2)

## Run everything

```bash
docker compose up --build
```

This starts Kafka (+ topic auto-creation), Kafka UI, MongoDB, Redis, all four
microservices, and the frontend.

| Service              | URL                              |
|----------------------|-----------------------------------|
| Frontend             | http://localhost:5173             |
| User Service API     | http://localhost:4001             |
| Order Service API    | http://localhost:4002             |
| Delivery Service API | http://localhost:4003             |
| Notification Service | http://localhost:4004             |
| Kafka UI             | http://localhost:8081             |

## Local frontend development (hot reload)

```bash
cd frontend
npm install
npm run dev
```

The dev server reads API URLs from `frontend/.env` (already pointed at the
docker-compose port mappings above).

## Demo flow

1. Open the frontend, go to **Customers** → register a user → it becomes "active".
2. Go to **Delivery** → register a delivery agent.
3. Go to **Orders** → place an order as the active customer.
4. Back in **Delivery**, assign the agent to the new order, then use
   **Simulate movement** / **Mark delivered** to trigger location & completion events.
5. Watch the **Notifications** tab (and toast popups) update in real time as each
   Kafka event (`order.placed`, `order.status_updated`, `agent.assigned`,
   `agent.location_updated`) is consumed and pushed over WebSocket.

## Key design points

- **Idempotent consumption**: every event carries a unique `event_id`; the
  notification service uses Redis `SET NX EX` to guarantee at-most-once processing
  even if Kafka redelivers a message.
- **Dead-letter queue**: any consumer error is caught and the raw message is
  forwarded to `notification.dlq` with error details, so the main consumer loop
  never blocks or crashes.
- **Per-user WebSocket rooms**: the frontend connects with `?user_id=...`; the
  server joins that socket to a `user:<id>` room and emits directly to it.
- **Shared contracts**: `shared/kafkaTopics.js` centralizes topic names and
  `shared/schemas/*.json` documents the JSON Schema for every event type.

## Repository layout

```
shared/               kafka topic constants + JSON event schemas
infra/kafka-init/      topic auto-creation script
services/
  user-service/
  order-service/
  delivery-service/
  notification-service/
frontend/              React + Vite + Tailwind SPA
docker-compose.yml
```
