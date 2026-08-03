const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    _id: { type: String }, // uuid
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone_number: { type: String, required: true, unique: true, trim: true },
    notification_preferences: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, _id: false }
);

module.exports = mongoose.model('User', userSchema);
