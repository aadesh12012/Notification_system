# Zomato-Style Real-Time Notification System (Apache Kafka based)

## 1. Project Overview

Build a **real-time notification system** for a food-delivery-style platform. Users register with **name, email, and phone number**. The system sends notifications for:

1. **Registration confirmation** (welcome notification)
2. **Order events** (order placed, confirmed, preparing, out for delivery, delivered, cancelled)
3. **Delivery agent info** (agent assigned, agent live location updates, agent contact info)

The backbone of the system is **Apache Kafka**, used as the event streaming/message broker connecting microservices in a decoupled, asynchronous, and scalable way.

This document is written to be directly consumable by an AI coding agent (e.g. Claude Code) to scaffold and implement the full project. It contains functional requirements, non-functional requirements, architecture, Kafka topic design, event schemas, database schema, API contracts, and a suggested folder structure/implementation plan.

---

## 2. Actors

| Actor | Description |
|---|---|
| **User (Customer)** | Registers, places orders, receives notifications |
| **Restaurant/Vendor** | Accepts/prepares order, updates order status |
| **Delivery Agent** | Gets assigned to order, updates live status/location |
| **Admin/System** | Monitors events, triggers system-level notifications |
| **Notification Service** | Consumes Kafka events and delivers notifications (email/SMS/push) |

---

## 3. Functional Requirements (FR)

### FR-1: User Registration
- FR-1.1: User can register with `name`, `email`, `phone_number`.
- FR-1.2: Email and phone must be validated (format + uniqueness).
- FR-1.3: On successful registration, a `user.registered` event is published to Kafka.
- FR-1.4: Notification Service consumes this event and sends a **Welcome Notification** (email + SMS/push) with user's name and account details.
- FR-1.5: User receives a unique `user_id` used in all future events.

### FR-2: Order Placement
- FR-2.1: Registered user can place an order (select restaurant, items, quantity, address).
- FR-2.2: On order creation, an `order.placed` event is published to Kafka with order details.
- FR-2.3: Notification Service sends an **Order Placed notification** to the user (order ID, items, amount, ETA).
- FR-2.4: Restaurant service consumes `order.placed` to begin preparation workflow.

### FR-3: Order Status Updates
- FR-3.1: Order status transitions: `PLACED → CONFIRMED → PREPARING → READY_FOR_PICKUP → OUT_FOR_DELIVERY → DELIVERED` (or `CANCELLED` at any stage before delivery).
- FR-3.2: Each transition publishes an `order.status_updated` event containing `order_id`, `user_id`, `old_status`, `new_status`, `timestamp`.
- FR-3.3: Notification Service sends a notification to the user on every status change.
- FR-3.4: Notifications must include contextual info (e.g., "Your food is being prepared", "Out for delivery, ETA 20 mins").

### FR-4: Delivery Agent Assignment & Tracking
- FR-4.1: When an order reaches `READY_FOR_PICKUP`, a Delivery Service assigns a delivery agent.
- FR-4.2: An `agent.assigned` event is published containing `agent_id`, `agent_name`, `agent_phone`, `agent_vehicle_number`, `order_id`, `user_id`.
- FR-4.3: Notification Service sends the user the **Delivery Agent Info notification** (agent name, phone, photo if available, vehicle number).
- FR-4.4: Delivery agent app periodically publishes `agent.location_updated` events (`agent_id`, `order_id`, `lat`, `lng`, `timestamp`).
- FR-4.5: Notification/Tracking Service consumes location events and pushes live-tracking updates to the user (via WebSocket/push, not necessarily email/SMS — real-time channel only).

### FR-5: Notification Delivery Channels
- FR-5.1: System must support multiple channels: **Email**, **SMS**, **Push Notification** (and optionally in-app WebSocket).
- FR-5.2: User can (optionally) set channel preferences (all channels default ON at registration).
- FR-5.3: Each notification attempt is logged with delivery status (`SENT`, `FAILED`, `RETRIED`).

### FR-6: Notification History
- FR-6.1: User can view a history/log of all notifications received (order updates, agent info, etc.) via an API.
- FR-6.2: Notifications are persisted in a database (not just transient).

### FR-7: Failure Handling
- FR-7.1: Failed notification deliveries must be retried (configurable retry count/backoff).
- FR-7.2: Events that repeatedly fail processing go to a **Dead Letter Queue (DLQ)** topic for manual inspection.

---

## 4. Non-Functional Requirements (NFR)

| ID | Requirement |
|---|---|
| NFR-1 | System must handle high-throughput bursts (e.g., lunch/dinner order spikes) — Kafka partitioning must support horizontal scaling of consumers. |
| NFR-2 | End-to-end latency from event publish → notification delivered should be < 3–5 seconds for critical events (order status, agent assigned). |
| NFR-3 | System must be **at-least-once** delivery guaranteed for notifications (idempotent consumers to avoid duplicate notifications). |
| NFR-4 | Services must be loosely coupled — each microservice only knows Kafka topics, not other services directly. |
| NFR-5 | All events must be schema-validated (use JSON Schema or Avro + Schema Registry). |
| NFR-6 | System should be containerized (Docker) and orchestrable (Docker Compose for dev, Kubernetes-ready for prod). |
| NFR-7 | Sensitive data (email, phone) must be handled per basic data-privacy practices (no plaintext logging of PII in production logs). |
| NFR-8 | Observability: structured logging, metrics (consumer lag, throughput), and tracing across services. |
| NFR-9 | Notification Service must be independently scalable (multiple consumer instances in a consumer group). |

---

## 5. High-Level Architecture

```
                         ┌────────────────────┐
                         │   Client (Web/App)  │
                         └─────────┬───────────┘
                                   │ REST/WebSocket
                 ┌─────────────────┼─────────────────────┐
                 │                 │                      │
        ┌────────▼───────┐ ┌───────▼────────┐   ┌────────▼────────┐
        │  User Service    │ │  Order Service │   │ Delivery Service │
        │ (register/login) │ │ (place/status) │   │ (agent assign)   │
        └────────┬─────────┘ └───────┬────────┘   └────────┬─────────┘
                 │ publish            │ publish             │ publish
                 ▼                    ▼                     ▼
        ┌───────────────────────────────────────────────────────────┐
        │                        Apache Kafka                        │
        │  Topics: user.registered, order.placed,                    │
        │  order.status_updated, agent.assigned,                     │
        │  agent.location_updated, notification.dlq                  │
        └───────────────────────────┬─────────────────────────────────┘
                                     │ consume
                          ┌──────────▼───────────┐
                          │  Notification Service │
                          │ (email/SMS/push/ws)   │
                          └──────────┬─────────────┘
                                     │
               ┌─────────────────────┼─────────────────────┐
               ▼                     ▼                     ▼
        ┌─────────────┐     ┌─────────────┐        ┌───────────────┐
        │ Email Provider│    │ SMS Provider│        │ Push/WebSocket │
        │ (SES/SendGrid)│    │ (Twilio etc)│        │   Gateway      │
        └─────────────┘     └─────────────┘        └───────────────┘
```

### Microservices
1. **User Service** — registration, auth, profile, publishes `user.registered`.
2. **Order Service** — order placement + status lifecycle, publishes `order.placed`, `order.status_updated`.
3. **Delivery Service** — agent assignment + location updates, publishes `agent.assigned`, `agent.location_updated`.
4. **Notification Service** — Kafka consumer(s), sends notifications via Email/SMS/Push/WebSocket, persists notification logs.
5. **(Optional) Restaurant Service** — consumes `order.placed`, drives status transitions.

---

## 6. Kafka Topic Design

| Topic Name | Producer | Consumer(s) | Key | Partitions (suggested) |
|---|---|---|---|---|
| `user.registered` | User Service | Notification Service | `user_id` | 3 |
| `order.placed` | Order Service | Notification Service, Restaurant Service | `order_id` | 6 |
| `order.status_updated` | Order Service / Restaurant Service | Notification Service | `order_id` | 6 |
| `agent.assigned` | Delivery Service | Notification Service | `order_id` | 3 |
| `agent.location_updated` | Delivery Agent App | Notification/Tracking Service | `order_id` | 6 (high frequency) |
| `notification.dlq` | Notification Service (on failure) | Manual/Ops consumer | `event_id` | 1 |

**Notes:**
- Partition key should ensure ordering per entity (e.g., all events for one `order_id` go to the same partition → preserves order-of-status-transitions).
- Use **Schema Registry** (Confluent) with **Avro** or enforce **JSON Schema** validation at producer level for NFR-5.
- Consumer group: `notification-service-group` with multiple instances for horizontal scale (NFR-9).

---

## 7. Event Schemas (JSON)

### 7.1 `user.registered`
```json
{
  "event_id": "uuid",
  "event_type": "user.registered",
  "timestamp": "2026-08-02T10:00:00Z",
  "data": {
    "user_id": "uuid",
    "name": "Rahul Sharma",
    "email": "rahul@example.com",
    "phone_number": "+919999999999"
  }
}
```

### 7.2 `order.placed`
```json
{
  "event_id": "uuid",
  "event_type": "order.placed",
  "timestamp": "2026-08-02T10:05:00Z",
  "data": {
    "order_id": "uuid",
    "user_id": "uuid",
    "restaurant_id": "uuid",
    "restaurant_name": "Spice Villa",
    "items": [
      { "item_name": "Paneer Butter Masala", "quantity": 2, "price": 220 }
    ],
    "total_amount": 440,
    "delivery_address": "House 12, Sector 5, Delhi",
    "estimated_delivery_time_mins": 35
  }
}
```

### 7.3 `order.status_updated`
```json
{
  "event_id": "uuid",
  "event_type": "order.status_updated",
  "timestamp": "2026-08-02T10:15:00Z",
  "data": {
    "order_id": "uuid",
    "user_id": "uuid",
    "old_status": "CONFIRMED",
    "new_status": "PREPARING",
    "message": "Your food is being prepared"
  }
}
```

### 7.4 `agent.assigned`
```json
{
  "event_id": "uuid",
  "event_type": "agent.assigned",
  "timestamp": "2026-08-02T10:25:00Z",
  "data": {
    "order_id": "uuid",
    "user_id": "uuid",
    "agent_id": "uuid",
    "agent_name": "Suresh Kumar",
    "agent_phone": "+919888888888",
    "vehicle_number": "DL 8S AB 1234"
  }
}
```

### 7.5 `agent.location_updated`
```json
{
  "event_id": "uuid",
  "event_type": "agent.location_updated",
  "timestamp": "2026-08-02T10:30:00Z",
  "data": {
    "order_id": "uuid",
    "agent_id": "uuid",
    "lat": 28.6139,
    "lng": 77.2090
  }
}
```

### 7.6 `notification.dlq`
```json
{
  "event_id": "uuid",
  "original_topic": "order.status_updated",
  "failure_reason": "SMS provider timeout after 3 retries",
  "retry_count": 3,
  "payload": { "...original event..." }
}
```

---

## 8. Database Schema (Notification Service + core entities)

### `users`
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| name | VARCHAR | |
| email | VARCHAR (unique) | |
| phone_number | VARCHAR (unique) | |
| created_at | TIMESTAMP | |

### `orders`
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| user_id | UUID (FK) | |
| restaurant_id | UUID | |
| status | ENUM | PLACED, CONFIRMED, PREPARING, READY_FOR_PICKUP, OUT_FOR_DELIVERY, DELIVERED, CANCELLED |
| total_amount | DECIMAL | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### `delivery_agents`
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| name | VARCHAR | |
| phone_number | VARCHAR | |
| vehicle_number | VARCHAR | |

### `order_agent_mapping`
| Column | Type | Notes |
|---|---|---|
| order_id | UUID (FK) | |
| agent_id | UUID (FK) | |
| assigned_at | TIMESTAMP | |

### `notifications` (log table)
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| user_id | UUID (FK) | |
| event_type | VARCHAR | e.g. `order.status_updated` |
| channel | ENUM | EMAIL, SMS, PUSH, WEBSOCKET |
| status | ENUM | SENT, FAILED, RETRIED |
| payload | JSONB | original event payload |
| created_at | TIMESTAMP | |

---

## 9. REST API Contracts (summary)

### User Service
- `POST /api/users/register` → `{ name, email, phone_number }` → publishes `user.registered`
- `GET /api/users/{id}`

### Order Service
- `POST /api/orders` → `{ user_id, restaurant_id, items, address }` → publishes `order.placed`
- `PATCH /api/orders/{id}/status` → `{ new_status }` → publishes `order.status_updated`
- `GET /api/orders/{id}`

### Delivery Service
- `POST /api/delivery/assign` → `{ order_id, agent_id }` → publishes `agent.assigned`
- `POST /api/delivery/{agent_id}/location` → `{ order_id, lat, lng }` → publishes `agent.location_updated`

### Notification Service
- `GET /api/notifications/{user_id}` → returns notification history
- Internal: no public write endpoints — driven purely by Kafka consumption

---

## 10. Notification Service — Consumer Logic (pseudocode)

```
on consume(event from topic X):
    validate schema
    idempotency check (has event_id already been processed? -> use notifications table or a dedupe cache)
    if duplicate: ack and skip

    determine notification content based on event_type
    determine target channels (user preference, default = email+sms+push)

    for channel in channels:
        try:
            send(channel, user_contact_info, content)
            log_notification(status=SENT)
        except Exception:
            retry with backoff (max 3 attempts)
            if still failing:
                publish to notification.dlq
                log_notification(status=FAILED)

    commit offset (manual commit after successful processing, for at-least-once guarantee)
```

---

## 11. Tech Stack Recommendation

| Layer | Suggested Tech |
|---|---|
| Language | Node.js (Express) or Python (FastAPI) or Java (Spring Boot) |
| Message Broker | Apache Kafka (via Confluent Platform or self-hosted, KRaft mode — no ZooKeeper needed in modern Kafka) |
| Schema Management | Confluent Schema Registry (Avro) or JSON Schema validation library |
| Database | PostgreSQL |
| Cache/Dedup | Redis (for idempotency keys, live agent location cache) |
| Email | AWS SES / SendGrid |
| SMS | Twilio / MSG91 |
| Push/Real-time | WebSocket (Socket.IO) or Firebase Cloud Messaging |
| Containerization | Docker + Docker Compose (dev), Kubernetes (prod) |
| Kafka Client Libraries | `kafkajs` (Node.js), `confluent-kafka-python` (Python), `spring-kafka` (Java) |
| Monitoring | Prometheus + Grafana; Kafka UI (e.g. `provectuslabs/kafka-ui`) for topic inspection |

---

## 12. Suggested Repository/Folder Structure

```
notification-system/
├── docker-compose.yml               # kafka, zookeeper/kraft, postgres, redis, kafka-ui
├── services/
│   ├── user-service/
│   │   ├── src/
│   │   ├── package.json (or pyproject.toml)
│   │   └── Dockerfile
│   ├── order-service/
│   │   ├── src/
│   │   └── Dockerfile
│   ├── delivery-service/
│   │   ├── src/
│   │   └── Dockerfile
│   └── notification-service/
│       ├── src/
│       │   ├── consumers/
│       │   │   ├── userRegisteredConsumer.js
│       │   │   ├── orderPlacedConsumer.js
│       │   │   ├── orderStatusConsumer.js
│       │   │   ├── agentAssignedConsumer.js
│       │   │   └── agentLocationConsumer.js
│       │   ├── channels/
│       │   │   ├── emailSender.js
│       │   │   ├── smsSender.js
│       │   │   └── pushSender.js
│       │   ├── db/
│       │   └── index.js
│       └── Dockerfile
├── shared/
│   └── schemas/                     # shared JSON schema / Avro definitions
│       ├── user.registered.json
│       ├── order.placed.json
│       ├── order.status_updated.json
│       ├── agent.assigned.json
│       └── agent.location_updated.json
└── README.md
```

---

## 13. Implementation Phases (Milestones)

1. **Phase 1 — Infra Setup**: Docker Compose with Kafka (KRaft mode), Postgres, Redis, Kafka UI. Create all topics.
2. **Phase 2 — User Service**: Registration API + `user.registered` producer.
3. **Phase 3 — Notification Service (basic)**: Consume `user.registered`, send welcome email (start with just one channel to validate pipeline).
4. **Phase 4 — Order Service**: Order placement + status update APIs, producers for `order.placed` / `order.status_updated`.
5. **Phase 5 — Notification Service (order events)**: Consume order topics, send order notifications; add SMS + push channels.
6. **Phase 6 — Delivery Service**: Agent assignment + location update APIs and producers.
7. **Phase 7 — Notification Service (delivery events)**: Consume `agent.assigned` (email/SMS/push) and `agent.location_updated` (WebSocket live tracking only).
8. **Phase 8 — Reliability**: Add idempotency (Redis dedupe), retries with backoff, DLQ topic + handler.
9. **Phase 9 — Observability**: Structured logs, Prometheus metrics (consumer lag, notifications sent/failed), basic dashboard.
10. **Phase 10 — Polish**: Notification history API, user channel preferences, rate limiting, load testing.

---

## 14. Acceptance Criteria (sample, per feature)

- **Registration**: Given valid `name`, `email`, `phone_number`, when user registers, then a `user.registered` event is published within 500ms and a welcome email/SMS is received within 5 seconds.
- **Order Placed**: Given a valid order payload, when order is created, then user receives an "Order Placed" notification containing order ID and ETA within 5 seconds.
- **Status Update**: Given an order's status changes, when the change is persisted, then a corresponding notification is delivered exactly once (idempotent) even if the consumer restarts mid-processing.
- **Agent Assignment**: Given an order reaches `READY_FOR_PICKUP` and an agent is assigned, then the user receives agent name, phone, and vehicle number within 5 seconds.
- **Failure Recovery**: Given the SMS provider is down, when 3 retries fail, then the event is written to `notification.dlq` and the failure is logged without blocking other consumers.

---

## 15. Notes for the AI Implementer

- Preserve **event ordering per order** by keying Kafka messages with `order_id` — do not shuffle order status events across partitions.
- Use **manual offset commits** in the Notification Service consumer to guarantee at-least-once delivery; combine with an idempotency table/cache keyed on `event_id` to prevent duplicate notifications.
- Keep producers "dumb" — they just validate and publish; all notification-content logic (message templates, channel selection) lives in the Notification Service.
- Start with a **monorepo + Docker Compose** for local development; each service should be independently runnable and independently deployable.
- Write Kafka topic creation as part of infra bootstrap (a small init script or `docker-compose` init container) rather than relying on auto-topic-creation.