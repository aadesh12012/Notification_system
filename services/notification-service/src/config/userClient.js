const axios = require('axios');

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:4001';

/**
 * Fetches a user's profile (email, notification preferences) from
 * user-service so notification-service can decide whether/where to email
 * them. notification-service doesn't own the users collection, so this is
 * a best-effort lookup — failures are swallowed and just skip email
 * delivery rather than blocking the notification pipeline.
 */
async function getUserById(userId) {
  try {
    const { data } = await axios.get(`${USER_SERVICE_URL}/api/users/${userId}`, { timeout: 3000 });
    return data.user || null;
  } catch (err) {
    console.error(`[notification-service] Failed to fetch user ${userId}:`, err.message);
    return null;
  }
}

module.exports = { getUserById };
