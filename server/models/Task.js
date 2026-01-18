const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['new', 'ready', 'in-progress', 'done'],
    default: 'new'
  },
  assignee: { type: String, default: '' },
  dueDate: { type: Date, default: null },
  tags: [String],
  order: { type: Number, default: 0 }, // סדר בתוך הסטטוס
  createdBy: { type: String, default: 'system' },
  comments: [{
    text: String,
    author: String,
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

// אינדקסים לחיפוש מהיר
TaskSchema.index({ status: 1, order: 1 });
TaskSchema.index({ priority: 1 });
TaskSchema.index({ assignee: 1 });

module.exports = mongoose.model('Task', TaskSchema);



