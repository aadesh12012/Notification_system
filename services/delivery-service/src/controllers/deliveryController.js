const { v4: uuidv4 } = require('uuid');
const Agent = require('../models/Agent');
const Delivery = require('../models/Delivery');
const { getProducer } = require('../config/kafka');
const TOPICS = require('../../../../shared/kafkaTopics');

async function registerAgent(req, res) {
  try {
    const { name, phone_number, vehicle_number } = req.body;
    if (!name || !phone_number) {
      return res.status(400).json({ error: 'name and phone_number are required' });
    }

    const agent = await Agent.create({
      _id: uuidv4(),
      name,
      phone_number,
      vehicle_number,
    });

    return res.status(201).json({ agent });
  } catch (err) {
    console.error('[delivery-service] registerAgent error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function listAgents(req, res) {
  try {
    const filter = {};
    if (req.query.available === 'true') filter.is_available = true;
    const agents = await Agent.find(filter).sort({ created_at: -1 }).limit(200);
    return res.json({ agents });
  } catch (err) {
    console.error('[delivery-service] listAgents error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function assignAgent(req, res) {
  try {
    const { order_id, user_id, agent_id } = req.body;
    if (!order_id || !user_id || !agent_id) {
      return res.status(400).json({ error: 'order_id, user_id, and agent_id are required' });
    }

    const agent = await Agent.findById(agent_id);
    if (!agent) return res.status(404).json({ error: 'Agent not found' });
    if (!agent.is_available) {
      return res.status(409).json({ error: 'Agent is not currently available' });
    }

    const existing = await Delivery.findOne({ order_id });
    if (existing) {
      return res.status(409).json({ error: 'Agent already assigned to this order' });
    }

    const delivery = await Delivery.create({
      _id: uuidv4(),
      order_id,
      user_id,
      agent_id: agent._id,
      agent_name: agent.name,
      agent_phone: agent.phone_number,
      vehicle_number: agent.vehicle_number,
    });

    agent.is_available = false;
    await agent.save();

    const event = {
      event_id: uuidv4(),
      event_type: TOPICS.AGENT_ASSIGNED,
      timestamp: new Date().toISOString(),
      data: {
        order_id,
        user_id,
        agent_id: agent._id,
        agent_name: agent.name,
        agent_phone: agent.phone_number,
        vehicle_number: agent.vehicle_number,
      },
    };

    const producer = await getProducer();
    await producer.send({
      topic: TOPICS.AGENT_ASSIGNED,
      messages: [{ key: order_id, value: JSON.stringify(event) }],
    });

    return res.status(201).json({ delivery });
  } catch (err) {
    console.error('[delivery-service] assignAgent error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function updateLocation(req, res) {
  try {
    const { order_id } = req.params;
    const { lat, lng } = req.body;

    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return res.status(400).json({ error: 'lat and lng must be numbers' });
    }

    const delivery = await Delivery.findOne({ order_id });
    if (!delivery) return res.status(404).json({ error: 'Delivery not found for this order' });

    delivery.last_location = { lat, lng, updated_at: new Date() };
    if (delivery.status === 'ASSIGNED') delivery.status = 'EN_ROUTE';
    await delivery.save();

    await Agent.findByIdAndUpdate(delivery.agent_id, {
      current_location: { lat, lng },
    });

    const event = {
      event_id: uuidv4(),
      event_type: TOPICS.AGENT_LOCATION_UPDATED,
      timestamp: new Date().toISOString(),
      data: {
        order_id,
        user_id: delivery.user_id,
        agent_id: delivery.agent_id,
        lat,
        lng,
      },
    };

    const producer = await getProducer();
    await producer.send({
      topic: TOPICS.AGENT_LOCATION_UPDATED,
      messages: [{ key: order_id, value: JSON.stringify(event) }],
    });

    return res.json({ delivery });
  } catch (err) {
    console.error('[delivery-service] updateLocation error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function markDelivered(req, res) {
  try {
    const { order_id } = req.params;
    const delivery = await Delivery.findOne({ order_id });
    if (!delivery) return res.status(404).json({ error: 'Delivery not found for this order' });

    delivery.status = 'DELIVERED';
    await delivery.save();

    await Agent.findByIdAndUpdate(delivery.agent_id, { is_available: true });

    return res.json({ delivery });
  } catch (err) {
    console.error('[delivery-service] markDelivered error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getDelivery(req, res) {
  try {
    const delivery = await Delivery.findOne({ order_id: req.params.order_id });
    if (!delivery) return res.status(404).json({ error: 'Delivery not found for this order' });
    return res.json({ delivery });
  } catch (err) {
    console.error('[delivery-service] getDelivery error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  registerAgent,
  listAgents,
  assignAgent,
  updateLocation,
  markDelivered,
  getDelivery,
};
