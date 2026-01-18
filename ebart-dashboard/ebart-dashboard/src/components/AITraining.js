import React, { useState, useEffect } from 'react';
import './AITraining.css';

const AITraining = () => {
  const [examples, setExamples] = useState([]);
  const [newExample, setNewExample] = useState({ input: '', expectedAction: '' });
  const [editingId, setEditingId] = useState(null);

  // רשימת ה-capabilities הקיימות מהקוד
  const existingCapabilities = [
    {
      category: 'אירועים',
      capabilities: [
        { input: 'מה האירועים מחר?', action: 'הצגת רשימת אירועים מחר' },
        { input: 'איזה אירועים יש היום?', action: 'הצגת רשימת אירועים היום' },
        { input: 'צור אירוע תערוכה מחר בשעה 18:00', action: 'יצירת אירוע חדש' },
        { input: 'תשנה את השעה של אירוע תירוש לשעה 11:00', action: 'עדכון שעה של אירוע' },
        { input: 'תמחק את האירוע תירוש', action: 'מחיקת אירוע' },
        { input: 'ערוך אירוע תירוש שם חדש: פגישה', action: 'עדכון שם אירוע' }
      ]
    },
    {
      category: 'יצירות',
      capabilities: [
        { input: 'מה שמות כל היצירות שזמינות למכירה?', action: 'הצגת רשימת יצירות זמינות' },
        { input: 'תן לי מידע על היצירות', action: 'הצגת מידע על יצירות' },
        { input: 'צור יצירה חדשה', action: 'יצירת יצירה חדשה' },
        { input: 'עדכן יצירה X לסטטוס נמכר', action: 'עדכון סטטוס יצירה' }
      ]
    },
    {
      category: 'מכירות',
      capabilities: [
        { input: 'כמה מהן נמכרו?', action: 'הצגת סטטיסטיקות מכירות' },
        { input: 'מה המכירות?', action: 'הצגת מידע על מכירות' },
        { input: 'כמה יצירות נמכרו?', action: 'הצגת מספר יצירות שנמכרו' }
      ]
    },
    {
      category: 'משימות',
      capabilities: [
        { input: 'איזה משימות יש?', action: 'הצגת רשימת משימות' },
        { input: 'מה המשימות היום?', action: 'הצגת משימות היום' },
        { input: 'צור משימה מעבר דירה', action: 'יצירת משימה חדשה' },
        { input: 'תמחק את מעבר דירה', action: 'מחיקת משימה' },
        { input: 'תמחק את המשימה מעבר דירה', action: 'מחיקת משימה' }
      ]
    }
  ];

  // טעינת דוגמאות מ-localStorage
  useEffect(() => {
    const savedExamples = localStorage.getItem('aiTrainingExamples');
    if (savedExamples) {
      setExamples(JSON.parse(savedExamples));
    }
  }, []);

  // שמירת דוגמאות ל-localStorage
  const saveExamples = (newExamples) => {
    localStorage.setItem('aiTrainingExamples', JSON.stringify(newExamples));
    setExamples(newExamples);
  };

  const handleAddExample = () => {
    if (newExample.input.trim() && newExample.expectedAction.trim()) {
      const example = {
        id: Date.now(),
        input: newExample.input.trim(),
        expectedAction: newExample.expectedAction.trim(),
        createdAt: new Date().toISOString()
      };
      const updatedExamples = [...examples, example];
      saveExamples(updatedExamples);
      setNewExample({ input: '', expectedAction: '' });
    }
  };

  const handleEditExample = (id) => {
    const example = examples.find(e => e.id === id);
    if (example) {
      setNewExample({ input: example.input, expectedAction: example.expectedAction });
      setEditingId(id);
    }
  };

  const handleUpdateExample = () => {
    if (editingId && newExample.input.trim() && newExample.expectedAction.trim()) {
      const updatedExamples = examples.map(e => 
        e.id === editingId 
          ? { ...e, input: newExample.input.trim(), expectedAction: newExample.expectedAction.trim() }
          : e
      );
      saveExamples(updatedExamples);
      setNewExample({ input: '', expectedAction: '' });
      setEditingId(null);
    }
  };

  const handleDeleteExample = (id) => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק את הדוגמה?')) {
      const updatedExamples = examples.filter(e => e.id !== id);
      saveExamples(updatedExamples);
    }
  };

  const handleCancelEdit = () => {
    setNewExample({ input: '', expectedAction: '' });
    setEditingId(null);
  };

  return (
    <div className="ai-training-container">
      <div className="card">
        <h2 className="card-title">🎓 הדרכת AI - ניהול יכולות הבוט</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          כאן תוכל להוסיף דוגמאות חדשות שילמדו את הבוט מה לעשות, ולראות את כל היכולות הקיימות שלו.
        </p>

        {/* טופס הוספת/עריכת דוגמה */}
        <div className="training-form">
          <h3 style={{ marginBottom: '1rem' }}>
            {editingId ? '✏️ עריכת דוגמה' : '➕ הוספת דוגמה חדשה'}
          </h3>
          
          <div className="form-group">
            <label htmlFor="input-example">המשפט שהמשתמש אומר:</label>
            <input
              id="input-example"
              type="text"
              className="form-input"
              placeholder="לדוגמה: 'מה האירועים מחר?'"
              value={newExample.input}
              onChange={(e) => setNewExample({ ...newExample, input: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="action-example">מה הבוט צריך לעשות:</label>
            <textarea
              id="action-example"
              className="form-textarea"
              rows="3"
              placeholder="לדוגמה: 'להציג את רשימת האירועים מחר'"
              value={newExample.expectedAction}
              onChange={(e) => setNewExample({ ...newExample, expectedAction: e.target.value })}
            />
          </div>

          <div className="form-actions">
            {editingId ? (
              <>
                <button className="btn btn-primary" onClick={handleUpdateExample}>
                  💾 שמור שינויים
                </button>
                <button className="btn btn-secondary" onClick={handleCancelEdit}>
                  ❌ ביטול
                </button>
              </>
            ) : (
              <button className="btn btn-primary" onClick={handleAddExample}>
                ➕ הוסף דוגמה
              </button>
            )}
          </div>
        </div>
      </div>

      {/* טבלת יכולות קיימות */}
      <div className="card">
        <h3 className="card-title">📋 יכולות קיימות של הבוט</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          אלה כל הדברים שהבוט כבר יודע לעשות:
        </p>

        {existingCapabilities.map((category, categoryIndex) => (
          <div key={categoryIndex} className="capability-category">
            <h4 className="category-title">{category.category}</h4>
            <div className="capabilities-table">
              <table>
                <thead>
                  <tr>
                    <th>המשפט שהמשתמש אומר</th>
                    <th>מה הבוט עושה</th>
                  </tr>
                </thead>
                <tbody>
                  {category.capabilities.map((capability, index) => (
                    <tr key={index}>
                      <td className="input-cell">
                        <code>{capability.input}</code>
                      </td>
                      <td className="action-cell">{capability.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* טבלת דוגמאות מותאמות אישית */}
      {examples.length > 0 && (
        <div className="card">
          <h3 className="card-title">⭐ דוגמאות מותאמות אישית</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            דוגמאות שהוספת כדי ללמד את הבוט:
          </p>

          <div className="custom-examples-table">
            <table>
              <thead>
                <tr>
                  <th>המשפט שהמשתמש אומר</th>
                  <th>מה הבוט צריך לעשות</th>
                  <th>פעולות</th>
                </tr>
              </thead>
              <tbody>
                {examples.map((example) => (
                  <tr key={example.id}>
                    <td className="input-cell">
                      <code>{example.input}</code>
                    </td>
                    <td className="action-cell">{example.expectedAction}</td>
                    <td className="actions-cell">
                      <button
                        className="btn-icon"
                        onClick={() => handleEditExample(example.id)}
                        title="ערוך"
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleDeleteExample(example.id)}
                        title="מחק"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AITraining;

