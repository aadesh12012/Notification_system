const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    _id: { type: String }, // uuid
    event_id: { type: String, required: true, unique: true },
    event_type: { type: String, required: true, index: true },
    user_id: { type: String, required: true, index: true },
    order_id: { type: String, index: true },
    channel: { type: String, enum: ['email', 'sms', 'push', 'in_app'], default: 'in_app' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    delivered_realtime: { type: Boolean, default: false },
    delivered_email: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, _id: false }
);

module.exports = mongoose.model('Notification', notificationSchema);
