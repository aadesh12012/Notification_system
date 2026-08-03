const express = require('express');
const Notification = require('../models/Notification');

const router = express.Router();

router.get('/health', (req, res) => res.json({ status: 'ok', service: 'notification-service' }));

router.get('/:user_id', async (req, res) => {
  try {
    const notifications = await Notification.find({ user_id: req.params.user_id })
      .sort({ created_at: -1 })
      .limit(200);
    return res.json({ notifications });
  } catch (err) {
    console.error('[notification-service] listNotifications error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
