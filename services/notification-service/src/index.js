require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const http = require('http');
const { connectDB } = require('./config/db');
const { initSocket } = require('./websocket/wsServer');
const { startConsumer } = require('./consumers/consumerRunner');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const PORT = process.env.PORT || 4004;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/notifications', notificationRoutes);

const httpServer = http.createServer(app);
initSocket(httpServer);

async function start() {
  await connectDB();
  await startConsumer();
  httpServer.listen(PORT, () => console.log(`[notification-service] listening on port ${PORT}`));
}

start().catch((err) => {
  console.error('[notification-service] Failed to start:', err);
  process.exit(1);
});
