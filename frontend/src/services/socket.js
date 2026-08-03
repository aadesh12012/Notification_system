import { io } from 'socket.io-client';
import { NOTIFICATION_WS_URL } from './api';

let socket = null;

/**
 * Opens a Socket.IO connection scoped to a single user, so the
 * notification-service can join them to a `user:<id>` room and push
 * real-time events only to them.
 */
export function connectSocket(userId) {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  if (!userId) return null;

  socket = io(NOTIFICATION_WS_URL, {
    query: { user_id: userId },
    transports: ['websocket', 'polling'],
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
