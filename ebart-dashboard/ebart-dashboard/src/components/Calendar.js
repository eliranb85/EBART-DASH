import React, { useState, useEffect } from 'react';
import { getEvents, createEvent, updateEvent, deleteEvent } from '../services/api';
import './Calendar.css';

const EVENT_TYPES = {
  exhibition: { label: 'תערוכה', color: '#FF8C69', icon: '🎨' },
  appointment: { label: 'פגישה', color: '#4A90E2', icon: '📅' },
  deadline: { label: 'מועד אחרון', color: '#FF4444', icon: '⏰' },
  meeting: { label: 'ישיבה', color: '#9B59B6', icon: '👥' },
  holiday: { label: 'חג', color: '#F39C12', icon: '🎉' },
  other: { label: 'אחר', color: '#95A5A6', icon: '📌' }
};

function Calendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showEventForm, setShowEventForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    type: 'other',
    startDate: '',
    endDate: '',
    allDay: false,
    location: '',
    color: '#4A5568',
    priority: 'medium',
    reminders: []
  });
  const [viewMode, setViewMode] = useState('month'); // month, week, day

  useEffect(() => {
    loadEvents();
  }, [currentDate, viewMode]);

  // רענון אוטומטי כל 30 שניות
  useEffect(() => {
    const interval = setInterval(() => {
      loadEvents();
    }, 30000); // 30 שניות

    return () => clearInterval(interval);
  }, [currentDate, viewMode]);

  const loadEvents = async () => {
    try {
      const start = getViewStartDate();
      const end = getViewEndDate();
      console.log('📅 Loading events from', start.toISOString(), 'to', end.toISOString());
      const data = await getEvents(start.toISOString(), end.toISOString());
      console.log('✅ Loaded', data.length, 'events');
      setEvents(data);
    } catch (err) {
      console.error('❌ Error loading events:', err);
    }
  };

  const getViewStartDate = () => {
    const date = new Date(currentDate);
    if (viewMode === 'month') {
      date.setDate(1);
      date.setHours(0, 0, 0, 0);
      // התחלה מיום ראשון
      const day = date.getDay();
      date.setDate(date.getDate() - day);
    } else if (viewMode === 'week') {
      const day = date.getDay();
      date.setDate(date.getDate() - day);
      date.setHours(0, 0, 0, 0);
    } else {
      date.setHours(0, 0, 0, 0);
    }
    return date;
  };

  const getViewEndDate = () => {
    const date = new Date(currentDate);
    if (viewMode === 'month') {
      date.setMonth(date.getMonth() + 1);
      date.setDate(0);
      date.setHours(23, 59, 59, 999);
      // סיום ביום שבת
      const day = date.getDay();
      date.setDate(date.getDate() + (6 - day));
    } else if (viewMode === 'week') {
      const day = date.getDay();
      date.setDate(date.getDate() + (6 - day));
      date.setHours(23, 59, 59, 999);
    } else {
      date.setHours(23, 59, 59, 999);
    }
    return date;
  };

  const handlePrevPeriod = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else if (viewMode === 'week') {
      newDate.setDate(newDate.getDate() - 7);
    } else {
      newDate.setDate(newDate.getDate() - 1);
    }
    setCurrentDate(newDate);
  };

  const handleNextPeriod = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (viewMode === 'week') {
      newDate.setDate(newDate.getDate() + 7);
    } else {
      newDate.setDate(newDate.getDate() + 1);
    }
    setCurrentDate(newDate);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleEventClick = (event) => {
    setSelectedEvent(event);
    setShowEventModal(true);
  };

  const resetEventForm = () => {
    setEventForm({
      title: '',
      description: '',
      type: 'other',
      startDate: '',
      endDate: '',
      allDay: false,
      location: '',
      color: '#4A5568',
      priority: 'medium',
      reminders: []
    });
    setIsEditing(false);
    setSelectedEvent(null);
  };

  const loadEventToForm = (event) => {
    const startDate = new Date(event.startDate);
    const endDate = new Date(event.endDate);
    
    // המרה לפורמט datetime-local (YYYY-MM-DDTHH:mm)
    const formatDateTime = (date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    setEventForm({
      title: event.title || '',
      description: event.description || '',
      type: event.type || 'other',
      startDate: formatDateTime(startDate),
      endDate: formatDateTime(endDate),
      allDay: event.allDay || false,
      location: event.location || '',
      color: event.color || EVENT_TYPES[event.type]?.color || '#4A5568',
      priority: event.priority || 'medium',
      reminders: event.reminders || []
    });
    setIsEditing(true);
    setSelectedEvent(event);
    setShowEventModal(false);
    setShowEventForm(true);
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      const eventData = {
        ...eventForm,
        startDate: new Date(eventForm.startDate).toISOString(),
        endDate: new Date(eventForm.endDate).toISOString()
      };
      
      if (isEditing && selectedEvent) {
        // עדכון אירוע קיים
        console.log('📝 Updating event:', selectedEvent._id, eventData);
        const result = await updateEvent(selectedEvent._id, eventData);
        console.log('✅ Event updated:', result);
      } else {
        // יצירת אירוע חדש
        console.log('📅 Creating event:', eventData);
        const result = await createEvent(eventData);
        console.log('✅ Event created:', result);
      }
      
      setShowEventForm(false);
      resetEventForm();
      loadEvents();
    } catch (err) {
      console.error('❌ Error saving event:', err);
      const errorMessage = err.response?.data?.error || err.message || 'שגיאה לא ידועה';
      alert('שגיאה בשמירת אירוע: ' + errorMessage);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק את האירוע?')) return;
    try {
      await deleteEvent(id);
      setShowEventModal(false);
      setSelectedEvent(null);
      loadEvents();
    } catch (err) {
      alert('שגיאה במחיקת אירוע: ' + err.message);
    }
  };

  const renderMonthView = () => {
    const startDate = getViewStartDate();
    const days = [];
    const monthDays = [];
    
    // ימי השבוע
    const weekDays = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
    
    // יצירת כל הימים בחודש
    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      monthDays.push(new Date(date));
    }

    return (
      <div className="calendar-month-view">
        <div className="calendar-weekdays">
          {weekDays.map((day, idx) => (
            <div key={idx} className="calendar-weekday">{day}</div>
          ))}
        </div>
        <div className="calendar-days-grid">
          {monthDays.map((date, idx) => {
            const dayEvents = events.filter(event => {
              const eventStart = new Date(event.startDate);
              const eventEnd = new Date(event.endDate);
              return date >= new Date(eventStart.setHours(0, 0, 0, 0)) &&
                     date <= new Date(eventEnd.setHours(23, 59, 59, 999));
            });
            const isToday = date.toDateString() === new Date().toDateString();
            const isCurrentMonth = date.getMonth() === currentDate.getMonth();
            
            return (
              <div
                key={idx}
                className={`calendar-day ${!isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''}`}
                onClick={() => {
                  const dateStr = date.toISOString().split('T')[0];
                  setEventForm({
                    ...eventForm,
                    startDate: dateStr + 'T09:00',
                    endDate: dateStr + 'T10:00'
                  });
                  setShowEventForm(true);
                }}
              >
                <div className="calendar-day-number">{date.getDate()}</div>
                <div className="calendar-day-events">
                  {dayEvents.slice(0, 2).map((event, eIdx) => (
                    <div
                      key={eIdx}
                      className="calendar-event-item"
                      style={{ 
                        backgroundColor: event.color || EVENT_TYPES[event.type]?.color || '#4A5568',
                        color: 'white'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEventClick(event);
                      }}
                      title={`${event.title}${event.location ? ' - ' + event.location : ''}`}
                    >
                      <span className="event-item-icon">{EVENT_TYPES[event.type]?.icon || '📌'}</span>
                      <span className="event-item-title">{event.title.length > 12 ? event.title.substring(0, 12) + '...' : event.title}</span>
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div 
                      className="calendar-event-more"
                      onClick={(e) => {
                        e.stopPropagation();
                        // הצג את כל האירועים של היום
                        if (dayEvents.length > 0) {
                          handleEventClick(dayEvents[0]);
                        }
                      }}
                    >
                      +{dayEvents.length - 2} עוד
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDayView = () => {
    const dayEvents = events.filter(event => {
      const eventStart = new Date(event.startDate);
      const eventEnd = new Date(event.endDate);
      return currentDate >= new Date(eventStart.setHours(0, 0, 0, 0)) &&
             currentDate <= new Date(eventEnd.setHours(23, 59, 59, 999));
    });

    return (
      <div className="calendar-day-view">
        <div className="calendar-day-header">
          <div className="calendar-time-column"></div>
          <div className={`calendar-single-day-header ${currentDate.toDateString() === new Date().toDateString() ? 'today' : ''}`}>
            <div className="day-name">{currentDate.toLocaleDateString('he-IL', { weekday: 'long' })}</div>
            <div className="day-number">{currentDate.getDate()}</div>
            <div className="day-month">{currentDate.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })}</div>
          </div>
        </div>
        <div className="calendar-day-body">
          <div className="calendar-time-column">
            {Array.from({ length: 24 }, (_, i) => (
              <div key={i} className="calendar-hour">{i}:00</div>
            ))}
          </div>
          <div className="calendar-single-day-column">
            {dayEvents.map((event, eIdx) => {
              const start = new Date(event.startDate);
              const end = new Date(event.endDate);
              const top = (start.getHours() * 60 + start.getMinutes()) / 60 * 100;
              const height = ((end - start) / (1000 * 60 * 60)) * 100;
              
              return (
                <div
                  key={eIdx}
                  className="calendar-day-event"
                  style={{
                    top: `${top}%`,
                    height: `${Math.max(height, 4)}%`,
                    backgroundColor: event.color || EVENT_TYPES[event.type]?.color || '#4A5568'
                  }}
                  onClick={() => handleEventClick(event)}
                >
                  <div className="day-event-title">{event.title}</div>
                  {!event.allDay && (
                    <div className="day-event-time">
                      {start.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} - {end.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  )}
                  {event.location && (
                    <div className="day-event-location">📍 {event.location}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderWeekView = () => {
    const startDate = getViewStartDate();
    const weekDays = [];
    const weekDaysNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      weekDays.push(date);
    }

    return (
      <div className="calendar-week-view">
        <div className="calendar-week-header">
          <div className="calendar-time-column"></div>
          {weekDays.map((date, idx) => {
            const isToday = date.toDateString() === new Date().toDateString();
            return (
              <div key={idx} className={`calendar-week-day-header ${isToday ? 'today' : ''}`}>
                <div className="week-day-name">{weekDaysNames[idx]}</div>
                <div className="week-day-number">{date.getDate()}</div>
              </div>
            );
          })}
        </div>
        <div className="calendar-week-body">
          <div className="calendar-time-column">
            {Array.from({ length: 24 }, (_, i) => (
              <div key={i} className="calendar-hour">{i}:00</div>
            ))}
          </div>
          {weekDays.map((date, dayIdx) => {
            const dayEvents = events.filter(event => {
              const eventStart = new Date(event.startDate);
              const eventEnd = new Date(event.endDate);
              return eventStart.toDateString() === date.toDateString() ||
                     (eventStart <= date && eventEnd >= date);
            });
            
            return (
              <div key={dayIdx} className="calendar-week-day-column">
                {dayEvents.map((event, eIdx) => {
                  const start = new Date(event.startDate);
                  const end = new Date(event.endDate);
                  const top = (start.getHours() * 60 + start.getMinutes()) / 60 * 100;
                  const height = ((end - start) / (1000 * 60 * 60)) * 100;
                  
                  return (
                    <div
                      key={eIdx}
                      className="calendar-week-event"
                      style={{
                        top: `${top}%`,
                        height: `${Math.max(height, 4)}%`,
                        backgroundColor: event.color || EVENT_TYPES[event.type]?.color || '#4A5568'
                      }}
                      onClick={() => handleEventClick(event)}
                    >
                      <div className="week-event-title">{event.title}</div>
                      {!event.allDay && (
                        <div className="week-event-time">
                          {start.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const getMonthName = () => {
    const months = [
      'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
      'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'
    ];
    return months[currentDate.getMonth()];
  };

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <div className="calendar-controls">
          <button className="btn btn-secondary" onClick={handlePrevPeriod}>◀ קודם</button>
          <button className="btn btn-secondary" onClick={handleToday}>היום</button>
          <button className="btn btn-secondary" onClick={handleNextPeriod}>הבא ▶</button>
        </div>
        <div className="calendar-title">
          {viewMode === 'month' && (
            <h2>{getMonthName()} {currentDate.getFullYear()}</h2>
          )}
          {viewMode === 'week' && (
            <h2>שבוע {currentDate.getDate()}/{currentDate.getMonth() + 1}/{currentDate.getFullYear()}</h2>
          )}
          {viewMode === 'day' && (
            <h2>{currentDate.toLocaleDateString('he-IL', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h2>
          )}
        </div>
        <div className="calendar-view-controls">
          <button
            className={`btn ${viewMode === 'month' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('month')}
          >
            חודש
          </button>
          <button
            className={`btn ${viewMode === 'week' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('week')}
          >
            שבוע
          </button>
          <button
            className={`btn ${viewMode === 'day' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('day')}
          >
            יום
          </button>
          <button
            className="btn btn-primary"
            onClick={() => setShowEventForm(true)}
          >
            ➕ אירוע חדש
          </button>
        </div>
      </div>

      <div className="calendar-body">
        {viewMode === 'month' && renderMonthView()}
        {viewMode === 'week' && renderWeekView()}
        {viewMode === 'day' && renderDayView()}
      </div>

      {/* Event Form Modal */}
      {showEventForm && (
        <div className="modal-overlay" onClick={() => setShowEventForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{isEditing ? 'עריכת אירוע' : 'אירוע חדש'}</h3>
              <button className="modal-close" onClick={() => {
                setShowEventForm(false);
                resetEventForm();
              }}>×</button>
            </div>
            <form onSubmit={handleCreateEvent} className="event-form">
              <div className="form-group">
                <label>כותרת *</label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>סוג</label>
                <select
                  value={eventForm.type}
                  onChange={(e) => {
                    const type = e.target.value;
                    setEventForm({
                      ...eventForm,
                      type,
                      color: EVENT_TYPES[type]?.color || '#4A5568'
                    });
                  }}
                >
                  {Object.entries(EVENT_TYPES).map(([key, value]) => (
                    <option key={key} value={key}>{value.icon} {value.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>תאריך ושעה התחלה *</label>
                <input
                  type="datetime-local"
                  required
                  value={eventForm.startDate}
                  onChange={(e) => setEventForm({ ...eventForm, startDate: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>תאריך ושעה סיום *</label>
                <input
                  type="datetime-local"
                  required
                  value={eventForm.endDate}
                  onChange={(e) => setEventForm({ ...eventForm, endDate: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={eventForm.allDay}
                    onChange={(e) => setEventForm({ ...eventForm, allDay: e.target.checked })}
                  />
                  כל היום
                </label>
              </div>
              <div className="form-group">
                <label>מיקום</label>
                <input
                  type="text"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>תיאור</label>
                <textarea
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  rows="3"
                />
              </div>
              <div className="form-group">
                <label>צבע</label>
                <input
                  type="color"
                  value={eventForm.color}
                  onChange={(e) => setEventForm({ ...eventForm, color: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">{isEditing ? 'עדכן' : 'שמור'}</button>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowEventForm(false);
                  resetEventForm();
                }}>ביטול</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Details Modal */}
      {showEventModal && selectedEvent && (
        <div className="modal-overlay" onClick={() => setShowEventModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedEvent.title}</h3>
              <button className="modal-close" onClick={() => setShowEventModal(false)}>×</button>
            </div>
            <div className="event-details">
              <div className="event-detail-row">
                <strong>סוג:</strong>
                <span>{EVENT_TYPES[selectedEvent.type]?.icon} {EVENT_TYPES[selectedEvent.type]?.label}</span>
              </div>
              <div className="event-detail-row">
                <strong>תאריך התחלה:</strong>
                <span>{new Date(selectedEvent.startDate).toLocaleString('he-IL')}</span>
              </div>
              <div className="event-detail-row">
                <strong>תאריך סיום:</strong>
                <span>{new Date(selectedEvent.endDate).toLocaleString('he-IL')}</span>
              </div>
              {selectedEvent.location && (
                <div className="event-detail-row">
                  <strong>מיקום:</strong>
                  <span>{selectedEvent.location}</span>
                </div>
              )}
              {selectedEvent.description && (
                <div className="event-detail-row">
                  <strong>תיאור:</strong>
                  <span>{selectedEvent.description}</span>
                </div>
              )}
              <div className="form-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => loadEventToForm(selectedEvent)}
                >
                  ✏️ ערוך
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteEvent(selectedEvent._id)}
                >
                  🗑️ מחק
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowEventModal(false)}
                >
                  סגור
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Calendar;

