const { v4: uuidv4 } = require('uuid');
const redis = require('../config/redis');
const Notification = require('../models/Notification');
const { emitToUser } = require('../websocket/wsServer');
const { getUserById } = require('../config/userClient');
const { sendNotificationEmail } = require('./emailService');

const DEDUPE_TTL_SECONDS = 60 * 60 * 24; // 24h

/**
 * Processes a notification-worthy event exactly once (best-effort) using
 * Redis SETNX for deduplication, persists it to Mongo, and pushes it to the
 * user in real-time over WebSocket if they're connected.
 */
async function processNotification({ event_id, event_type, user_id, order_id, title, message, metadata }) {
  const dedupeKey = `notif:dedupe:${event_id}`;
  const isNew = await redis.set(dedupeKey, '1', 'EX', DEDUPE_TTL_SECONDS, 'NX');

  if (!isNew) {
    console.log(`[notification-service] Duplicate event ignored: ${event_id}`);
    return null;
  }

  const notification = await Notification.create({
    _id: uuidv4(),
    event_id,
    event_type,
    user_id,
    order_id,
    channel: 'in_app',
    title,
    message,
    metadata: metadata || {},
  });

  const delivered = emitToUser(user_id, {
    id: notification._id,
    event_type,
    order_id,
    title,
    message,
    metadata: notification.metadata,
    created_at: notification.created_at,
  });

  if (delivered) {
    notification.delivered_realtime = true;
    await notification.save();
  }

  const emailSent = await deliverEmail(user_id, title, message);
  if (emailSent) {
    notification.delivered_email = true;
    await notification.save();
  }

  return notification;
}

/**
 * Looks up the user's email + notification preferences and, if they have
 * opted into email notifications, sends one. Best-effort — any failure
 * here (user-service unreachable, SMTP error) is logged and swallowed so
 * it never blocks the in-app/WebSocket notification path.
 */
async function deliverEmail(userId, title, message) {
  try {
    const user = await getUserById(userId);
    if (!user?.email) return false;
    if (user.notification_preferences && user.notification_preferences.email === false) return false;

    return await sendNotificationEmail(user.email, title, message);
  } catch (err) {
    console.error(`[notification-service] Email delivery skipped for user ${userId}:`, err.message);
    return false;
  }
}

module.exports = { processNotification };
