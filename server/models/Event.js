const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  type: {
    type: String,
    enum: ['exhibition', 'appointment', 'deadline', 'meeting', 'holiday', 'other'],
    default: 'other'
  },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  allDay: { type: Boolean, default: false },
  location: { type: String, default: '' },
  color: { 
    type: String, 
    default: '#4A5568' // צבע ברירת מחדל
  },
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  // קישור ליצירה (אם האירוע קשור ליצירה ספציפית)
  artworkId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artwork', default: null },
  // קישור למשימה (אם האירוע קשור למשימה)
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
  // תזכורות
  reminders: [{
    type: {
      type: String,
      enum: ['email', 'notification', 'popup'],
      default: 'notification'
    },
    minutesBefore: { type: Number, default: 15 }, // כמה דקות לפני האירוע
    sent: { type: Boolean, default: false }
  }],
  // משתתפים
  attendees: [{
    name: String,
    email: String,
    role: String
  }],
  // הערות נוספות
  notes: { type: String, default: '' },
  // סטטוס
  status: {
    type: String,
    enum: ['scheduled', 'in-progress', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  // מי יצר את האירוע
  createdBy: { type: String, default: 'system' },
  // תגיות
  tags: [String],
  // האם זה חג/יום מיוחד
  isHoliday: { type: Boolean, default: false },
  holidayType: { 
    type: String, 
    enum: ['national', 'religious', 'cultural', 'other'],
    default: null
  }
}, { timestamps: true });

// אינדקסים לחיפוש מהיר
EventSchema.index({ startDate: 1, endDate: 1 });
EventSchema.index({ type: 1 });
EventSchema.index({ status: 1 });
EventSchema.index({ artworkId: 1 });
EventSchema.index({ taskId: 1 });
EventSchema.index({ isHoliday: 1 });

module.exports = mongoose.model('Event', EventSchema);

