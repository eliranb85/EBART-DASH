import { 
  parseEventRequest, 
  parseDeleteEventRequest, 
  parseUpdateEventRequest, 
  parseArtworkRequest, 
  parseTaskRequest, 
  parseDeleteTaskRequest,
  parseUpdateArtworkStatusRequest, 
  getArtworksInfo, 
  getSalesInfo, 
  getEventsInfo,
  getTasksInfo,
  sendAIMessage,
  sendAIMessageWithContext
} from './aiService';
import { 
  createEvent, 
  deleteEvent, 
  updateEvent, 
  getArtworks, 
  createArtwork, 
  updateArtwork, 
  getAllEvents, 
  getUpcomingEvents, 
  getEvents, 
  createTask, 
  getTasks,
  deleteTask
} from './api';

// Handlers לטיפול בסוגי בקשות שונים
export async function handleEventsInfoRequest(eventsInfoRequest) {
  let events = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  if (eventsInfoRequest.type === 'today') {
    const endOfToday = new Date(today);
    endOfToday.setHours(23, 59, 59, 999);
    events = await getEvents(today.toISOString(), endOfToday.toISOString());
  } else if (eventsInfoRequest.type === 'tomorrow') {
    const endOfTomorrow = new Date(tomorrow);
    endOfTomorrow.setHours(23, 59, 59, 999);
    events = await getEvents(tomorrow.toISOString(), endOfTomorrow.toISOString());
  } else if (eventsInfoRequest.type === 'week') {
    const endOfWeek = new Date(today);
    endOfWeek.setDate(endOfWeek.getDate() + 7);
    events = await getEvents(today.toISOString(), endOfWeek.toISOString());
  } else if (eventsInfoRequest.type === 'upcoming') {
    events = await getUpcomingEvents(10);
  } else {
    events = await getAllEvents();
  }
  
  let eventsMessage = '';
  if (events.length === 0) {
    if (eventsInfoRequest.type === 'today') {
      eventsMessage = '📅 אין אירועים היום.';
    } else if (eventsInfoRequest.type === 'tomorrow') {
      eventsMessage = '📅 אין אירועים מחר.';
    } else {
      eventsMessage = '📅 אין אירועים במערכת.';
    }
  } else {
    if (eventsInfoRequest.type === 'today') {
      eventsMessage = `📅 האירועים היום (${events.length}):\n\n`;
    } else if (eventsInfoRequest.type === 'tomorrow') {
      eventsMessage = `📅 האירועים מחר (${events.length}):\n\n`;
    } else if (eventsInfoRequest.type === 'week') {
      eventsMessage = `📅 האירועים השבוע (${events.length}):\n\n`;
    } else if (eventsInfoRequest.type === 'upcoming') {
      eventsMessage = `📅 האירועים הקרובים (${events.length}):\n\n`;
    } else {
      eventsMessage = `📅 כל האירועים (${events.length}):\n\n`;
    }
    
    events.forEach((event, idx) => {
      const startDate = new Date(event.startDate);
      const endDate = new Date(event.endDate);
      eventsMessage += `${idx + 1}. ${event.title || 'ללא כותרת'}\n`;
      eventsMessage += `   📅 ${startDate.toLocaleDateString('he-IL')}\n`;
      eventsMessage += `   ⏰ ${startDate.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`;
      if (!event.allDay && startDate.toDateString() === endDate.toDateString()) {
        eventsMessage += ` - ${endDate.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`;
      }
      eventsMessage += `\n`;
      if (event.type) {
        eventsMessage += `   📌 סוג: ${event.type}\n`;
      }
      if (event.description) {
        eventsMessage += `   📝 ${event.description}\n`;
      }
      eventsMessage += `\n`;
    });
  }
  
  return {
    role: 'assistant',
    content: eventsMessage,
    timestamp: new Date()
  };
};

export async function handleSalesInfoRequest() {
  try {
    const artworks = await getArtworks();
    
    const soldArtworks = artworks.filter(a => a.saleStatus === 'נמכר' || a.saleStatus === 'sold');
    const availableArtworks = artworks.filter(a => a.saleStatus === 'זמין למכירה' || a.saleStatus === 'available' || !a.saleStatus || a.saleStatus === '');
    const totalArtworks = artworks.length;
    const soldCount = soldArtworks.length;
    const availableCount = availableArtworks.length;
    
    const totalSalesValue = soldArtworks.reduce((sum, art) => {
      const price = art.price || 0;
      return sum + price;
    }, 0);
    
    const averageSalePrice = soldCount > 0 ? totalSalesValue / soldCount : 0;
    
    const topSoldArtworks = soldArtworks
      .filter(a => a.price)
      .sort((a, b) => (b.price || 0) - (a.price || 0))
      .slice(0, 5);
    
    let salesMessage = `📊 סטטיסטיקות מכירות:\n\n`;
    salesMessage += `✅ יצירות שנמכרו: ${soldCount} מתוך ${totalArtworks}\n`;
    salesMessage += `🛒 יצירות זמינות למכירה: ${availableCount}\n`;
    
    if (totalArtworks > 0) {
      const salesPercentage = ((soldCount / totalArtworks) * 100).toFixed(1);
      salesMessage += `📈 אחוז מכירות: ${salesPercentage}%\n`;
    }
    
    if (soldCount > 0) {
      salesMessage += `\n💰 סכום כולל של מכירות: ${totalSalesValue.toLocaleString('he-IL')} ${artworks[0]?.currency || 'USD'}\n`;
      salesMessage += `📊 ממוצע מחיר מכירה: ${averageSalePrice.toLocaleString('he-IL', { maximumFractionDigits: 2 })} ${artworks[0]?.currency || 'USD'}\n`;
      
      if (topSoldArtworks.length > 0) {
        salesMessage += `\n🏆 היצירות הכי יקרות שנמכרו:\n`;
        topSoldArtworks.forEach((art, idx) => {
          salesMessage += `${idx + 1}. ${art.title || 'ללא כותרת'}`;
          if (art.artistName) salesMessage += ` - ${art.artistName}`;
          salesMessage += `: ${art.price?.toLocaleString('he-IL')} ${art.currency || 'USD'}\n`;
        });
      }
      
      if (soldArtworks.length > 0 && soldArtworks.length <= 20) {
        salesMessage += `\n📋 רשימת יצירות שנמכרו:\n`;
        soldArtworks.forEach((art, idx) => {
          salesMessage += `${idx + 1}. ${art.title || 'ללא כותרת'}`;
          if (art.artistName) salesMessage += ` - ${art.artistName}`;
          if (art.price) salesMessage += ` (${art.price.toLocaleString('he-IL')} ${art.currency || 'USD'})`;
          salesMessage += `\n`;
        });
      }
    } else {
      salesMessage += `\n⚠️ עדיין לא נמכרו יצירות במערכת.`;
    }
    
    return {
      role: 'assistant',
      content: salesMessage,
      timestamp: new Date()
    };
  } catch (error) {
    console.error('❌ Error getting sales info:', error);
    let errorMessage = '❌ לא הצלחתי לקבל מידע על המכירות. ';
    if (error.message) {
      errorMessage += error.message;
    } else if (error.response?.data?.error) {
      errorMessage += error.response.data.error;
    } else {
      errorMessage += 'אנא נסה שוב מאוחר יותר.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleArtworksInfoRequest(artworkInfoRequest) {
  const artworks = await getArtworks();
  let infoMessage = '';
  
  if (artworkInfoRequest.type === 'all') {
    infoMessage = `📊 מידע על כל היצירות (${artworks.length} יצירות):\n\n`;
    artworks.slice(0, 20).forEach((art, idx) => {
      infoMessage += `${idx + 1}. ${art.title || 'ללא כותרת'}\n`;
      if (art.artistName) infoMessage += `   👤 אמן: ${art.artistName}\n`;
      if (art.price) infoMessage += `   💰 מחיר: ${art.price} ${art.currency || 'USD'}\n`;
      if (art.width && art.height) infoMessage += `   📐 מידות: ${art.width} x ${art.height} ${art.unit || 'cm'}\n`;
      if (art.saleStatus) infoMessage += `   📊 סטטוס: ${art.saleStatus}\n`;
      infoMessage += '\n';
    });
    if (artworks.length > 20) {
      infoMessage += `... ועוד ${artworks.length - 20} יצירות`;
    }
  } else if (artworkInfoRequest.type === 'names') {
    infoMessage = `📋 שמות היצירות (${artworks.length} יצירות):\n\n`;
    artworks.forEach((art, idx) => {
      infoMessage += `${idx + 1}. ${art.title || 'ללא כותרת'}`;
      if (art.artistName) infoMessage += ` - ${art.artistName}`;
      infoMessage += '\n';
    });
  } else if (artworkInfoRequest.type === 'prices') {
    infoMessage = `💰 מחירי היצירות:\n\n`;
    artworks.filter(a => a.price).forEach((art, idx) => {
      infoMessage += `${idx + 1}. ${art.title || 'ללא כותרת'}: ${art.price} ${art.currency || 'USD'}\n`;
    });
  } else if (artworkInfoRequest.type === 'dimensions') {
    infoMessage = `📐 מידות היצירות:\n\n`;
    artworks.filter(a => a.width && a.height).forEach((art, idx) => {
      infoMessage += `${idx + 1}. ${art.title || 'ללא כותרת'}: ${art.width} x ${art.height} ${art.unit || 'cm'}\n`;
    });
  }
  
  return {
    role: 'assistant',
    content: infoMessage,
    timestamp: new Date()
  };
};

export async function handleUpdateEventRequest(updateEventRequest) {
  try {
    console.log('✏️ Parsed update event request:', updateEventRequest);
    const allEvents = await getAllEvents();
    
    let eventToUpdate = allEvents.find(e => 
      e.title && e.title.toLowerCase().includes(updateEventRequest.eventName.toLowerCase())
    );
    
    if (!eventToUpdate) {
      const upcomingEvents = await getUpcomingEvents(50);
      eventToUpdate = upcomingEvents.find(e => 
        e.title && e.title.toLowerCase().includes(updateEventRequest.eventName.toLowerCase())
      );
    }
    
    if (eventToUpdate) {
      console.log('🔄 Attempting to update event:', eventToUpdate);
      const updateData = {};
      
      if (updateEventRequest.updateData && updateEventRequest.updateData.title) {
        updateData.title = updateEventRequest.updateData.title;
      }
      
      // אם יש רק עדכון שעה (hourOnly), נשתמש בתאריך הקיים של האירוע
      if (updateEventRequest.updateData && updateEventRequest.updateData.hourOnly) {
        const currentStartDate = new Date(eventToUpdate.startDate);
        currentStartDate.setHours(
          updateEventRequest.updateData.hour || currentStartDate.getHours(),
          updateEventRequest.updateData.minute || currentStartDate.getMinutes(),
          0,
          0
        );
        updateData.startDate = currentStartDate.toISOString();
        const currentEndDate = new Date(currentStartDate);
        currentEndDate.setHours(currentStartDate.getHours() + 1, currentStartDate.getMinutes(), 0, 0);
        updateData.endDate = currentEndDate.toISOString();
      } else if (updateEventRequest.updateData && updateEventRequest.updateData.startDate) {
        updateData.startDate = updateEventRequest.updateData.startDate;
        updateData.endDate = updateEventRequest.updateData.endDate || updateEventRequest.updateData.startDate;
      } else if (updateEventRequest.updateData && updateEventRequest.updateData.endDate) {
        const currentStart = new Date(eventToUpdate.startDate);
        updateData.endDate = updateEventRequest.updateData.endDate;
        updateData.startDate = eventToUpdate.startDate;
      }
      
      if (Object.keys(updateData).length > 0) {
        const updatedEvent = await updateEvent(eventToUpdate._id, updateData);
        console.log('✅ Event updated successfully:', updatedEvent);
        
        let successMessage = `✅ האירוע "${eventToUpdate.title}" עודכן בהצלחה!\n`;
        
        if (updateData.title) {
          successMessage += `📌 שם חדש: ${updateData.title}\n`;
        }
        if (updateData.startDate) {
          const newStartDate = new Date(updateData.startDate);
          successMessage += `📅 תאריך: ${newStartDate.toLocaleDateString('he-IL')}\n`;
          successMessage += `⏰ שעה: ${newStartDate.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}\n`;
        }
        
        return {
          role: 'assistant',
          content: successMessage,
          timestamp: new Date()
        };
      } else {
        return {
          role: 'assistant',
          content: `❌ מצאתי את האירוע "${eventToUpdate.title}", אבל לא הבנתי מה לשנות. אנא ציין מה לשנות (שם, תאריך או שעה).\nדוגמא: "ערוך אירוע תירוש שם חדש: פגישה" או "תשנה את השעה של אירוע תירוש לשעה 15:00"`,
          timestamp: new Date(),
          error: true
        };
      }
    } else {
      return {
        role: 'assistant',
        content: `❌ לא מצאתי אירוע בשם "${updateEventRequest.eventName}". אנא בדוק את שם האירוע ונסה שוב.`,
        timestamp: new Date(),
        error: true
      };
    }
  } catch (updateError) {
    console.error('❌ Error updating event:', updateError);
    let errorMessage = '❌ לא הצלחתי לערוך את האירוע. ';
    if (updateError.message) {
      errorMessage += updateError.message;
    } else if (updateError.response?.data?.error) {
      errorMessage += updateError.response.data.error;
    } else {
      errorMessage += 'אנא נסה לערוך אותו ידנית בלוח השנה.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleDeleteEventRequest(deleteEventRequest) {
  try {
    console.log('🗑️ Parsed delete event request:', deleteEventRequest);
    const allEvents = await getAllEvents();
    
    let eventToDelete = allEvents.find(e => 
      e.title && e.title.toLowerCase().includes(deleteEventRequest.eventName.toLowerCase())
    );
    
    if (!eventToDelete) {
      const upcomingEvents = await getUpcomingEvents(50);
      eventToDelete = upcomingEvents.find(e => 
        e.title && e.title.toLowerCase().includes(deleteEventRequest.eventName.toLowerCase())
      );
    }
    
    if (eventToDelete) {
      console.log('🔄 Attempting to delete event:', eventToDelete);
      const deleted = await deleteEvent(eventToDelete._id);
      
      if (deleted) {
        return {
          role: 'assistant',
          content: `✅ האירוע "${eventToDelete.title}" נמחק בהצלחה!`,
          timestamp: new Date()
        };
      } else {
        throw new Error('המחיקה נכשלה');
      }
    } else {
      return {
        role: 'assistant',
        content: `❌ לא מצאתי אירוע בשם "${deleteEventRequest.eventName}". אנא בדוק את שם האירוע ונסה שוב.`,
        timestamp: new Date(),
        error: true
      };
    }
  } catch (deleteError) {
    console.error('❌ Error deleting event:', deleteError);
    let errorMessage = '❌ לא הצלחתי למחוק את האירוע. ';
    if (deleteError.message) {
      errorMessage += deleteError.message;
    } else if (deleteError.response?.data?.error) {
      errorMessage += deleteError.response.data.error;
    } else {
      errorMessage += 'אנא נסה למחוק אותו ידנית בלוח השנה.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleCreateEventRequest(eventData) {
  try {
    console.log('📅 Parsed event data:', eventData);
    console.log('🔄 Attempting to create event...');
    const createdEvent = await createEvent(eventData);
    console.log('✅ Event created successfully:', createdEvent);
    
    return {
      role: 'assistant',
      content: `✅ האירוע "${eventData.title}" נוצר בהצלחה!\n📅 תאריך: ${new Date(eventData.startDate).toLocaleDateString('he-IL')}\n⏰ שעה: ${new Date(eventData.startDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`,
      timestamp: new Date(),
      eventCreated: true
    };
  } catch (eventError) {
    console.error('❌ Error creating event:', eventError);
    console.error('❌ Error details:', {
      message: eventError.message,
      response: eventError.response?.data,
      status: eventError.response?.status,
      eventData: eventData
    });
    
    let errorMessage = '❌ לא הצלחתי ליצור את האירוע. ';
    
    // בדיקת סוג השגיאה
    if (eventError.response) {
      // שגיאה מהשרת
      const status = eventError.response.status;
      if (status === 404) {
        errorMessage += 'השרת לא נמצא. ודא שהשרת רץ על פורט 5000.';
      } else if (status === 400) {
        errorMessage += `שגיאה בנתונים: ${eventError.response.data?.error || 'נתונים לא תקינים'}`;
      } else if (status === 500) {
        errorMessage += 'שגיאת שרת. נסה שוב בעוד רגע.';
      } else {
        errorMessage += `שגיאה: ${eventError.response.data?.error || eventError.message}`;
      }
    } else if (eventError.message) {
      // שגיאת רשת
      if (eventError.message.includes('Network Error') || eventError.message.includes('Failed to fetch')) {
        errorMessage += 'לא ניתן להתחבר לשרת. ודא שהשרת רץ.';
      } else {
        errorMessage += `שגיאה: ${eventError.message}`;
      }
    } else {
      errorMessage += 'אנא נסה ליצור אותו ידנית בלוח השנה.';
    }
    
    // הוספת פרטי האירוע שניסינו ליצור
    errorMessage += `\n\nפרטי האירוע שניסיתי ליצור:\n📌 שם: ${eventData.title}\n📅 תאריך: ${new Date(eventData.startDate).toLocaleString('he-IL')}\n⏰ שעה: ${new Date(eventData.startDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`;
    
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleCreateTaskRequest(taskData) {
  try {
    console.log('📋 Parsed task data:', taskData);
    console.log('🔄 Attempting to create task...');
    const createdTask = await createTask(taskData);
    console.log('✅ Task created successfully:', createdTask);
    
    return {
      role: 'assistant',
      content: `✅ המשימה "${taskData.title}" נוצרה בהצלחה!\n${taskData.priority ? `⚡ עדיפות: ${taskData.priority === 'critical' ? 'קריטית 🔥' : taskData.priority === 'high' ? 'גבוהה ⬆️' : taskData.priority === 'low' ? 'נמוכה ⬇️' : 'בינונית ➡️'}\n` : ''}${taskData.status ? `📊 סטטוס: ${taskData.status === 'new' ? 'חדש 🆕' : taskData.status === 'ready' ? 'מוכן לעבודה ✅' : taskData.status === 'in-progress' ? 'בתהליך 🔄' : 'נעשה ✔️'}\n` : ''}${taskData.assignee ? `👤 מוטב: ${taskData.assignee}\n` : ''}${taskData.dueDate ? `📅 תאריך יעד: ${new Date(taskData.dueDate).toLocaleDateString('he-IL')}\n` : ''}`,
      timestamp: new Date(),
      taskCreated: true
    };
  } catch (taskError) {
    console.error('❌ Error creating task:', taskError);
    let errorMessage = '❌ לא הצלחתי ליצור את המשימה. ';
    if (taskError.message) {
      errorMessage += taskError.message;
    } else if (taskError.response?.data?.error) {
      errorMessage += taskError.response.data.error;
    } else {
      errorMessage += 'אנא נסה ליצור אותה ידנית.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleDeleteTaskRequest(deleteTaskRequest) {
  try {
    console.log('🗑️ Parsed delete task request:', deleteTaskRequest);
    const allTasks = await getTasks();
    
    let taskToDelete = allTasks.find(t => 
      t.title && t.title.toLowerCase().includes(deleteTaskRequest.taskName.toLowerCase())
    );
    
    if (taskToDelete) {
      console.log('🔄 Attempting to delete task:', taskToDelete);
      const deleted = await deleteTask(taskToDelete._id);
      
      if (deleted) {
        return {
          role: 'assistant',
          content: `✅ המשימה "${taskToDelete.title}" נמחקה בהצלחה!`,
          timestamp: new Date()
        };
      } else {
        throw new Error('המחיקה נכשלה');
      }
    } else {
      return {
        role: 'assistant',
        content: `❌ לא מצאתי משימה בשם "${deleteTaskRequest.taskName}". אנא בדוק את שם המשימה ונסה שוב.`,
        timestamp: new Date(),
        error: true
      };
    }
  } catch (deleteError) {
    console.error('❌ Error deleting task:', deleteError);
    let errorMessage = '❌ לא הצלחתי למחוק את המשימה. ';
    if (deleteError.message) {
      errorMessage += deleteError.message;
    } else if (deleteError.response?.data?.error) {
      errorMessage += deleteError.response.data.error;
    } else {
      errorMessage += 'אנא נסה למחוק אותה ידנית.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleTasksInfoRequest(tasksInfoRequest) {
  try {
    console.log('📋 Getting tasks info:', tasksInfoRequest);
    const allTasks = await getTasks();
    
    let tasks = [];
    const now = new Date();
    
    // סינון לפי תאריך
    if (tasksInfoRequest.type === 'today') {
      tasks = allTasks.filter(t => {
        if (!t.dueDate) return false;
        const dueDate = new Date(t.dueDate);
        return dueDate.toDateString() === now.toDateString();
      });
    } else if (tasksInfoRequest.type === 'tomorrow') {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tasks = allTasks.filter(t => {
        if (!t.dueDate) return false;
        const dueDate = new Date(t.dueDate);
        return dueDate.toDateString() === tomorrow.toDateString();
      });
    } else if (tasksInfoRequest.type === 'week') {
      const weekEnd = new Date(now);
      weekEnd.setDate(weekEnd.getDate() + 7);
      tasks = allTasks.filter(t => {
        if (!t.dueDate) return false;
        const dueDate = new Date(t.dueDate);
        return dueDate >= now && dueDate <= weekEnd;
      });
    } else if (tasksInfoRequest.type === 'upcoming') {
      tasks = allTasks.filter(t => {
        if (!t.dueDate) return false;
        const dueDate = new Date(t.dueDate);
        return dueDate >= now;
      }).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 20);
    } else {
      tasks = allTasks;
    }
    
    let tasksMessage = '';
    
    if (tasks.length === 0) {
      if (tasksInfoRequest.type === 'today') {
        tasksMessage = '📋 אין משימות היום.';
      } else if (tasksInfoRequest.type === 'tomorrow') {
        tasksMessage = '📋 אין משימות מחר.';
      } else {
        tasksMessage = '📋 אין משימות במערכת.';
      }
    } else {
      if (tasksInfoRequest.type === 'today') {
        tasksMessage = `📋 המשימות היום (${tasks.length}):\n\n`;
      } else if (tasksInfoRequest.type === 'tomorrow') {
        tasksMessage = `📋 המשימות מחר (${tasks.length}):\n\n`;
      } else if (tasksInfoRequest.type === 'week') {
        tasksMessage = `📋 המשימות השבוע (${tasks.length}):\n\n`;
      } else if (tasksInfoRequest.type === 'upcoming') {
        tasksMessage = `📋 המשימות הקרובות (${tasks.length}):\n\n`;
      } else {
        tasksMessage = `📋 כל המשימות (${tasks.length}):\n\n`;
      }
      
      tasks.forEach((task, idx) => {
        tasksMessage += `${idx + 1}. ${task.title || 'ללא כותרת'}\n`;
        if (task.dueDate) {
          const dueDate = new Date(task.dueDate);
          tasksMessage += `   📅 תאריך יעד: ${dueDate.toLocaleDateString('he-IL')}\n`;
        }
        if (task.priority) {
          tasksMessage += `   ⚡ עדיפות: ${task.priority}\n`;
        }
        if (task.status) {
          tasksMessage += `   📌 סטטוס: ${task.status}\n`;
        }
        tasksMessage += `\n`;
      });
    }
    
    return {
      role: 'assistant',
      content: tasksMessage,
      timestamp: new Date()
    };
  } catch (error) {
    console.error('❌ Error getting tasks info:', error);
    let errorMessage = '❌ לא הצלחתי לקבל מידע על המשימות. ';
    if (error.message) {
      errorMessage += error.message;
    } else if (error.response?.data?.error) {
      errorMessage += error.response.data.error;
    } else {
      errorMessage += 'אנא נסה שוב מאוחר יותר.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleUpdateArtworkStatusRequest(statusUpdateRequest) {
  try {
    console.log('🔄 Parsed status update request:', statusUpdateRequest);
    const allArtworks = await getArtworks();
    
    const artworkToUpdate = allArtworks.find(a => 
      a.title && a.title.toLowerCase().includes(statusUpdateRequest.artworkName.toLowerCase())
    );
    
    if (artworkToUpdate) {
      console.log('🔄 Attempting to update artwork status:', artworkToUpdate);
      const updated = await updateArtwork(artworkToUpdate._id, {
        saleStatus: statusUpdateRequest.saleStatus
      });
      
      if (updated) {
        return {
          role: 'assistant',
          content: `✅ סטטוס היצירה "${artworkToUpdate.title}" עודכן בהצלחה!\n📊 סטטוס חדש: ${statusUpdateRequest.saleStatus === 'נמכר' ? 'נמכר ✅' : 'זמין למכירה 🛒'}`,
          timestamp: new Date()
        };
      } else {
        throw new Error('העדכון נכשל');
      }
    } else {
      return {
        role: 'assistant',
        content: `❌ לא מצאתי יצירה בשם "${statusUpdateRequest.artworkName}". אנא בדוק את שם היצירה ונסה שוב.`,
        timestamp: new Date(),
        error: true
      };
    }
  } catch (updateError) {
    console.error('❌ Error updating artwork status:', updateError);
    let errorMessage = '❌ לא הצלחתי לעדכן את סטטוס היצירה. ';
    if (updateError.message) {
      errorMessage += updateError.message;
    } else if (updateError.response?.data?.error) {
      errorMessage += updateError.response.data.error;
    } else {
      errorMessage += 'אנא נסה שוב מאוחר יותר.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleCreateArtworkRequest(artworkData) {
  try {
    console.log('🎨 Parsed artwork data:', artworkData);
    console.log('🔄 Attempting to create artwork...');
    const createdArtwork = await createArtwork(artworkData);
    console.log('✅ Artwork created successfully:', createdArtwork);
    
    return {
      role: 'assistant',
      content: `✅ היצירה "${artworkData.title || 'חדשה'}" נוצרה בהצלחה!\n${artworkData.artistName ? `👤 אמן: ${artworkData.artistName}\n` : ''}${artworkData.price ? `💰 מחיר: ${artworkData.price} ${artworkData.currency || 'USD'}\n` : ''}${artworkData.width && artworkData.height ? `📐 מידות: ${artworkData.width} x ${artworkData.height} ${artworkData.unit || 'cm'}\n` : ''}`,
      timestamp: new Date(),
      artworkCreated: true
    };
  } catch (artworkError) {
    console.error('❌ Error creating artwork:', artworkError);
    let errorMessage = '❌ לא הצלחתי ליצור את היצירה. ';
    if (artworkError.message) {
      errorMessage += artworkError.message;
    } else if (artworkError.response?.data?.error) {
      errorMessage += artworkError.response.data.error;
    } else {
      errorMessage += 'אנא נסה שוב מאוחר יותר.';
    }
    return {
      role: 'assistant',
      content: errorMessage,
      timestamp: new Date(),
      error: true
    };
  }
};

export async function handleGenericAIMessage(currentInput) {
  try {
    console.log('🤖 Loading context for AI message...');
    const [artworks, events, upcomingEvents, tasks] = await Promise.all([
      getArtworks().catch(() => []),
      getAllEvents().catch(() => []),
      getUpcomingEvents(10).catch(() => []),
      getTasks().catch(() => [])
    ]);
    
    const totalArtworks = artworks.length;
    const soldArtworks = artworks.filter(a => a.saleStatus === 'נמכר' || a.saleStatus === 'sold');
    const availableArtworks = artworks.filter(a => a.saleStatus === 'זמין למכירה' || a.saleStatus === 'available' || !a.saleStatus);
    const totalEvents = events.length;
    const todayEvents = events.filter(e => {
      const eventDate = new Date(e.startDate);
      const today = new Date();
      return eventDate.toDateString() === today.toDateString();
    });
    
    const totalTasks = tasks.length;
    const newTasks = tasks.filter(t => t.status === 'new');
    const inProgressTasks = tasks.filter(t => t.status === 'in-progress');
    const doneTasks = tasks.filter(t => t.status === 'done');
    const criticalTasks = tasks.filter(t => t.priority === 'critical');
    
    const context = {
      artworks: {
        total: totalArtworks,
        sold: soldArtworks.length,
        available: availableArtworks.length,
        sample: artworks.slice(0, 5).map(a => ({
          title: a.title,
          artist: a.artistName,
          price: a.price,
          currency: a.currency,
          status: a.saleStatus
        }))
      },
      events: {
        total: totalEvents,
        today: todayEvents.length,
        upcoming: upcomingEvents.length,
        todayList: todayEvents.map(e => ({
          title: e.title,
          time: new Date(e.startDate).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }),
          type: e.type
        }))
      },
      tasks: {
        total: totalTasks,
        new: newTasks.length,
        inProgress: inProgressTasks.length,
        done: doneTasks.length,
        critical: criticalTasks.length,
        sample: tasks.slice(0, 5).map(t => ({
          title: t.title,
          status: t.status,
          priority: t.priority,
          assignee: t.assignee,
          dueDate: t.dueDate
        }))
      }
    };
    
    const response = await sendAIMessageWithContext(currentInput, context);
    
    return {
      role: 'assistant',
      content: response,
      timestamp: new Date()
    };
  } catch (contextError) {
    console.error('❌ Error loading context, sending without context:', contextError);
    // Fallback - שליחה בלי context
    console.log('🤖 Sending message to AI without context...');
    const response = await sendAIMessage(currentInput);
    return {
      role: 'assistant',
      content: response,
      timestamp: new Date()
    };
  }
};

// פונקציה ראשית לעיבוד הודעות AI
export async function processAIMessage(currentInput) {
  try {
    // בדיקה אם זו בקשה למידע על אירועים
    const eventsInfoRequest = getEventsInfo(currentInput);
    if (eventsInfoRequest) {
      return await handleEventsInfoRequest(eventsInfoRequest);
    }
    
    // בדיקה אם זו בקשה למידע על מכירות
    if (getSalesInfo(currentInput)) {
      return await handleSalesInfoRequest();
    }
    
    // בדיקה אם זו בקשה למידע על יצירות
    const artworkInfoRequest = getArtworksInfo(currentInput);
    if (artworkInfoRequest) {
      return await handleArtworksInfoRequest(artworkInfoRequest);
    }
    
    // בדיקה אם זו בקשה לעריכת אירוע
    const updateEventRequest = parseUpdateEventRequest(currentInput);
    if (updateEventRequest) {
      return await handleUpdateEventRequest(updateEventRequest);
    }
    
    // בדיקה אם זו בקשה למחיקת אירוע
    const deleteEventRequest = parseDeleteEventRequest(currentInput);
    if (deleteEventRequest) {
      return await handleDeleteEventRequest(deleteEventRequest);
    }
    
    // בדיקה אם זו בקשה ליצירת אירוע
    const eventData = parseEventRequest(currentInput);
    if (eventData) {
      return await handleCreateEventRequest(eventData);
    }
    
    // בדיקה אם זו בקשה למידע על משימות
    const tasksInfoRequest = getTasksInfo(currentInput);
    if (tasksInfoRequest) {
      return await handleTasksInfoRequest(tasksInfoRequest);
    }
    
    // בדיקה אם זו בקשה למחיקת משימה
    const deleteTaskRequest = parseDeleteTaskRequest(currentInput);
    if (deleteTaskRequest) {
      return await handleDeleteTaskRequest(deleteTaskRequest);
    }
    
    // בדיקה אם זו בקשה ליצירת משימה
    const taskData = parseTaskRequest(currentInput);
    if (taskData) {
      return await handleCreateTaskRequest(taskData);
    }
    
    // בדיקה אם זו בקשה לשינוי סטטוס יצירה
    const statusUpdateRequest = parseUpdateArtworkStatusRequest(currentInput);
    if (statusUpdateRequest) {
      return await handleUpdateArtworkStatusRequest(statusUpdateRequest);
    }
    
    // בדיקה אם זו בקשה ליצירת יצירה
    const artworkData = parseArtworkRequest(currentInput);
    if (artworkData) {
      return await handleCreateArtworkRequest(artworkData);
    }
    
    // שליחה ל-AI עם context - כל הנתונים מהמערכת
    return await handleGenericAIMessage(currentInput);
  } catch (error) {
    console.error('❌ Error in processAIMessage:', error);
    console.error('❌ Error details:', {
      message: error.message,
      stack: error.stack,
      input: currentInput
    });
    
    // החזרת הודעת שגיאה למשתמש
    return {
      role: 'assistant',
      content: `❌ מצטער, אירעה שגיאה בעיבוד ההודעה. ${error.message || 'אנא נסה שוב.'}`,
      timestamp: new Date(),
      error: true
    };
  }
};

