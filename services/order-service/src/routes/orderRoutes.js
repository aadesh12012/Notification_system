const express = require('express');
const { placeOrder, updateStatus, getOrder, listOrders } = require('../controllers/orderController');

const router = express.Router();

router.post('/', placeOrder);
router.get('/', listOrders);
router.get('/:id', getOrder);
router.patch('/:id/status', updateStatus);

module.exports = router;
