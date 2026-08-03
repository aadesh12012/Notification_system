require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB } = require('./config/db');
const { getProducer } = require('./config/kafka');
const userRoutes = require('./routes/userRoutes');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'user-service' }));
app.use('/api/users', userRoutes);

async function start() {
  await connectDB();
  await getProducer();
  app.listen(PORT, () => console.log(`[user-service] listening on port ${PORT}`));
}

start().catch((err) => {
  console.error('[user-service] Failed to start:', err);
  process.exit(1);
});
