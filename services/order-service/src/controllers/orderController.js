const { v4: uuidv4 } = require('uuid');
const Order = require('../models/Order');
const { getProducer } = require('../config/kafka');
const TOPICS = require('../../../../shared/kafkaTopics');

const { ORDER_STATUSES } = Order;
const VALID_TRANSITIONS = {
  PLACED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_FOR_PICKUP', 'CANCELLED'],
  READY_FOR_PICKUP: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_MESSAGES = {
  CONFIRMED: 'Your order has been confirmed by the restaurant',
  PREPARING: 'Your food is being prepared',
  READY_FOR_PICKUP: 'Your order is ready and waiting for pickup',
  OUT_FOR_DELIVERY: 'Your order is out for delivery',
  DELIVERED: 'Your order has been delivered. Enjoy your meal!',
  CANCELLED: 'Your order has been cancelled',
};

async function placeOrder(req, res) {
  try {
    const { user_id, restaurant_name, items, delivery_address, estimated_delivery_time_mins } = req.body;

    if (!user_id || !restaurant_name || !Array.isArray(items) || items.length === 0 || !delivery_address) {
      return res.status(400).json({ error: 'user_id, restaurant_name, items[], and delivery_address are required' });
    }

    const total_amount = items.reduce((sum, it) => sum + it.price * it.quantity, 0);

    const order = await Order.create({
      _id: uuidv4(),
      user_id,
      restaurant_name,
      items,
      total_amount,
      delivery_address,
      estimated_delivery_time_mins: estimated_delivery_time_mins || 35,
    });

    const event = {
      event_id: uuidv4(),
      event_type: TOPICS.ORDER_PLACED,
      timestamp: new Date().toISOString(),
      data: {
        order_id: order._id,
        user_id: order.user_id,
        restaurant_id: order.restaurant_id,
        restaurant_name: order.restaurant_name,
        items: order.items,
        total_amount: order.total_amount,
        delivery_address: order.delivery_address,
        estimated_delivery_time_mins: order.estimated_delivery_time_mins,
      },
    };

    const producer = await getProducer();
    await producer.send({
      topic: TOPICS.ORDER_PLACED,
      messages: [{ key: order._id, value: JSON.stringify(event) }],
    });

    return res.status(201).json({ order });
  } catch (err) {
    console.error('[order-service] placeOrder error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function updateStatus(req, res) {
  try {
    const { id } = req.params;
    const { new_status } = req.body;

    if (!ORDER_STATUSES.includes(new_status)) {
      return res.status(400).json({ error: `new_status must be one of ${ORDER_STATUSES.join(', ')}` });
    }

    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const allowed = VALID_TRANSITIONS[order.status] || [];
    if (!allowed.includes(new_status)) {
      return res.status(409).json({
        error: `Cannot transition from ${order.status} to ${new_status}`,
        allowed_transitions: allowed,
      });
    }

    const old_status = order.status;
    order.status = new_status;
    order.status_history.push({ status: new_status, at: new Date() });
    await order.save();

    const event = {
      event_id: uuidv4(),
      event_type: TOPICS.ORDER_STATUS_UPDATED,
      timestamp: new Date().toISOString(),
      data: {
        order_id: order._id,
        user_id: order.user_id,
        old_status,
        new_status,
        message: STATUS_MESSAGES[new_status] || `Order status changed to ${new_status}`,
      },
    };

    const producer = await getProducer();
    await producer.send({
      topic: TOPICS.ORDER_STATUS_UPDATED,
      messages: [{ key: order._id, value: JSON.stringify(event) }],
    });

    return res.json({ order });
  } catch (err) {
    console.error('[order-service] updateStatus error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getOrder(req, res) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order });
  } catch (err) {
    console.error('[order-service] getOrder error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function listOrders(req, res) {
  try {
    const filter = {};
    if (req.query.user_id) filter.user_id = req.query.user_id;
    const orders = await Order.find(filter).sort({ created_at: -1 }).limit(200);
    return res.json({ orders });
  } catch (err) {
    console.error('[order-service] listOrders error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { placeOrder, updateStatus, getOrder, listOrders };
