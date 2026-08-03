const TOPICS = require('../../../../shared/kafkaTopics');
const { processNotification } = require('../services/notificationService');

/**
 * Maps each Kafka topic to a function that transforms the raw event payload
 * into the normalized notification fields consumed by notificationService.
 */
const HANDLERS = {
  [TOPICS.USER_REGISTERED]: (event) => ({
    event_id: event.event_id,
    event_type: event.event_type,
    user_id: event.data.user_id,
    order_id: undefined,
    title: 'Welcome!',
    message: `Hi ${event.data.name}, welcome aboard! Your account has been created successfully.`,
    metadata: { email: event.data.email },
  }),

  [TOPICS.ORDER_PLACED]: (event) => ({
    event_id: event.event_id,
    event_type: event.event_type,
    user_id: event.data.user_id,
    order_id: event.data.order_id,
    title: 'Order placed',
    message: `Your order from ${event.data.restaurant_name} has been placed successfully. Estimated delivery: ${event.data.estimated_delivery_time_mins} mins.`,
    metadata: {
      restaurant_name: event.data.restaurant_name,
      total_amount: event.data.total_amount,
    },
  }),

  [TOPICS.ORDER_STATUS_UPDATED]: (event) => ({
    event_id: event.event_id,
    event_type: event.event_type,
    user_id: event.data.user_id,
    order_id: event.data.order_id,
    title: 'Order update',
    message: event.data.message,
    metadata: {
      old_status: event.data.old_status,
      new_status: event.data.new_status,
    },
  }),

  [TOPICS.AGENT_ASSIGNED]: (event) => ({
    event_id: event.event_id,
    event_type: event.event_type,
    user_id: event.data.user_id,
    order_id: event.data.order_id,
    title: 'Delivery agent assigned',
    message: `${event.data.agent_name} has been assigned to deliver your order. Contact: ${event.data.agent_phone}.`,
    metadata: {
      agent_id: event.data.agent_id,
      agent_name: event.data.agent_name,
      vehicle_number: event.data.vehicle_number,
    },
  }),

  [TOPICS.AGENT_LOCATION_UPDATED]: (event) => ({
    event_id: event.event_id,
    event_type: event.event_type,
    user_id: event.data.user_id,
    order_id: event.data.order_id,
    title: 'Delivery agent location update',
    message: `Your delivery agent's location has been updated.`,
    metadata: {
      agent_id: event.data.agent_id,
      lat: event.data.lat,
      lng: event.data.lng,
    },
  }),
};

async function handleEvent(topic, event) {
  const buildNotification = HANDLERS[topic];
  if (!buildNotification) {
    console.warn(`[notification-service] No handler registered for topic: ${topic}`);
    return;
  }

  const payload = buildNotification(event);

  if (!payload.user_id) {
    throw new Error(`Event ${event.event_id} on topic ${topic} is missing user_id`);
  }

  await processNotification(payload);
}

module.exports = { handleEvent, HANDLERS };
