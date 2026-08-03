#!/bin/bash
set -e

BOOTSTRAP="kafka:9092"

echo "Waiting for Kafka to be fully ready..."
sleep 5

create_topic () {
  NAME=$1
  PARTITIONS=$2
  kafka-topics.sh --bootstrap-server "$BOOTSTRAP" \
    --create --if-not-exists \
    --topic "$NAME" \
    --partitions "$PARTITIONS" \
    --replication-factor 1
  echo "Ensured topic: $NAME ($PARTITIONS partitions)"
}

create_topic "user.registered" 3
create_topic "order.placed" 6
create_topic "order.status_updated" 6
create_topic "agent.assigned" 3
create_topic "agent.location_updated" 6
create_topic "notification.dlq" 1

echo "All topics created."
kafka-topics.sh --bootstrap-server "$BOOTSTRAP" --list
