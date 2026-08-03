const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema(
  {
    _id: { type: String }, // uuid
    order_id: { type: String, required: true, index: true },
    user_id: { type: String, required: true },
    agent_id: { type: String, required: true },
    agent_name: { type: String, required: true },
    agent_phone: { type: String, required: true },
    vehicle_number: { type: String },
    status: { type: String, enum: ['ASSIGNED', 'EN_ROUTE', 'DELIVERED'], default: 'ASSIGNED' },
    last_location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updated_at: { type: Date, default: null },
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, _id: false }
);

module.exports = mongoose.model('Delivery', deliverySchema);
