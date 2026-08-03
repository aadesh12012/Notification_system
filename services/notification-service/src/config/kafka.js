const { Kafka, logLevel } = require('kafkajs');

const brokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');

const kafka = new Kafka({
  clientId: 'notification-service',
  brokers,
  logLevel: logLevel.ERROR,
  retry: { initialRetryTime: 300, retries: 8 },
});

const consumer = kafka.consumer({ groupId: 'notification-service-group' });
const dlqProducer = kafka.producer();

let dlqConnected = false;
async function getDlqProducer() {
  if (!dlqConnected) {
    await dlqProducer.connect();
    dlqConnected = true;
  }
  return dlqProducer;
}

module.exports = { kafka, consumer, getDlqProducer };
