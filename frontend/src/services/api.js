import axios from 'axios';

const USER_API = import.meta.env.VITE_USER_API || 'http://localhost:4001';
const ORDER_API = import.meta.env.VITE_ORDER_API || 'http://localhost:4002';
const DELIVERY_API = import.meta.env.VITE_DELIVERY_API || 'http://localhost:4003';
const NOTIFICATION_API = import.meta.env.VITE_NOTIFICATION_API || 'http://localhost:4004';

const userClient = axios.create({ baseURL: USER_API });
const orderClient = axios.create({ baseURL: ORDER_API });
const deliveryClient = axios.create({ baseURL: DELIVERY_API });
const notificationClient = axios.create({ baseURL: NOTIFICATION_API });

/**
 * Normalizes axios responses/errors so calling code only ever deals with
 * plain data or a plain Error with a human-readable message.
 */
function unwrap(promise) {
  return promise.then((res) => res.data).catch((err) => {
    const message = err.response?.data?.error || err.message || 'Request failed';
    throw new Error(message);
  });
}

export const NOTIFICATION_WS_URL = NOTIFICATION_API;

export const api = {
  // Users
  registerUser: (payload) => unwrap(userClient.post('/api/users/register', payload)),
  listUsers: () => unwrap(userClient.get('/api/users')),
  getUser: (id) => unwrap(userClient.get(`/api/users/${id}`)),
  deleteUser: (id) => unwrap(userClient.delete(`/api/users/${id}`)),

  // Orders
  placeOrder: (payload) => unwrap(orderClient.post('/api/orders', payload)),
  listOrders: (userId) => unwrap(orderClient.get('/api/orders', { params: userId ? { user_id: userId } : {} })),
  getOrder: (id) => unwrap(orderClient.get(`/api/orders/${id}`)),
  updateOrderStatus: (id, new_status) => unwrap(orderClient.patch(`/api/orders/${id}/status`, { new_status })),

  // Delivery
  registerAgent: (payload) => unwrap(deliveryClient.post('/api/delivery/agents', payload)),
  listAgents: (availableOnly) =>
    unwrap(deliveryClient.get('/api/delivery/agents', { params: availableOnly ? { available: 'true' } : {} })),
  assignAgent: (payload) => unwrap(deliveryClient.post('/api/delivery/assign', payload)),
  updateAgentLocation: (orderId, lat, lng) =>
    unwrap(deliveryClient.patch(`/api/delivery/${orderId}/location`, { lat, lng })),
  markDelivered: (orderId) => unwrap(deliveryClient.patch(`/api/delivery/${orderId}/delivered`)),
  getDelivery: (orderId) => unwrap(deliveryClient.get(`/api/delivery/${orderId}`)),

  // Notifications
  listNotifications: (userId) => unwrap(notificationClient.get(`/api/notifications/${userId}`)),
};
