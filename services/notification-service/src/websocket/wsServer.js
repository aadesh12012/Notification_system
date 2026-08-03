const { Server } = require('socket.io');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  io.on('connection', (socket) => {
    const { user_id } = socket.handshake.query;
    if (user_id) {
      socket.join(`user:${user_id}`);
      console.log(`[notification-service] socket ${socket.id} joined room user:${user_id}`);
    }

    socket.on('disconnect', () => {
      console.log(`[notification-service] socket ${socket.id} disconnected`);
    });
  });

  return io;
}

function emitToUser(userId, notification) {
  if (!io) return false;
  const room = `user:${userId}`;
  const roomHasSockets = io.sockets.adapter.rooms.get(room)?.size > 0;
  if (!roomHasSockets) return false;
  io.to(room).emit('notification', notification);
  return true;
}

module.exports = { initSocket, emitToUser };
