const mongoose = require('mongoose');

const ORDER_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

const itemSchema = new mongoose.Schema(
  {
    item_name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    _id: { type: String },
    user_id: { type: String, required: true },
    restaurant_id: { type: String, default: () => 'restaurant-' + Math.floor(Math.random() * 1000) },
    restaurant_name: { type: String, required: true },
    items: { type: [itemSchema], required: true },
    total_amount: { type: Number, required: true },
    delivery_address: { type: String, required: true },
    estimated_delivery_time_mins: { type: Number, default: 35 },
    status: { type: String, enum: ORDER_STATUSES, default: 'PLACED' },
    status_history: {
      type: [
        {
          status: String,
          at: { type: Date, default: Date.now },
          _id: false,
        },
      ],
      default: () => [{ status: 'PLACED', at: new Date() }],
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, _id: false }
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
