const { Kafka, logLevel } = require('kafkajs');

const brokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');

const kafka = new Kafka({
  clientId: 'user-service',
  brokers,
  logLevel: logLevel.ERROR,
  retry: { initialRetryTime: 300, retries: 8 },
});

const producer = kafka.producer();
let connected = false;

async function getProducer() {
  if (!connected) {
    await producer.connect();
    connected = true;
    console.log('[user-service] Kafka producer connected');
  }
  return producer;
}

module.exports = { kafka, getProducer };
