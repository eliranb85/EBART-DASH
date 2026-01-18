const OPENROUTER_API_KEY = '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';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// פונקציה לזיהוי ופרסור בקשות ליצירת אירועים
export function parseEventRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  // מילות מפתח ליצירת אירוע
  const eventKeywords = [
    'צור אירוע', 'הוסף אירוע', 'יצור אירוע', 'תוסיף אירוע',
    'תיצור אירוע', 'תוסיף לי אירוע', 'תיצור לי אירוע',
    'אירוע חדש', 'קבע אירוע', 'תקבע אירוע',
    'תוסיף', 'תיצור', 'הוסף', 'צור', 'קבע'
  ];
  
  // בדיקה אם יש מילת מפתח + המילה "אירוע"
  const hasEventWord = lowerMessage.includes('אירוע');
  const hasActionKeyword = eventKeywords.some(keyword => lowerMessage.includes(keyword));
  const hasEventKeyword = hasActionKeyword && hasEventWord;
  
  if (!hasEventKeyword) {
    console.log('❌ No event keyword found in message:', { hasEventWord, hasActionKeyword, message });
    return null;
  }
  
  console.log('✅ Event keyword detected, parsing event data...');

  // חילוץ שם האירוע
  let title = '';
  
  // חיפוש שם בסוף ההודעה (לפני מילות זמן)
  const timeWords = ['היום', 'מחר', 'בשעה', 'שעה', 'ב-', 'ל-', 'מ-', 'עד'];
  const timeWordPattern = new RegExp(`(${timeWords.join('|')})`, 'i');
  const timeWordIndex = message.search(timeWordPattern);
  
  if (timeWordIndex > 0) {
    // שם האירוע לפני מילת הזמן
    const beforeTime = message.substring(0, timeWordIndex);
    const afterKeyword = beforeTime.split(new RegExp(eventKeywords.join('|'), 'i'))[1];
    if (afterKeyword) {
      title = afterKeyword.trim().replace(/[:"'-]/g, ' ').replace(/\s+/g, ' ').trim();
    }
  }
  
  // חיפוש שם אחרי מילת הזמן (למקרה שהשם בסוף)
  if (!title || title.length < 2) {
    const afterTime = message.substring(timeWordIndex > 0 ? timeWordIndex : 0);
    // חיפוש מילה אחרי מקף או רווח
    const dashMatch = afterTime.match(/[-–—]\s*([^\s]+(?:\s+[^\s]+)*)/);
    if (dashMatch) {
      title = dashMatch[1].trim();
    } else {
      // חיפוש מילה אחרונה משמעותית
      const words = afterTime.split(/\s+/).filter(w => 
        w.length > 2 && 
        !timeWords.some(tw => w.includes(tw)) &&
        !eventKeywords.some(k => w.includes(k)) &&
        !/^\d+$/.test(w) && // לא מספרים
        !['אירוע', 'ליצור', 'להוסיף', 'תוסיף', 'תיצור'].includes(w)
      );
      if (words.length > 0) {
        title = words[words.length - 1]; // המילה האחרונה
      }
    }
  }
  
  // אם עדיין לא מצאנו, ננסה חיפוש כללי
  if (!title || title.length < 2) {
    const titlePatterns = [
      /(?:שם|כותרת|אירוע)[\s:]*["']?([^"'\n]+)["']?/i,
      /(?:ליצור|להוסיף|ליצירה|להוספה)[\s:]*["']?([^"'\n]+)["']?/i,
      /["']([^"'\n]+)["']/,
      /(?:אירוע|שם)[\s:]+([^\s]+(?:\s+[^\s]+)*)/i
    ];
    
    for (const pattern of titlePatterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        title = match[1].trim();
        break;
      }
    }
  }
  
  // אם עדיין לא מצאנו, נשתמש במילה הראשונה המשמעותית
  if (!title || title.length < 2) {
    const afterKeyword = message.split(new RegExp(eventKeywords.join('|'), 'i'))[1];
    if (afterKeyword) {
      const words = afterKeyword.trim().split(/\s+/).filter(w => 
        w.length > 2 && 
        !timeWords.some(tw => w.includes(tw)) &&
        !eventKeywords.some(k => w.includes(k)) &&
        !/^\d+$/.test(w)
      );
      title = words[0] || 'אירוע חדש';
    }
  }
  
  // ניקוי סופי
  if (title) {
    title = title.replace(/[:"'-]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  
  if (!title || title.length < 2) {
    title = 'אירוע חדש';
  }

  // חילוץ תאריך
  const now = new Date();
  let startDate = new Date(now);
  let endDate = new Date(now);
  
  // איפוס שעות לתחילת היום
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);
  
  // בדיקת "מחר" - קודם, כי זה יותר ספציפי
  if (lowerMessage.includes('מחר')) {
    startDate = new Date(now);
    startDate.setDate(startDate.getDate() + 1);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(startDate);
  }
  // בדיקת "היום" או "עכשיו"
  else if (lowerMessage.includes('היום') || lowerMessage.includes('עכשיו')) {
    startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(startDate);
  }
  
  // בדיקת תאריך ספציפי (DD/MM או DD-MM)
  const datePattern = /(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{4}))?/;
  const dateMatch = message.match(datePattern);
  if (dateMatch) {
    const day = parseInt(dateMatch[1]);
    const month = parseInt(dateMatch[2]) - 1; // חודשים ב-JS הם 0-11
    const year = dateMatch[3] ? parseInt(dateMatch[3]) : now.getFullYear();
    startDate = new Date(year, month, day);
    startDate.setHours(0, 0, 0, 0);
    endDate = new Date(startDate);
  }
  
  // חילוץ שעה
  const timePatterns = [
    /בשעה\s*(\d{1,2})(?::(\d{2}))?/,
    /(\d{1,2}):(\d{2})/,
    /(\d{1,2})\s*(?:שעות?|:)/,
    /(\d{1,2})\s*(?:בוקר|צהריים|ערב|לילה)/
  ];
  
  let hour = 9; // ברירת מחדל 9:00
  let minute = 0;
  
  // בדיקת טווח שעות (18-קעקוע או 18-20)
  const timeRangePattern = /(\d{1,2})[-\s–—]+([^\s]+)/;
  const timeRangeMatch = message.match(timeRangePattern);
  
  if (timeRangeMatch) {
    const firstNum = parseInt(timeRangeMatch[1]);
    const secondPart = timeRangeMatch[2];
    const secondNum = parseInt(secondPart);
    
    // אם החלק השני הוא מספר - זה טווח שעות
    if (!isNaN(secondNum)) {
      hour = firstNum;
      const endHour = secondNum;
      endDate = new Date(startDate);
      endDate.setHours(endHour, 0, 0, 0);
    } else {
      // אם החלק השני הוא טקסט - זה שם האירוע והמספר הראשון הוא השעה
      hour = firstNum;
      // עדכון שם האירוע אם לא נמצא קודם
      if (!title || title.length < 2) {
        title = secondPart.trim();
      }
    }
  } else {
    // חיפוש שעה רגיל
    for (const pattern of timePatterns) {
      const match = message.match(pattern);
      if (match) {
        hour = parseInt(match[1]) || hour;
        minute = parseInt(match[2]) || 0;
        break;
      }
    }
  }
  
  // בדיקת "ערב" או "לילה" - הוספת 12 לשעה
  if (lowerMessage.includes('ערב') || lowerMessage.includes('לילה')) {
    if (hour < 12) {
      hour += 12;
    }
  }
  
  // אם השעה היא 18 ומעלה, זה כבר ערב
  if (hour >= 18 && hour < 24) {
    // כבר נכון
  } else if (hour < 12 && (lowerMessage.includes('18') || lowerMessage.includes('19') || lowerMessage.includes('20'))) {
    // אם ההודעה כוללת 18-20, זה ערב
    const eveningMatch = message.match(/(1[89]|2[0-3])/);
    if (eveningMatch) {
      hour = parseInt(eveningMatch[1]);
    }
  }
  
  startDate.setHours(hour, minute, 0, 0);
  if (!timeRangeMatch) {
    endDate = new Date(startDate);
    endDate.setHours(hour + 1, minute, 0, 0); // ברירת מחדל: שעה אחת
  }
  
  // חילוץ סוג אירוע
  let type = 'other';
  if (lowerMessage.includes('תערוכה') || lowerMessage.includes('exhibition')) {
    type = 'exhibition';
  } else if (lowerMessage.includes('פגישה') || lowerMessage.includes('appointment') || lowerMessage.includes('meeting')) {
    type = 'appointment';
  } else if (lowerMessage.includes('מועד') || lowerMessage.includes('deadline')) {
    type = 'deadline';
  } else if (lowerMessage.includes('ישיבה')) {
    type = 'meeting';
  } else if (lowerMessage.includes('חג') || lowerMessage.includes('holiday')) {
    type = 'holiday';
  }
  
  // אם לא מצאנו שם, נשתמש בהודעה המקורית
  if (!title || title.length < 2) {
    // נסה לחלץ את המילה הראשונה המשמעותית
    const words = message.split(/\s+/).filter(w => 
      w.length > 2 && 
      !eventKeywords.some(k => w.includes(k)) &&
      !['היום', 'מחר', 'בשעה', 'אירוע', 'ליצור', 'להוסיף'].includes(w)
    );
    title = words[0] || 'אירוע חדש';
  }
  
  // וידוא שהתאריכים תקינים
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    console.error('❌ Invalid dates parsed:', { startDate, endDate });
    return null;
  }
  
  // וידוא שתאריך סיום לא לפני תאריך התחלה
  if (endDate < startDate) {
    console.warn('⚠️ End date before start date, adjusting...');
    endDate = new Date(startDate);
    endDate.setHours(startDate.getHours() + 1, startDate.getMinutes(), 0, 0);
  }
  
  const eventData = {
    title: title,
    type: type,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    allDay: false,
    color: getColorForType(type),
    priority: 'medium'
  };
  
  console.log('✅ Parsed event data:', eventData);
  return eventData;
}

function getColorForType(type) {
  const colors = {
    exhibition: '#FF8C69',
    appointment: '#4A90E2',
    deadline: '#FF4444',
    meeting: '#9B59B6',
    holiday: '#F39C12',
    other: '#4A5568'
  };
  return colors[type] || colors.other;
}

export async function createEventFromAI(eventData) {
  // פונקציה זו יכולה להיות מורחבת בעתיד
  return eventData;
}

// פונקציה לזיהוי בקשות למידע על יצירות
export function getArtworksInfo(message) {
  const lowerMessage = message.toLowerCase();
  
  const infoKeywords = [
    'תן לי מידע', 'הראה לי', 'מה היצירות', 'רשימת יצירות',
    'כל היצירות', 'שמות היצירות', 'מחירי היצירות', 'מידות היצירות',
    'תן לי את', 'הצג לי', 'מה יש', 'איזה יצירות'
  ];
  
  const hasInfoKeyword = infoKeywords.some(keyword => lowerMessage.includes(keyword));
  const hasArtworkWord = lowerMessage.includes('יציר') || lowerMessage.includes('יצירה');
  
  if (!hasInfoKeyword || !hasArtworkWord) {
    return null;
  }
  
  // זיהוי סוג המידע המבוקש
  if (lowerMessage.includes('שם') || lowerMessage.includes('שמות')) {
    return { type: 'names' };
  } else if (lowerMessage.includes('מחיר') || lowerMessage.includes('מחירים')) {
    return { type: 'prices' };
  } else if (lowerMessage.includes('מידה') || lowerMessage.includes('מידות') || lowerMessage.includes('גודל')) {
    return { type: 'dimensions' };
  } else {
    return { type: 'all' };
  }
}

// פונקציה לזיהוי בקשות למידע על אירועים
export function getEventsInfo(message) {
  const lowerMessage = message.toLowerCase();
  
  const eventsKeywords = [
    'איזה אירועים', 'אילו אירועים', 'מה האירועים', 'מה יש לי היום',
    'מה האירועים שלי', 'אירועים היום', 'אירועים מחר', 'אירועים השבוע',
    'תן לי את האירועים', 'הצג לי את האירועים', 'מה בלוח השנה',
    'איזה אירוע', 'אילו אירוע', 'מה יש בתאריך', 'מה יש ב-',
    'אירועים קרבים', 'אירועים קרובים', 'אירועים הבאים',
    'תערוכה', 'פגישה', 'ישיבה', 'מועד'
  ];
  
  const hasEventKeyword = eventsKeywords.some(keyword => lowerMessage.includes(keyword));
  
  if (!hasEventKeyword) {
    return null;
  }
  
  // זיהוי סוג תאריך
  let dateType = 'today';
  if (lowerMessage.includes('מחר')) {
    dateType = 'tomorrow';
  } else if (lowerMessage.includes('השבוע') || lowerMessage.includes('שבוע')) {
    dateType = 'week';
  } else if (lowerMessage.includes('החודש') || lowerMessage.includes('חודש')) {
    dateType = 'month';
  } else if (lowerMessage.includes('קרוב') || lowerMessage.includes('קרב') || lowerMessage.includes('הבא')) {
    dateType = 'upcoming';
  } else if (lowerMessage.includes('היום')) {
    dateType = 'today';
  } else {
    dateType = 'all';
  }
  
  return { type: dateType };
}

// פונקציה לזיהוי בקשות למחיקת אירועים
export function parseDeleteEventRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  const deleteKeywords = [
    'מחק אירוע', 'תמחק אירוע', 'מחוק אירוע', 'תמחק לי אירוע',
    'תוסיף למחוק', 'למחוק אירוע', 'מחיקה של אירוע',
    'תבטל אירוע', 'תסיר אירוע', 'תמחק את האירוע'
  ];
  
  const hasDeleteKeyword = deleteKeywords.some(keyword => lowerMessage.includes(keyword));
  
  if (!hasDeleteKeyword) {
    return null;
  }
  
  // חילוץ שם האירוע
  let eventName = '';
  
  // חיפוש שם האירוע אחרי מילות המחיקה
  for (const keyword of deleteKeywords) {
    if (lowerMessage.includes(keyword)) {
      const afterKeyword = message.substring(message.toLowerCase().indexOf(keyword) + keyword.length).trim();
      // חיפוש שם בסוף או אחרי מילות קישור
      const nameMatch = afterKeyword.match(/["']([^"']+)["']|([^\s]+(?:\s+[^\s]+)*)/);
      if (nameMatch) {
        eventName = (nameMatch[1] || nameMatch[2] || '').trim();
        // הסרת מילות קישור נפוצות
        eventName = eventName.replace(/^(את|ה-|האירוע|השם|שם)/i, '').trim();
        break;
      }
    }
  }
  
  // אם לא מצאנו, ננסה לקחת את המילה האחרונה משמעותית
  if (!eventName || eventName.length < 2) {
    const words = message.split(/\s+/).filter(w => 
      w.length > 1 && 
      !deleteKeywords.some(k => w.includes(k)) &&
      !['אירוע', 'האירוע', 'את', 'ה-', 'למחוק', 'מחיקה'].includes(w.toLowerCase())
    );
    if (words.length > 0) {
      eventName = words[words.length - 1];
    }
  }
  
  if (!eventName || eventName.length < 2) {
    return null; // לא נמצא שם אירוע
  }
  
  return { eventName: eventName.trim() };
}

// פונקציה לזיהוי בקשות למחיקת משימות
export function parseDeleteTaskRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  const deleteActionKeywords = ['מחק', 'תמחק', 'מחוק', 'תבטל', 'תסיר', 'למחוק', 'מחיקה'];
  const taskWords = ['משימה', 'משימות', 'משמה', 'משמות'];
  
  const deleteKeywords = [
    'מחק משימה', 'תמחק משימה', 'מחוק משימה', 'תמחק לי משימה',
    'תוסיף למחוק', 'למחוק משימה', 'מחיקה של משימה',
    'תבטל משימה', 'תסיר משימה', 'תמחק את המשימה'
  ];
  
  const hasDeleteKeyword = deleteKeywords.some(keyword => lowerMessage.includes(keyword));
  const hasDeleteAction = deleteActionKeywords.some(keyword => lowerMessage.includes(keyword));
  const hasTaskWord = taskWords.some(word => lowerMessage.includes(word));
  
  // תבניות: "תמחק את X", "מחק X", "תסיר X" (ללא "משימה")
  const deletePatterns = [
    /(?:מחק|תמחק|מחוק|תבטל|תסיר)\s+(?:את|ה-)?\s*([^\s]+(?:\s+[^\s]+)*)/i,
    /(?:תמחק|מחק|תסיר)\s+את\s+([^\s]+(?:\s+[^\s]+)*)/i
  ];
  const hasDeletePattern = deletePatterns.some(pattern => pattern.test(message));
  
  // בדיקה אם יש הקשר אחר (יצירה, אירוע) - אז זה לא משימה
  const hasNonTaskContext = lowerMessage.includes('יצירה') || lowerMessage.includes('יצירות') || 
                            lowerMessage.includes('אירוע') || lowerMessage.includes('אירועים');
  
  // אם יש מילת מחיקה + מילת משימה, או מילת מחיקה + תבנית מחיקה (ללא הקשר אחר)
  const isDeleteTaskRequest = (hasDeleteKeyword) || 
                               (hasDeleteAction && hasTaskWord) ||
                               (hasDeletePattern && !hasNonTaskContext);
  
  if (!isDeleteTaskRequest) {
    return null;
  }
  
  // חילוץ שם המשימה
  let taskName = '';
  
  // חיפוש שם המשימה בתבניות מחיקה
  for (const pattern of deletePatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      taskName = match[1].trim();
      taskName = taskName.replace(/^(את|ה-|המשימה|המשימות|השם|שם|משימה|משימות)/i, '').trim();
      if (taskName.length >= 2) break;
    }
  }
  
  // חיפוש שם המשימה אחרי מילות המחיקה (אם לא מצאנו בתבניות)
  if (!taskName || taskName.length < 2) {
    for (const keyword of deleteKeywords) {
      if (lowerMessage.includes(keyword)) {
        const afterKeyword = message.substring(message.toLowerCase().indexOf(keyword) + keyword.length).trim();
        // חיפוש שם בסוף או אחרי מילות קישור
        const nameMatch = afterKeyword.match(/["']([^"']+)["']|([^\s]+(?:\s+[^\s]+)*)/);
        if (nameMatch) {
          taskName = (nameMatch[1] || nameMatch[2] || '').trim();
          // הסרת מילות קישור נפוצות
          taskName = taskName.replace(/^(את|ה-|המשימה|המשימות|השם|שם|משימה|משימות)/i, '').trim();
          if (taskName.length >= 2) break;
        }
      }
    }
  }
  
  // אם עדיין לא מצאנו, ננסה לקחת את המילה האחרונה משמעותית
  if (!taskName || taskName.length < 2) {
    const words = message.split(/\s+/).filter(w => 
      w.length > 1 && 
      !deleteKeywords.some(k => w.includes(k)) &&
      !deleteActionKeywords.some(k => w.includes(k)) &&
      !taskWords.some(t => w.includes(t)) &&
      !['את', 'ה-', 'למחוק', 'מחיקה'].includes(w.toLowerCase())
    );
    if (words.length > 0) {
      // קח את המילה האחרונה (בדרך כלל שם המשימה)
      taskName = words[words.length - 1];
      // אם יש שתי מילים אחרונות, קח את שתיהן (למשל "מעבר דירה")
      if (words.length >= 2 && words[words.length - 2].length >= 2) {
        taskName = `${words[words.length - 2]} ${taskName}`;
      }
    }
  }
  
  if (!taskName || taskName.length < 2) {
    return null; // לא נמצא שם משימה
  }
  
  return { taskName: taskName.trim() };
}

// פונקציה לזיהוי בקשות למידע על משימות
export function getTasksInfo(message) {
  const lowerMessage = message.toLowerCase();
  
  const tasksKeywords = [
    'איזה משימות', 'אילו משימות', 'מה המשימות', 'מה יש לי היום',
    'מה המשימות שלי', 'משימות היום', 'משימות מחר', 'משימות השבוע',
    'תן לי את המשימות', 'הצג לי את המשימות', 'מה ברשימת המשימות',
    'איזה משימה', 'אילו משימה', 'מה יש במשימות',
    'משימות קרבות', 'משימות קרובות', 'משימות הבאות',
    'רשימת משימות', 'כל המשימות', 'שמות המשימות'
  ];
  
  // זיהוי שגיאות הקלדה נפוצות: "משמות" במקום "משימות"
  const taskWordVariations = ['משימות', 'משימה', 'משמות', 'משמה', 'משימותי'];
  const hasTaskWord = taskWordVariations.some(word => lowerMessage.includes(word));
  
  // תבניות פשוטות יותר: "איזה יש", "מה יש", "אילו יש" (ללא המילה "משימות")
  const simplePatterns = [
    /איזה\s+(יש|היו|ישנם)/i,
    /אילו\s+(יש|היו|ישנם)/i,
    /מה\s+(יש|היו|ישנם)/i
  ];
  const hasSimplePattern = simplePatterns.some(pattern => pattern.test(message));
  
  // תבניות עם מילת משימה: "איזה משימות יש", "איזה משמות יש", "מה משימות יש"
  const taskPatterns = [
    /איזה\s+(משימות|משימה|משמות|משמה)\s+(יש|היו|ישנם)/i,
    /אילו\s+(משימות|משימה|משמות|משמה)\s+(יש|היו|ישנם)/i,
    /מה\s+(משימות|משימה|משמות|משמה)\s+(יש|היו|ישנם)/i,
    /איזה\s+(משימות|משימה|משמות|משמה)\s+יש/i,
    /אילו\s+(משימות|משימה|משמות|משמה)\s+יש/i,
    /מה\s+(משימות|משימה|משמות|משמה)\s+יש/i
  ];
  const hasTaskPattern = taskPatterns.some(pattern => pattern.test(message));
  
  const hasTaskKeyword = tasksKeywords.some(keyword => lowerMessage.includes(keyword));
  
  // בדיקה אם זו שאלה על משימות (אבל לא על יצירות או אירועים)
  const hasNonTaskKeywords = lowerMessage.includes('יצירות') || lowerMessage.includes('אירועים') || 
                             lowerMessage.includes('יצירה') || lowerMessage.includes('אירוע');
  
  // אם יש מילת מפתח ספציפית למשימות, או תבנית פשוטה + מילת משימה, או תבנית עם מילת משימה, ואין מילות מפתח אחרות
  const isTaskQuery = (hasTaskKeyword || hasTaskPattern || (hasSimplePattern && hasTaskWord)) && !hasNonTaskKeywords;
  
  if (!isTaskQuery) {
    return null;
  }
  
  // זיהוי סוג תאריך
  let dateType = 'all';
  if (lowerMessage.includes('מחר')) {
    dateType = 'tomorrow';
  } else if (lowerMessage.includes('השבוע') || lowerMessage.includes('שבוע')) {
    dateType = 'week';
  } else if (lowerMessage.includes('היום')) {
    dateType = 'today';
  } else if (lowerMessage.includes('קרוב') || lowerMessage.includes('קרב') || lowerMessage.includes('הבא')) {
    dateType = 'upcoming';
  } else {
    dateType = 'all';
  }
  
  return { type: dateType };
}

// פונקציה לזיהוי בקשות לעריכת אירועים
export function parseUpdateEventRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  // מילות מפתח לעדכון - כולל וריאציות
  const updateActionKeywords = [
    'ערוך', 'תערוך', 'עדכן', 'תעדכן', 'שנה', 'תשנה', 'תשני',
    'עריכה', 'עדכון', 'שינוי', 'שינויי', 'תעדכן', 'תערוכי'
  ];
  
  const eventWords = ['אירוע', 'ארוע', 'אירועים', 'ארועים'];
  
  // בדיקה אם יש מילת פעולה + מילת אירוע
  const hasUpdateAction = updateActionKeywords.some(keyword => lowerMessage.includes(keyword));
  const hasEventWord = eventWords.some(word => lowerMessage.includes(word));
  
  // בדיקה גם על ביטויים ספציפיים
  const specificPatterns = [
    'ערוך אירוע', 'תערוך אירוע', 'עדכן אירוע', 'תעדכן אירוע',
    'שנה אירוע', 'תשנה אירוע', 'תשנה את האירוע', 'תערוך את האירוע',
    'עדכן את האירוע', 'שינוי אירוע', 'עריכת אירוע',
    'ערוך ארוע', 'תערוך ארוע', 'עדכן ארוע', 'תעדכן ארוע',
    'שנה ארוע', 'תשנה ארוע', 'תשנה את הארוע', 'תערוך את הארוע',
    'עדכן את הארוע', 'שינוי ארוע', 'עריכת ארוע',
    'תשנה את השעה', 'תשנה את התאריך', 'תעדכן את השעה', 'תעדכן את התאריך',
    'שנה את השעה', 'שנה את התאריך', 'עדכן את השעה', 'עדכן את התאריך',
    'תשנה באירוע', 'תשנה בארוע', 'שנה באירוע', 'שנה בארוע',
    'שם האירוע', 'שם הארוע', 'שם אירוע', 'שם ארוע'
  ];
  
  const hasSpecificPattern = specificPatterns.some(pattern => lowerMessage.includes(pattern));
  
  // בדיקה נוספת: אם יש שם + "לשעה" או "בשעה" - זה כנראה בקשה לעדכון שעה
  const timeUpdatePattern = /([^\s]+(?:\s+[^\s]+)*?)\s+(?:לשעה|בשעה|שעה)[:\s]*(\d{1,2})/i;
  const timeMatch = message.match(timeUpdatePattern);
  const hasTimeUpdatePattern = timeMatch !== null;
  
  const hasUpdateKeyword = hasSpecificPattern || (hasUpdateAction && hasEventWord) || hasTimeUpdatePattern;
  
  if (!hasUpdateKeyword) {
    console.log('❌ No update event keyword found:', { hasUpdateAction, hasEventWord, hasTimeUpdatePattern, message });
    return null;
  }
  
  console.log('✅ Update event keyword detected, parsing update data...');
  
  // חילוץ שם האירוע
  let eventName = '';
  
  // חיפוש שם האירוע במבנים שונים:
  // 1. "תירוש לשעה 11:00" - שם ישר לפני "לשעה" או "בשעה"
  // 2. "תשנה באירוע תירוש את השעה" - בין "באירוע" ל"את"
  // 3. "של ארוע תירוש" או "של אירוע תירוש" או "של תירוש"
  // 4. "שם האירוע תירוש לשעה"
  const namePatterns = [
    // "תירוש לשעה" או "תירוש בשעה" - שם ישר לפני זמן
    /^([^\s]+(?:\s+[^\s]+)*?)\s+(?:לשעה|בשעה|שעה)[:\s]*(\d{1,2})/i,
    /([^\s]+(?:\s+[^\s]+)*?)\s+(?:לשעה|בשעה|שעה)[:\s]*(\d{1,2})/i,
    // "תשנה באירוע X את השעה" או "תשנה בארוע X את התאריך"
    /(?:תשנה|שנה|ערוך|תערוך|עדכן|תעדכן)\s+(?:ב|ב-)?(?:אירוע|ארוע)\s+([^\s]+(?:\s+[^\s]+)*?)\s+(?:את|את ה-|ה-)/i,
    // "שם האירוע X לשעה" או "שם הארוע X"
    /שם\s+ה?(?:אירוע|ארוע)\s+([^\s]+(?:\s+[^\s]+)*?)(?:\s+(?:לשעה|לשם|להיום|למחר|בשעה|שעה|ל-|ב-|היום|מחר))/i,
    // "של ארוע תירוש" או "של אירוע תירוש"
    /(?:של|את)\s+(?:אירוע|ארוע)\s+([^\s]+(?:\s+[^\s]+)*?)(?:\s+(?:לשעה|לשם|להיום|למחר|בשעה|שעה|ל-|ב-|היום|מחר))/i,
    // "של תירוש"
    /(?:של|את)\s+([^\s]+(?:\s+[^\s]+)*?)(?:\s+(?:לשעה|לשם|להיום|למחר|בשעה|שעה|ל-|ב-|היום|מחר))/i,
    // "בארוע תירוש" או "באירוע תירוש" - ללא מילת פעולה
    /(?:ב|ב-)(?:אירוע|ארוע)\s+([^\s]+)/i,
    // "של ארוע תירוש" או "של אירוע תירוש" - בסוף ההודעה
    /(?:של|את)\s+(?:אירוע|ארוע)\s+([^\s]+)/i,
    // "של תירוש" - בסוף ההודעה
    /(?:של|את)\s+([^\s]+)/i
  ];
  
  for (const pattern of namePatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      eventName = match[1].trim();
      // הסרת מילות עזר מתחילת השם
      eventName = eventName.replace(/^(את|ה-|האירוע|הארוע|השם|שם|אירוע|ארוע|השעה|התאריך)/i, '').trim();
      // הסרת מילות עזר מסוף השם (לפני "לשעה" וכו')
      eventName = eventName.replace(/\s+(?:לשעה|לשם|להיום|למחר|בשעה|שעה|ל-|ב-|היום|מחר).*$/i, '').trim();
      if (eventName.length >= 2 && !['השעה', 'התאריך', 'שעה', 'תאריך'].includes(eventName.toLowerCase())) {
        break;
      }
    }
  }
  
  // אם לא מצאנו, נחפש אחרי מילות הפעולה
  if (!eventName || eventName.length < 2) {
    for (const actionKeyword of updateActionKeywords) {
      if (lowerMessage.includes(actionKeyword)) {
        const afterAction = message.substring(message.toLowerCase().indexOf(actionKeyword) + actionKeyword.length).trim();
        // חיפוש שם לפני "ל-" או "של" או "שם" או "בשעה"
        const namePatterns = [
          /["']([^"']+)["']/,
          /([^\s]+(?:\s+[^\s]+)*?)\s+(?:ל|של|שם|היום|מחר|בשעה|שעה|ב-|ל-|לשעה)/i,
          /([^\s]+(?:\s+[^\s]+)*?)(?:\s+(?:ל|של|שם))/i,
          /([^\s]+(?:\s+[^\s]+)*)/,
        ];
        
        for (const pattern of namePatterns) {
          const match = afterAction.match(pattern);
          if (match && match[1]) {
            eventName = match[1].trim();
            eventName = eventName.replace(/^(את|ה-|האירוע|הארוע|השם|שם|אירוע|ארוע)/i, '').trim();
            if (eventName.length >= 2) break;
          }
        }
        if (eventName.length >= 2) break;
      }
    }
  }
  
  // אם עדיין לא מצאנו, ננסה לקחת מילה משמעותית
  if (!eventName || eventName.length < 2) {
    const words = message.split(/\s+/).filter(w => 
      w.length > 1 && 
      !updateActionKeywords.some(k => w.includes(k)) &&
      !eventWords.some(ew => w.includes(ew)) &&
      !['את', 'ה-', 'לערוך', 'עריכה', 'לעדכן', 'עדכון', 'של', 'השעה', 'התאריך', 'לשעה', 'לשם', 'בשעה', 'שעה', 'תאריך', 'השם'].includes(w.toLowerCase())
    );
    // קח את המילה הראשונה או השניה (השם האירוע בדרך כלל)
    if (words.length >= 1) {
      eventName = words[0];
      // אם המילה הראשונה נראית כמו "שם" או "אירוע", קח את הבאה
      if ((eventName === 'שם' || eventName === 'אירוע' || eventName === 'ארוע') && words.length > 1) {
        eventName = words[1];
      }
      // וודא שזה לא "השעה" או "שעה" או "תאריך"
      if (['השעה', 'שעה', 'תאריך', 'התאריך'].includes(eventName.toLowerCase())) {
        eventName = '';
      }
    }
  }
  
  if (!eventName || eventName.length < 2) {
    return null; // לא נמצא שם אירוע
  }
  
  // חילוץ פרטים לעדכון
  const updateData = {};
  
  // חילוץ שם חדש
  const newNamePatterns = [
    /שם[:\s]+["']?([^"'\n]+)["']?/i,
    /(?:לשם|לשם החדש|שם החדש)[:\s]+["']?([^"'\n]+)["']?/i,
  ];
  for (const pattern of newNamePatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      updateData.title = match[1].trim();
      break;
    }
  }
  
  // חילוץ תאריך חדש
  const now = new Date();
  let newStartDate = null;
  let newEndDate = null;
  
  // בדיקת "מחר"
  if (lowerMessage.includes('מחר')) {
    newStartDate = new Date(now);
    newStartDate.setDate(newStartDate.getDate() + 1);
    newStartDate.setHours(0, 0, 0, 0);
    newEndDate = new Date(newStartDate);
  }
  // בדיקת "היום"
  else if (lowerMessage.includes('היום')) {
    newStartDate = new Date(now);
    newStartDate.setHours(0, 0, 0, 0);
    newEndDate = new Date(newStartDate);
  }
  
  // חילוץ תאריך ספציפי (DD/MM או DD-MM)
  const datePattern = /(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{4}))?/;
  const dateMatch = message.match(datePattern);
  if (dateMatch) {
    const day = parseInt(dateMatch[1]);
    const month = parseInt(dateMatch[2]) - 1;
    const year = dateMatch[3] ? parseInt(dateMatch[3]) : now.getFullYear();
    newStartDate = new Date(year, month, day);
    newStartDate.setHours(0, 0, 0, 0);
    newEndDate = new Date(newStartDate);
  }
  
  // חילוץ שעה חדשה
  let newHour = null;
  let newMinute = 0;
  
  const timePatterns = [
    /(?:לשעה|בשעה|שעה)[:\s]*(\d{1,2})(?::(\d{2}))?/i,
    /(?:לשעה|בשעה|שעה)\s+(?:היא|הוא|זה)?\s*(\d{1,2})(?::(\d{2}))?/i,
    /(\d{1,2}):(\d{2})/,
    /(\d{1,2})\s*(?:שעות?|:)/,
  ];
  
  for (const pattern of timePatterns) {
    const match = message.match(pattern);
    if (match) {
      newHour = parseInt(match[1]);
      newMinute = parseInt(match[2]) || 0;
      break;
    }
  }
  
  // טיפול בשעה ותאריך
  // אם יש שעה אבל אין תאריך חדש, נסמן שיש עדכון שעה בלבד
  if (newHour !== null && !newStartDate) {
    // אם יש "מחר" או "היום" בהודעה, זה עדכון תאריך + שעה
    if (lowerMessage.includes('מחר')) {
      newStartDate = new Date(now);
      newStartDate.setDate(newStartDate.getDate() + 1);
      newStartDate.setHours(newHour, newMinute, 0, 0);
      newEndDate = new Date(newStartDate);
      newEndDate.setHours(newHour + 1, newMinute, 0, 0);
      updateData.startDate = newStartDate.toISOString();
      updateData.endDate = newEndDate.toISOString();
    } else if (lowerMessage.includes('היום')) {
      newStartDate = new Date(now);
      newStartDate.setHours(newHour, newMinute, 0, 0);
      newEndDate = new Date(newStartDate);
      newEndDate.setHours(newHour + 1, newMinute, 0, 0);
      updateData.startDate = newStartDate.toISOString();
      updateData.endDate = newEndDate.toISOString();
    } else {
      // רק עדכון שעה - נסמן hourOnly (נשתמש בתאריך הקיים של האירוע)
      updateData.hourOnly = true;
      updateData.hour = newHour;
      updateData.minute = newMinute;
    }
  } else if (newStartDate) {
    // יש תאריך (או תאריך + שעה)
    if (newHour !== null) {
      newStartDate.setHours(newHour, newMinute, 0, 0);
      newEndDate = new Date(newStartDate);
      newEndDate.setHours(newHour + 1, newMinute, 0, 0);
    }
    updateData.startDate = newStartDate.toISOString();
    updateData.endDate = newEndDate ? newEndDate.toISOString() : newStartDate.toISOString();
  }
  
  return {
    eventName: eventName.trim(),
    updateData: Object.keys(updateData).length > 0 ? updateData : null
  };
}

// פונקציה לזיהוי בקשות ליצירת משימות
export function parseTaskRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  const taskKeywords = [
    'צור משימה', 'הוסף משימה', 'יצור משימה', 'תוסיף משימה',
    'תיצור משימה', 'תוסיף לי משימה', 'תיצור לי משימה',
    'משימה חדשה', 'הוסף משימה חדשה', 'צור לי משימה'
  ];
  
  const hasTaskKeyword = taskKeywords.some(keyword => lowerMessage.includes(keyword));
  
  if (!hasTaskKeyword) {
    return null;
  }
  
  // חילוץ שם המשימה
  let title = '';
  
  // חיפוש שם המשימה
  for (const keyword of taskKeywords) {
    if (lowerMessage.includes(keyword)) {
      const afterKeyword = message.substring(message.toLowerCase().indexOf(keyword) + keyword.length).trim();
      const nameMatch = afterKeyword.match(/["']([^"']+)["']|([^\s]+(?:\s+[^\s]+)*?)(?:\s+(?:עם|בתור|בעדיפות|בסטטוס|ל-|ב-))/i);
      if (nameMatch) {
        title = (nameMatch[1] || nameMatch[2] || '').trim();
        title = title.replace(/^(את|ה-|המשימה|השם|שם)/i, '').trim();
        if (title.length >= 2) break;
      }
    }
  }
  
  // אם לא מצאנו, ננסה לקחת את המילה הראשונה משמעותית
  if (!title || title.length < 2) {
    const words = message.split(/\s+/).filter(w => 
      w.length > 1 && 
      !taskKeywords.some(k => w.includes(k)) &&
      !['משימה', 'המשימה', 'את', 'ה-', 'ליצור', 'להוסיף'].includes(w.toLowerCase())
    );
    if (words.length > 0) {
      title = words[0];
    }
  }
  
  if (!title || title.length < 2) {
    return null;
  }
  
  // חילוץ עדיפות
  let priority = 'medium';
  if (lowerMessage.includes('קריטית') || lowerMessage.includes('critical')) {
    priority = 'critical';
  } else if (lowerMessage.includes('גבוהה') || lowerMessage.includes('high')) {
    priority = 'high';
  } else if (lowerMessage.includes('נמוכה') || lowerMessage.includes('low')) {
    priority = 'low';
  }
  
  // חילוץ סטטוס
  let status = 'new';
  if (lowerMessage.includes('מוכן') || lowerMessage.includes('ready')) {
    status = 'ready';
  } else if (lowerMessage.includes('בתהליך') || lowerMessage.includes('in-progress') || lowerMessage.includes('בתהליך עבודה')) {
    status = 'in-progress';
  } else if (lowerMessage.includes('נעשה') || lowerMessage.includes('done') || lowerMessage.includes('הושלם')) {
    status = 'done';
  }
  
  // חילוץ תאריך יעד
  let dueDate = null;
  const now = new Date();
  
  if (lowerMessage.includes('מחר')) {
    dueDate = new Date(now);
    dueDate.setDate(dueDate.getDate() + 1);
  } else if (lowerMessage.includes('היום')) {
    dueDate = new Date(now);
  }
  
  // חילוץ תאריך ספציפי
  const datePattern = /(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{4}))?/;
  const dateMatch = message.match(datePattern);
  if (dateMatch) {
    const day = parseInt(dateMatch[1]);
    const month = parseInt(dateMatch[2]) - 1;
    const year = dateMatch[3] ? parseInt(dateMatch[3]) : now.getFullYear();
    dueDate = new Date(year, month, day);
  }
  
  // חילוץ מוטב (assignee)
  let assignee = '';
  const assigneePatterns = [
    /(?:למוטב|למשתמש|לאדם)[:\s]+["']?([^"'\n]+)["']?/i,
    /(?:ל-|למי)[:\s]+(["']?[^"'\n]+["']?)/i,
  ];
  
  for (const pattern of assigneePatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      assignee = match[1].trim();
      break;
    }
  }
  
  const taskData = {
    title: title.trim(),
    priority: priority,
    status: status,
    assignee: assignee || undefined,
    dueDate: dueDate ? dueDate.toISOString() : undefined
  };
  
  // הסרת שדות undefined
  Object.keys(taskData).forEach(key => {
    if (taskData[key] === undefined) {
      delete taskData[key];
    }
  });
  
  console.log('✅ Parsed task data:', taskData);
  return taskData;
}

// פונקציה לזיהוי בקשות לשינוי סטטוס יצירות
export function parseUpdateArtworkStatusRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  const statusKeywords = [
    'סמן יצירה כנמכר', 'סמן כנמכר', 'שינוי סטטוס', 'עדכן סטטוס',
    'יצירה נמכרה', 'נמכר', 'מכור', 'עדכן ליצירה',
    'שנה סטטוס', 'ערוך יצירה'
  ];
  
  const hasStatusKeyword = statusKeywords.some(keyword => lowerMessage.includes(keyword));
  const hasArtworkWord = lowerMessage.includes('יציר') || lowerMessage.includes('יצירה');
  
  if (!hasStatusKeyword || !hasArtworkWord) {
    return null;
  }
  
  // חילוץ שם היצירה
  let artworkName = '';
  
  // חיפוש שם היצירה
  const namePatterns = [
    /יצירה[:\s]+["']?([^"'\n]+)["']?/i,
    /(["'])([^"']+)\1/,
    /(?:שם|כותרת)[:\s]+["']?([^"'\n]+)["']?/i,
  ];
  
  for (const pattern of namePatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      artworkName = match[1].trim();
      artworkName = artworkName.replace(/^(את|ה-|היצירה|השם|שם)/i, '').trim();
      if (artworkName.length >= 2) break;
    }
  }
  
  // אם לא מצאנו, ננסה לקחת את המילה האחרונה משמעותית
  if (!artworkName || artworkName.length < 2) {
    const words = message.split(/\s+/).filter(w => 
      w.length > 1 && 
      !statusKeywords.some(k => w.includes(k)) &&
      !['יצירה', 'היצירה', 'את', 'ה-', 'כנמכר', 'נמכר'].includes(w.toLowerCase())
    );
    if (words.length > 0) {
      artworkName = words[words.length - 1];
    }
  }
  
  if (!artworkName || artworkName.length < 2) {
    return null;
  }
  
  // חילוץ סטטוס חדש
  let newStatus = 'נמכר';
  if (lowerMessage.includes('זמין') || lowerMessage.includes('available')) {
    newStatus = 'זמין למכירה';
  } else if (lowerMessage.includes('נמכר') || lowerMessage.includes('sold')) {
    newStatus = 'נמכר';
  }
  
  return {
    artworkName: artworkName.trim(),
    saleStatus: newStatus
  };
}

// פונקציה לזיהוי בקשות למידע על מכירות
export function getSalesInfo(message) {
  const lowerMessage = message.toLowerCase();
  
  const salesKeywords = [
    'כמה נמכר', 'כמה נמכרו', 'כמה מהן נמכרו', 'כמה מהן נמכר',
    'כמה יצירות נמכרו', 'כמה יצירות נמכר', 'כמה יצירה נמכרה',
    'מספר מכירות', 'כמות מכירות', 'סטטיסטיקות מכירות',
    'יצירות נמכרות', 'יצירות שנמכרו', 'מכירות',
    'תן לי מידע על מכירות', 'מה המכירות', 'איזה יצירות נמכרו',
    'איזה מהן נמכרו', 'איזה מהן נמכר', 'כמה נמכרו מהן',
    'כמה יצירות נמכרו מהן', 'כמה נמכרו בסך הכל', 'כמה נמכר בסך הכל',
    'כמה נמכר בכלל', 'כמה נמכרו בכלל', 'כמה נמכרו סה"כ', 'כמה נמכר סה"כ'
  ];
  
  const hasSalesKeyword = salesKeywords.some(keyword => lowerMessage.includes(keyword));
  
  if (!hasSalesKeyword) {
    return null;
  }
  
  return { type: 'sales' };
}

// פונקציה לזיהוי ופרסור בקשות ליצירת יצירות
export function parseArtworkRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  // מילות מפתח ליצירת יצירה
  const artworkKeywords = [
    'צור יצירה', 'הוסף יצירה', 'יצור יצירה', 'תוסיף יצירה',
    'תיצור יצירה', 'תוסיף לי יצירה', 'תיצור לי יצירה',
    'יצירה חדשה', 'הוסף יצירה חדשה'
  ];
  
  const hasArtworkKeyword = artworkKeywords.some(keyword => lowerMessage.includes(keyword));
  
  if (!hasArtworkKeyword) {
    return null;
  }
  
  console.log('✅ Artwork keyword detected, parsing artwork data...');
  
  // חילוץ שם היצירה
  let title = '';
  const titlePatterns = [
    /(?:שם|כותרת|יצירה)[\s:]*["']?([^"'\n]+)["']?/i,
    /(?:ליצור|להוסיף|ליצירה|להוספה)[\s:]*["']?([^"'\n]+)["']?/i,
    /["']([^"'\n]+)["']/,
    /(?:יצירה|שם)[\s:]+([^\s]+(?:\s+[^\s]+)*)/i
  ];
  
  for (const pattern of titlePatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      title = match[1].trim();
      break;
    }
  }
  
  // אם לא מצאנו שם, ננסה לקחת מילה משמעותית
  if (!title || title.length < 2) {
    const afterKeyword = message.split(new RegExp(artworkKeywords.join('|'), 'i'))[1];
    if (afterKeyword) {
      const words = afterKeyword.trim().split(/\s+/).filter(w => 
        w.length > 2 && 
        !['יצירה', 'ליצור', 'להוסיף', 'תוסיף', 'תיצור'].includes(w)
      );
      title = words[0] || 'יצירה חדשה';
    }
  }
  
  // חילוץ שם האמן
  let artistName = '';
  const artistPatterns = [
    /(?:אמן|מאת|על ידי)[\s:]*["']?([^"'\n]+)["']?/i,
    /אמן[:\s]+([^\s]+(?:\s+[^\s]+)*)/i
  ];
  
  for (const pattern of artistPatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      artistName = match[1].trim();
      break;
    }
  }
  
  // חילוץ מחיר
  let price = null;
  const pricePatterns = [
    /(?:מחיר|מחירו|עולה)[\s:]*(\d+(?:\.\d+)?)/i,
    /(\d+(?:\.\d+)?)\s*(?:שקל|שקלים|דולר|דולרים|אירו|יורו|usd|eur|ils)/i
  ];
  
  for (const pattern of pricePatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      price = parseFloat(match[1]);
      break;
    }
  }
  
  // חילוץ מטבע
  let currency = 'USD';
  if (lowerMessage.includes('שקל') || lowerMessage.includes('ils') || lowerMessage.includes('₪')) {
    currency = 'ILS';
  } else if (lowerMessage.includes('אירו') || lowerMessage.includes('יורו') || lowerMessage.includes('eur')) {
    currency = 'EUR';
  } else if (lowerMessage.includes('דולר') || lowerMessage.includes('usd') || lowerMessage.includes('$')) {
    currency = 'USD';
  }
  
  // חילוץ מידות
  let width = null;
  let height = null;
  let unit = 'cm';
  
  const dimensionPatterns = [
    /(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(cm|mm|in|inch|ס"מ|מ"מ|אינץ')?/i,
    /רוחב[:\s]*(\d+(?:\.\d+)?)\s*גובה[:\s]*(\d+(?:\.\d+)?)/i,
    /(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)/
  ];
  
  for (const pattern of dimensionPatterns) {
    const match = message.match(pattern);
    if (match) {
      width = parseFloat(match[1]);
      height = parseFloat(match[2]);
      if (match[3]) {
        const unitMatch = match[3].toLowerCase();
        if (unitMatch.includes('mm') || unitMatch.includes('מ"מ')) {
          unit = 'mm';
        } else if (unitMatch.includes('in') || unitMatch.includes('inch') || unitMatch.includes('אינץ')) {
          unit = 'in';
        } else {
          unit = 'cm';
        }
      }
      break;
    }
  }
  
  // חילוץ שנה
  let year = null;
  const yearPattern = /(?:שנה|year)[\s:]*(\d{4})/i;
  const yearMatch = message.match(yearPattern);
  if (yearMatch) {
    year = yearMatch[1];
  }
  
  // חילוץ סטטוס מכירה
  let saleStatus = 'זמין למכירה';
  if (lowerMessage.includes('נמכר') || lowerMessage.includes('sold')) {
    saleStatus = 'נמכר';
  }
  
  const artworkData = {
    title: title || 'יצירה חדשה',
    artistName: artistName || undefined,
    price: price || undefined,
    currency: currency,
    width: width ? String(width) : undefined,
    height: height ? String(height) : undefined,
    unit: unit,
    year: year || undefined,
    saleStatus: saleStatus,
    status: 'publish'
  };
  
  // הסרת שדות undefined
  Object.keys(artworkData).forEach(key => {
    if (artworkData[key] === undefined) {
      delete artworkData[key];
    }
  });
  
  console.log('✅ Parsed artwork data:', artworkData);
  return artworkData;
}

export async function sendAIMessage(message, model = 'meta-llama/llama-3.1-8b-instruct:free') {
  try {
    console.log('🤖 Sending message to AI:', message);
    
    // הודעת מערכת עם הקשר מלא
    const systemMessage = `אתה עוזר AI מקצועי למערכת ניהול יצירות אמנות (EB Art Management System).

המערכת כוללת את התכונות הבאות:
- ניהול יצירות אמנות: הוספה, עריכה, מחיקה, שינוי סטטוס (נמכר/זמין למכירה), סנכרון עם WordPress
- ניהול קטגוריות: יצירה ועריכה של קטגוריות
- לוח שנה ואירועים: יצירה, עריכה, מחיקה וניהול תערוכות, פגישות, מועדים
- משימות: לוח Kanban לניהול משימות עם סטטוסים (חדש, מוכן לעבודה, בתהליך, נעשה) ועדיפויות (נמוכה, בינונית, גבוהה, קריטית)
- אנליטיקה: סטטיסטיקות, דוחות, מעקב מכירות
- ייצוא: ייצוא נתונים ל-Excel

הוראות מפורטות:
- ענה תמיד בעברית בצורה מקצועית וידידותית
- אתה יכול לעזור בניהול כל חלקי המערכת: יצירות, אירועים, משימות

יצירות אמנות:
- יצירת יצירה: "תוסיף יצירה [שם] מאת [אמן] במחיר [מחיר]"
- שינוי סטטוס: "סמן יצירה [שם] כנמכר" או "עדכן יצירה [שם] לזמין למכירה"
- מידע על יצירות: "תן לי מידע על כל היצירות" או "מה שמות היצירות" או "מה מחירי היצירות"

אירועים:
- יצירת אירוע: "תוסיף אירוע [שם] להיום בשעה [שעה]" או "צור אירוע [שם] מחר"
- עריכת אירוע: "ערוך אירוע [שם] שם חדש: [שם חדש]" או "ערוך אירוע [שם] מחר בשעה [שעה]" או "שנה אירוע [שם] תאריך: [תאריך]"
- מחיקת אירוע: "תמחק אירוע [שם]" או "מחק את האירוע [שם]"
- מידע על אירועים: "איזה אירועים יש היום?" או "מה האירועים מחר?" או "מה האירועים השבוע?"

משימות:
- יצירת משימה: "תוסיף משימה [שם]" או "צור משימה [שם] בעדיפות גבוהה" או "צור משימה [שם] מוטב: [שם]" או "צור משימה [שם] תאריך יעד: [תאריך]"
- סטטוסים: חדש (new), מוכן לעבודה (ready), בתהליך (in-progress), נעשה (done)
- עדיפויות: נמוכה (low), בינונית (medium), גבוהה (high), קריטית (critical)

- אם המשתמש מבקש פעולה מסוימת, הסבר שהמערכת תזהה את הבקשה ותבצע אותה אוטומטית
- אם המשתמש שואל איך לעשות משהו, הסבר את הפורמט המדויק
- אם אינך יודע משהו, הודה בכך והצע חלופות
- השתמש באימוג'ים במידה (לא יותר מדי)
- תמיד תן מידע מדויק ומפורט על המערכת`;

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'EB Art Management System',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: model,
        messages: [
          {
            role: 'system',
            content: systemMessage
          },
          {
            role: 'user',
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ AI Response received:', data);

    if (data.choices && data.choices.length > 0) {
      return data.choices[0].message.content;
    } else {
      throw new Error('No response from AI');
    }
  } catch (error) {
    console.error('❌ Error calling AI:', error);
    throw error;
  }
}

export async function sendAIMessageWithContext(message, context = {}) {
  try {
    // בניית system message עם כל הנתונים מהמערכת
    let systemMessage = `אתה עוזר AI למערכת ניהול יצירות אמנות (EB Art Management System).

המערכת כוללת:
- ניהול יצירות אמנות: הוספה, עריכה, מחיקה, סנכרון עם WordPress
- ניהול קטגוריות: יצירה ועריכה של קטגוריות
- לוח שנה ואירועים: ניהול תערוכות, פגישות, מועדים
- משימות: לוח Kanban לניהול משימות
- אנליטיקה: סטטיסטיקות, דוחות, מעקב מכירות
- ייצוא: ייצוא נתונים ל-Excel

ענה תמיד בעברית, בצורה מקצועית וידידותית.`;

    // הוספת הנתונים הרלוונטיים מהמערכת
    if (context.artworks) {
      systemMessage += `\n\nנתונים על יצירות אמנות במערכת:\n`;
      systemMessage += `- סה"כ יצירות: ${context.artworks.total}\n`;
      systemMessage += `- יצירות שנמכרו: ${context.artworks.sold}\n`;
      systemMessage += `- יצירות זמינות למכירה: ${context.artworks.available}\n`;
      if (context.artworks.sample && context.artworks.sample.length > 0) {
        systemMessage += `\nדוגמאות יצירות:\n`;
        context.artworks.sample.forEach((art, idx) => {
          systemMessage += `${idx + 1}. ${art.title || 'ללא כותרת'}`;
          if (art.artist) systemMessage += ` - אמן: ${art.artist}`;
          if (art.price) systemMessage += `, מחיר: ${art.price} ${art.currency || 'USD'}`;
          if (art.status) systemMessage += `, סטטוס: ${art.status}`;
          systemMessage += `\n`;
        });
      }
    }

    if (context.events) {
      systemMessage += `\n\nנתונים על אירועים במערכת:\n`;
      systemMessage += `- סה"כ אירועים: ${context.events.total}\n`;
      systemMessage += `- אירועים היום: ${context.events.today}\n`;
      systemMessage += `- אירועים קרובים: ${context.events.upcoming}\n`;
      if (context.events.todayList && context.events.todayList.length > 0) {
        systemMessage += `\nהאירועים היום:\n`;
        context.events.todayList.forEach((event, idx) => {
          systemMessage += `${idx + 1}. ${event.title || 'ללא כותרת'}`;
          if (event.time) systemMessage += ` - ${event.time}`;
          if (event.type) systemMessage += ` (${event.type})`;
          systemMessage += `\n`;
        });
      }
    }

    if (context.tasks) {
      systemMessage += `\n\nנתונים על משימות במערכת:\n`;
      systemMessage += `- סה"כ משימות: ${context.tasks.total}\n`;
      systemMessage += `- משימות חדשות: ${context.tasks.new}\n`;
      systemMessage += `- משימות בתהליך: ${context.tasks.inProgress}\n`;
      systemMessage += `- משימות שהושלמו: ${context.tasks.done}\n`;
      systemMessage += `- משימות קריטיות: ${context.tasks.critical}\n`;
      if (context.tasks.sample && context.tasks.sample.length > 0) {
        systemMessage += `\nדוגמאות משימות:\n`;
        context.tasks.sample.forEach((task, idx) => {
          systemMessage += `${idx + 1}. ${task.title || 'ללא כותרת'}`;
          if (task.status) {
            const statusLabels = { 'new': 'חדש', 'ready': 'מוכן לעבודה', 'in-progress': 'בתהליך', 'done': 'נעשה' };
            systemMessage += ` - סטטוס: ${statusLabels[task.status] || task.status}`;
          }
          if (task.priority) {
            const priorityLabels = { 'low': 'נמוכה', 'medium': 'בינונית', 'high': 'גבוהה', 'critical': 'קריטית' };
            systemMessage += `, עדיפות: ${priorityLabels[task.priority] || task.priority}`;
          }
          if (task.assignee) systemMessage += `, מוטב: ${task.assignee}`;
          if (task.dueDate) systemMessage += `, תאריך יעד: ${new Date(task.dueDate).toLocaleDateString('he-IL')}`;
          systemMessage += `\n`;
        });
      }
    }

    systemMessage += `\n\nהוראות חשובות:
- אם המשתמש שואל "איזה אירועים יש היום?" - תן תשובה מדויקת בהתבסס על הנתונים למעלה
- אם המשתמש שואל על יצירות - תן תשובה בהתבסס על הנתונים למעלה
- אם המשתמש שואל על משימות - תן תשובה בהתבסס על הנתונים למעלה
- אם המשתמש מבקש ליצור אירוע, יצירה או משימה, הסבר שהמערכת תזהה את הבקשה ותיצור אוטומטית
- אם המשתמש מבקש לערוך אירוע (למשל "ערוך אירוע תירוש שם חדש: פגישה" או "ערוך אירוע תירוש מחר בשעה 15:00"), הסבר שהמערכת תזהה את הבקשה ותערוך את האירוע אוטומטית
- אם המשתמש מבקש למחוק אירוע (למשל "תמחק אירוע תירוש"), הסבר שהמערכת תזהה את הבקשה ותמחק את האירוע אוטומטית
- אם המשתמש מבקש לשנות סטטוס יצירה (למשל "סמן יצירה [שם] כנמכר"), הסבר שהמערכת תזהה את הבקשה ותעדכן את הסטטוס אוטומטית
- אם המשתמש מבקש ליצור משימה (למשל "תוסיף משימה [שם]" או "צור משימה [שם] בעדיפות גבוהה"), הסבר שהמערכת תזהה את הבקשה ותיצור את המשימה אוטומטית
- אם אינך יודע משהו, הודה בכך
- השתמש באימוג'ים במידה (לא יותר מדי)`;

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'EB Art Management System',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'meta-llama/llama-3.1-8b-instruct:free',
        messages: [
          {
            role: 'system',
            content: systemMessage
          },
          {
            role: 'user',
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.choices && data.choices.length > 0) {
      return data.choices[0].message.content;
    } else {
      throw new Error('No response from AI');
    }
  } catch (error) {
    console.error('❌ Error calling AI with context:', error);
    throw error;
  }
}

