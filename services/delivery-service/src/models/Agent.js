const mongoose = require('mongoose');

const agentSchema = new mongoose.Schema(
  {
    _id: { type: String }, // uuid
    name: { type: String, required: true, trim: true },
    phone_number: { type: String, required: true, trim: true },
    vehicle_number: { type: String, trim: true },
    is_available: { type: Boolean, default: true },
    current_location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, _id: false }
);

module.exports = mongoose.model('Agent', agentSchema);
