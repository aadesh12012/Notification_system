require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB } = require('./config/db');
const { getProducer } = require('./config/kafka');
const deliveryRoutes = require('./routes/deliveryRoutes');

const app = express();
const PORT = process.env.PORT || 4003;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'delivery-service' }));
app.use('/api/delivery', deliveryRoutes);

async function start() {
  await connectDB();
  await getProducer();
  app.listen(PORT, () => console.log(`[delivery-service] listening on port ${PORT}`));
}

start().catch((err) => {
  console.error('[delivery-service] Failed to start:', err);
  process.exit(1);
});
