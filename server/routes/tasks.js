const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const socketService = require('../services/socketService');

// GET all tasks
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find().sort({ status: 1, order: 1, createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET task by ID
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE task
router.post('/', async (req, res) => {
  try {
    const taskData = req.body;
    
    // מציאת ה-order הגבוה ביותר בסטטוס הנוכחי
    const maxOrder = await Task.findOne({ status: taskData.status || 'new' })
      .sort({ order: -1 })
      .select('order');
    
    taskData.order = maxOrder ? (maxOrder.order + 1) : 0;
    
    const newTask = new Task(taskData);
    await newTask.save();
    if (newTask.dueDate && newTask.status !== 'done') {
      const due = new Date(newTask.dueDate);
      const in24h = new Date(Date.now() + 24 * 60 * 60 * 1000);
      if (due <= in24h && due >= new Date()) {
        socketService.emit('upcomingTask', { title: newTask.title, dueDate: newTask.dueDate });
      }
    }
    res.status(201).json(newTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE task
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: 'Task not found' });
    if (task.dueDate && task.status !== 'done' && req.body.dueDate) {
      const due = new Date(task.dueDate);
      const in24h = new Date(Date.now() + 24 * 60 * 60 * 1000);
      if (due <= in24h && due >= new Date()) {
        socketService.emit('upcomingTask', { title: task.title, dueDate: task.dueDate });
      }
    }
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE task status and order (for drag and drop)
router.put('/:id/move', async (req, res) => {
  try {
    const { status, order, newOrder } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const oldStatus = task.status;
    const oldOrder = task.order;

    // עדכון הסטטוס והסדר
    task.status = status;
    task.order = newOrder !== undefined ? newOrder : task.order;
    await task.save();

    // עדכון הסדר של שאר המשימות בסטטוס הישן
    if (oldStatus !== status) {
      await Task.updateMany(
        { 
          status: oldStatus, 
          order: { $gt: oldOrder },
          _id: { $ne: task._id }
        },
        { $inc: { order: -1 } }
      );
    }

    // עדכון הסדר של שאר המשימות בסטטוס החדש
    if (newOrder !== undefined) {
      await Task.updateMany(
        { 
          status: status, 
          order: { $gte: newOrder },
          _id: { $ne: task._id }
        },
        { $inc: { order: 1 } }
      );
    }

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE task
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // עדכון הסדר של שאר המשימות
    await Task.updateMany(
      { status: task.status, order: { $gt: task.order } },
      { $inc: { order: -1 } }
    );

    await Task.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ADD comment to task
router.post('/:id/comments', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    task.comments.push({
      text: req.body.text,
      author: req.body.author || 'system',
      createdAt: new Date()
    });

    await task.save();
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;

