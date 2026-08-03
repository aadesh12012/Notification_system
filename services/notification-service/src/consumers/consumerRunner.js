const { consumer, getDlqProducer } = require('../config/kafka');
const TOPICS = require('../../../../shared/kafkaTopics');
const { handleEvent } = require('./eventHandlers');

const SUBSCRIBED_TOPICS = [
  TOPICS.USER_REGISTERED,
  TOPICS.ORDER_PLACED,
  TOPICS.ORDER_STATUS_UPDATED,
  TOPICS.AGENT_ASSIGNED,
  TOPICS.AGENT_LOCATION_UPDATED,
];

async function sendToDlq(topic, rawValue, error) {
  try {
    const dlqProducer = await getDlqProducer();
    await dlqProducer.send({
      topic: TOPICS.NOTIFICATION_DLQ,
      messages: [
        {
          value: JSON.stringify({
            original_topic: topic,
            error: error.message,
            failed_at: new Date().toISOString(),
            raw_value: rawValue,
          }),
        },
      ],
    });
    console.error(`[notification-service] Sent failed message from ${topic} to DLQ: ${error.message}`);
  } catch (dlqErr) {
    console.error('[notification-service] Failed to publish to DLQ:', dlqErr.message);
  }
}

async function startConsumer() {
  await consumer.connect();
  await Promise.all(
    SUBSCRIBED_TOPICS.map((topic) => consumer.subscribe({ topic, fromBeginning: false }))
  );

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const rawValue = message.value ? message.value.toString() : null;
      try {
        const event = JSON.parse(rawValue);
        await handleEvent(topic, event);
      } catch (err) {
        console.error(`[notification-service] Error processing message from ${topic}:`, err.message);
        await sendToDlq(topic, rawValue, err);
      }
    },
  });

  console.log(`[notification-service] Consumer subscribed to: ${SUBSCRIBED_TOPICS.join(', ')}`);
}

module.exports = { startConsumer };
