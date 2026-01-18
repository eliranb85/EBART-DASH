const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

// GET all events
router.get('/', async (req, res) => {
  try {
    const { startDate, endDate, type, status } = req.query;
    const query = {};

    // סינון לפי תאריכים
    if (startDate && endDate) {
      query.$or = [
        {
          startDate: { $lte: new Date(endDate) },
          endDate: { $gte: new Date(startDate) }
        }
      ];
    }

    // סינון לפי סוג
    if (type) {
      query.type = type;
    }

    // סינון לפי סטטוס
    if (status) {
      query.status = status;
    }

    const events = await Event.find(query)
      .populate('artworkId', 'title imageUrl')
      .populate('taskId', 'title status')
      .sort({ startDate: 1 });

    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET events by date range (for calendar view)
router.get('/calendar', async (req, res) => {
  try {
    const { start, end } = req.query;
    
    if (!start || !end) {
      return res.status(400).json({ error: 'start and end dates are required' });
    }

    const events = await Event.find({
      $or: [
        {
          startDate: { $gte: new Date(start), $lte: new Date(end) }
        },
        {
          endDate: { $gte: new Date(start), $lte: new Date(end) }
        },
        {
          startDate: { $lte: new Date(start) },
          endDate: { $gte: new Date(end) }
        }
      ]
    })
      .populate('artworkId', 'title imageUrl')
      .populate('taskId', 'title status')
      .sort({ startDate: 1 });

    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET upcoming events
router.get('/upcoming', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const now = new Date();

    const events = await Event.find({
      startDate: { $gte: now },
      status: { $ne: 'cancelled' }
    })
      .populate('artworkId', 'title imageUrl')
      .populate('taskId', 'title status')
      .sort({ startDate: 1 })
      .limit(parseInt(limit));

    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET event by ID
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('artworkId')
      .populate('taskId');
    
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE event
router.post('/', async (req, res) => {
  try {
    console.log('📥 POST /api/events - Received request');
    console.log('📦 Request body:', req.body);
    const eventData = req.body;
    
    // וידוא שיש תאריך התחלה וסיום
    if (!eventData.startDate || !eventData.endDate) {
      console.log('❌ Missing dates:', { startDate: eventData.startDate, endDate: eventData.endDate });
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    // וידוא שתאריך סיום לא לפני תאריך התחלה
    if (new Date(eventData.endDate) < new Date(eventData.startDate)) {
      console.log('❌ Invalid date range');
      return res.status(400).json({ error: 'endDate cannot be before startDate' });
    }

    console.log('✅ Creating event in database...');
    const newEvent = new Event(eventData);
    await newEvent.save();
    console.log('✅ Event saved with ID:', newEvent._id);
    
    const populatedEvent = await Event.findById(newEvent._id)
      .populate('artworkId', 'title imageUrl')
      .populate('taskId', 'title status');
    
    console.log('✅ Sending response with event:', populatedEvent._id);
    res.status(201).json(populatedEvent);
  } catch (err) {
    console.error('❌ Error creating event:', err);
    res.status(500).json({ error: err.message });
  }
});

// UPDATE event
router.put('/:id', async (req, res) => {
  try {
    const eventData = req.body;

    // וידוא שתאריך סיום לא לפני תאריך התחלה
    if (eventData.startDate && eventData.endDate) {
      if (new Date(eventData.endDate) < new Date(eventData.startDate)) {
        return res.status(400).json({ error: 'endDate cannot be before startDate' });
      }
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      eventData,
      { new: true, runValidators: true }
    )
      .populate('artworkId', 'title imageUrl')
      .populate('taskId', 'title status');
    
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE event
router.delete('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    await Event.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Event deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET events by type
router.get('/type/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const events = await Event.find({ type })
      .populate('artworkId', 'title imageUrl')
      .populate('taskId', 'title status')
      .sort({ startDate: 1 });
    
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET events by artwork
router.get('/artwork/:artworkId', async (req, res) => {
  try {
    const { artworkId } = req.params;
    const events = await Event.find({ artworkId })
      .sort({ startDate: 1 });
    
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET holidays
router.get('/holidays/list', async (req, res) => {
  try {
    const { year } = req.query;
    const query = { isHoliday: true };
    
    if (year) {
      const startOfYear = new Date(`${year}-01-01`);
      const endOfYear = new Date(`${year}-12-31`);
      query.startDate = { $gte: startOfYear, $lte: endOfYear };
    }

    const holidays = await Event.find(query).sort({ startDate: 1 });
    res.json(holidays);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

