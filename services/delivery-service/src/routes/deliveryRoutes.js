const express = require('express');
const {
  registerAgent,
  listAgents,
  assignAgent,
  updateLocation,
  markDelivered,
  getDelivery,
} = require('../controllers/deliveryController');

const router = express.Router();

router.post('/agents', registerAgent);
router.get('/agents', listAgents);

router.post('/assign', assignAgent);
router.patch('/:order_id/location', updateLocation);
router.patch('/:order_id/delivered', markDelivered);
router.get('/:order_id', getDelivery);

module.exports = router;
