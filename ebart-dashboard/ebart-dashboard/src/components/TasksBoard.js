import React, { useState, useEffect } from 'react';
import { getTasks, createTask, updateTask, moveTask, deleteTask } from '../services/api';
import './TasksBoard.css';

const STATUSES = [
  { id: 'new', label: 'חדש', color: '#E8E8F0', icon: '🆕' },
  { id: 'ready', label: 'מוכן לעבודה', color: '#FFE5D9', icon: '✅' },
  { id: 'in-progress', label: 'בתהליך', color: '#FFF4E6', icon: '🔄' },
  { id: 'done', label: 'נעשה', color: '#E6F7E6', icon: '✔️' }
];

const PRIORITIES = {
  low: { label: 'נמוכה', color: '#8B6F47', icon: '⬇️' },
  medium: { label: 'בינונית', color: '#FF8C69', icon: '➡️' },
  high: { label: 'גבוהה', color: '#FF4444', icon: '⬆️' },
  critical: { label: 'קריטית', color: '#DC2626', icon: '🔥' }
};

function TasksBoard() {
  const [tasks, setTasks] = useState([]);
  const [draggedTask, setDraggedTask] = useState(null);
  const [draggedOver, setDraggedOver] = useState(null);
  const [showNewTaskForm, setShowNewTaskForm] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'new',
    assignee: '',
    dueDate: ''
  });

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    const data = await getTasks();
    setTasks(data);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const taskData = {
        ...newTask,
        dueDate: newTask.dueDate ? new Date(newTask.dueDate) : null
      };
      await createTask(taskData);
      setNewTask({
        title: '',
        description: '',
        priority: 'medium',
        status: 'new',
        assignee: '',
        dueDate: ''
      });
      setShowNewTaskForm(false);
      loadTasks();
    } catch (err) {
      alert('שגיאה ביצירת משימה: ' + err.message);
    }
  };

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', e.target);
  };

  const handleDragOver = (e, status) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDraggedOver(status);
  };

  const handleDragLeave = () => {
    setDraggedOver(null);
  };

  const handleDrop = async (e, targetStatus) => {
    e.preventDefault();
    setDraggedOver(null);

    if (!draggedTask) {
      setDraggedTask(null);
      return;
    }

    // אם המשימה כבר בסטטוס הזה, אין צורך לעדכן
    if (draggedTask.status === targetStatus) {
      setDraggedTask(null);
      return;
    }

    try {
      // מציאת המשימות בסטטוס היעד
      const targetTasks = tasks.filter(t => t.status === targetStatus);
      const newOrder = targetTasks.length;

      await moveTask(draggedTask._id, targetStatus, draggedTask.order, newOrder);
      await loadTasks();
    } catch (err) {
      console.error('שגיאה בהעברת משימה:', err);
      alert('שגיאה בהעברת משימה: ' + (err.response?.data?.error || err.message));
    }

    setDraggedTask(null);
  };

  const handleDeleteTask = async (id) => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק משימה זו?')) return;
    
    try {
      await deleteTask(id);
      loadTasks();
    } catch (err) {
      alert('שגיאה במחיקת משימה: ' + err.message);
    }
  };

  const handlePriorityChange = async (taskId, newPriority) => {
    try {
      await updateTask(taskId, { priority: newPriority });
      loadTasks();
    } catch (err) {
      alert('שגיאה בעדכון דחיפות: ' + err.message);
    }
  };

  const getTasksByStatus = (status) => {
    return tasks
      .filter(task => task.status === status)
      .sort((a, b) => a.order - b.order);
  };

  return (
    <div className="tasks-board">
      <div className="tasks-header">
        <h2 className="tasks-title">📋 לוח משימות</h2>
        <button 
          className="btn btn-primary"
          onClick={() => setShowNewTaskForm(!showNewTaskForm)}
        >
          ➕ משימה חדשה
        </button>
      </div>

      {showNewTaskForm && (
        <div className="new-task-form-card">
          <h3>יצירת משימה חדשה</h3>
          <form onSubmit={handleCreateTask}>
            <div className="form-group">
              <label className="form-label">כותרת *</label>
              <input
                className="form-input"
                type="text"
                value={newTask.title}
                onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">תיאור</label>
              <textarea
                className="form-textarea"
                value={newTask.description}
                onChange={e => setNewTask({ ...newTask, description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">דחיפות</label>
                <select
                  className="form-select"
                  value={newTask.priority}
                  onChange={e => setNewTask({ ...newTask, priority: e.target.value })}
                >
                  {Object.entries(PRIORITIES).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.icon} {value.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">משויך ל</label>
                <input
                  className="form-input"
                  type="text"
                  value={newTask.assignee}
                  onChange={e => setNewTask({ ...newTask, assignee: e.target.value })}
                  placeholder="שם משתמש"
                />
              </div>
              <div className="form-group">
                <label className="form-label">תאריך יעד</label>
                <input
                  className="form-input"
                  type="date"
                  value={newTask.dueDate}
                  onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-success">💾 שמור</button>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => setShowNewTaskForm(false)}
              >
                ביטול
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="kanban-board">
        {STATUSES.map(status => {
          const statusTasks = getTasksByStatus(status.id);
          const isDraggedOver = draggedOver === status.id;

          return (
            <div
              key={status.id}
              className={`kanban-column ${isDraggedOver ? 'drag-over' : ''}`}
              onDragOver={e => handleDragOver(e, status.id)}
              onDragLeave={handleDragLeave}
              onDrop={e => handleDrop(e, status.id)}
            >
              <div 
                className="column-header"
                style={{ background: status.color }}
              >
                <div className="column-title">
                  <span className="column-icon">{status.icon}</span>
                  <span>{status.label}</span>
                  <span className="task-count">({statusTasks.length})</span>
                </div>
              </div>
              <div className="column-body">
                {statusTasks.map(task => (
                  <div
                    key={task._id}
                    className="task-card"
                    draggable
                    onDragStart={e => handleDragStart(e, task)}
                    style={{
                      borderLeft: `4px solid ${PRIORITIES[task.priority].color}`
                    }}
                  >
                    <div className="task-header">
                      <h4 className="task-title">{task.title}</h4>
                      <div className="task-actions">
                        <select
                          className="priority-select"
                          value={task.priority}
                          onChange={e => handlePriorityChange(task._id, e.target.value)}
                          onClick={e => e.stopPropagation()}
                        >
                          {Object.entries(PRIORITIES).map(([key, value]) => (
                            <option key={key} value={key}>
                              {value.icon}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn-icon"
                          onClick={() => handleDeleteTask(task._id)}
                          title="מחק"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                    {task.description && (
                      <p className="task-description">{task.description}</p>
                    )}
                    <div className="task-footer">
                      {task.assignee && (
                        <span className="task-assignee">👤 {task.assignee}</span>
                      )}
                      {task.dueDate && (
                        <span className="task-due-date">
                          📅 {new Date(task.dueDate).toLocaleDateString('he-IL')}
                        </span>
                      )}
                      <span 
                        className="task-priority-badge"
                        style={{ background: PRIORITIES[task.priority].color }}
                      >
                        {PRIORITIES[task.priority].icon} {PRIORITIES[task.priority].label}
                      </span>
                    </div>
                  </div>
                ))}
                {statusTasks.length === 0 && (
                  <div className="empty-column">
                    אין משימות
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default TasksBoard;

