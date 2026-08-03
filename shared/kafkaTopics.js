// Central registry of Kafka topic names used across all microservices.
// Keeping this in one place avoids typos and makes topic renames a one-line change.
module.exports = {
  USER_REGISTERED: 'user.registered',
  ORDER_PLACED: 'order.placed',
  ORDER_STATUS_UPDATED: 'order.status_updated',
  AGENT_ASSIGNED: 'agent.assigned',
  AGENT_LOCATION_UPDATED: 'agent.location_updated',
  NOTIFICATION_DLQ: 'notification.dlq',
};
