require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB } = require('./config/db');
const { getProducer } = require('./config/kafka');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = process.env.PORT || 4002;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'order-service' }));
app.use('/api/orders', orderRoutes);

async function start() {
  await connectDB();
  await getProducer();
  app.listen(PORT, () => console.log(`[order-service] listening on port ${PORT}`));
}

start().catch((err) => {
  console.error('[order-service] Failed to start:', err);
  process.exit(1);
});
