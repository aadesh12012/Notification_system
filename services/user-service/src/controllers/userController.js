const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const { getProducer } = require('../config/kafka');
const TOPICS = require('../../../../shared/kafkaTopics');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{10,15}$/;

async function registerUser(req, res) {
  try {
    const { name, email, phone_number } = req.body;

    if (!name || !email || !phone_number) {
      return res.status(400).json({ error: 'name, email, and phone_number are required' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    if (!PHONE_RE.test(phone_number)) {
      return res.status(400).json({ error: 'Invalid phone number format' });
    }

    const existing = await User.findOne({ $or: [{ email }, { phone_number }] });
    if (existing) {
      return res.status(409).json({ error: 'User with this email or phone number already exists' });
    }

    const user = await User.create({
      _id: uuidv4(),
      name,
      email,
      phone_number,
    });

    const event = {
      event_id: uuidv4(),
      event_type: TOPICS.USER_REGISTERED,
      timestamp: new Date().toISOString(),
      data: {
        user_id: user._id,
        name: user.name,
        email: user.email,
        phone_number: user.phone_number,
      },
    };

    const producer = await getProducer();
    await producer.send({
      topic: TOPICS.USER_REGISTERED,
      messages: [{ key: user._id, value: JSON.stringify(event) }],
    });

    return res.status(201).json({ user });
  } catch (err) {
    console.error('[user-service] registerUser error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getUser(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user });
  } catch (err) {
    console.error('[user-service] getUser error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function listUsers(req, res) {
  try {
    const users = await User.find().sort({ created_at: -1 }).limit(200);
    return res.json({ users });
  } catch (err) {
    console.error('[user-service] listUsers error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function deleteUser(req, res) {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ deleted: true, user_id: req.params.id });
  } catch (err) {
    console.error('[user-service] deleteUser error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { registerUser, getUser, listUsers, deleteUser };
