// import axios from 'axios';

// const API_BASE = 'http://localhost:5000'; // שנה לכתובת שרת Node שלך

// export async function getArtworks() {
//   try {
//     const response = await axios.get(`${API_BASE}/api/artworks`);
//     console.log(response)
//     return response.data;
    
//   } catch (err) {
//     console.error('שגיאה בשליפת יצירות מהשרת:', err.message);
//     return [];
//   }
// }
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

// Configure axios defaults
axios.defaults.timeout = 10000; // 10 seconds timeout
axios.defaults.withCredentials = false; // Don't send cookies

// Request interceptor - log all requests
axios.interceptors.request.use(
  (config) => {
    console.log('🌐 Axios Request:', {
      method: config.method?.toUpperCase(),
      url: config.url,
      baseURL: config.baseURL,
      fullURL: `${config.baseURL || API_BASE}${config.url}`
    });
    return config;
  },
  (error) => {
    console.error('❌ Axios Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor - log all responses and handle errors
axios.interceptors.response.use(
  (response) => {
    console.log('✅ Axios Response:', {
      status: response.status,
      statusText: response.statusText,
      url: response.config?.url
    });
    return response;
  },
  (error) => {
    console.error('❌ Axios Response Error:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      url: error.config?.url,
      fullURL: error.config ? `${error.config.baseURL || API_BASE}${error.config.url}` : 'unknown'
    });
    
    // Handle CORS errors
    if (!error.response && error.message.includes('Network Error')) {
      console.error('❌ Network Error - Possible CORS issue or server not running');
      console.error('   Check if server is running on:', API_BASE);
      console.error('   Check CORS configuration on server');
    }
    
    return Promise.reject(error);
  }
);

export async function getArtworks() {
  try {
    const response = await axios.get(`${API_BASE}/api/artworks`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת יצירות מהשרת:', err.message);
    return [];
  }
}

export async function createArtwork(artworkData) {
  try {
    console.log('📤 Sending POST request to:', `${API_BASE}/api/artworks`);
    console.log('📦 Artwork data:', artworkData);
    const response = await axios.post(`${API_BASE}/api/artworks`, artworkData);
    console.log('✅ Response received:', response.status, response.data);
    return response.data;
  } catch (err) {
    console.error('❌ Error creating artwork:', err);
    console.error('❌ Error response:', err.response?.data);
    console.error('❌ Error status:', err.response?.status);
    throw err;
  }
}

export async function updateArtwork(id, data) {
  try {
    await axios.put(`${API_BASE}/api/artworks/${id}`, data);
    return true;
  } catch (err) {
    console.error('שגיאה בעדכון יצירה:', err.message);
    return false;
  }
}

// עדכון מעקב פנימי בלבד - לא משפיע על וורדפרס
export async function updateArtworkInternal(id, data) {
  try {
    const response = await axios.patch(`${API_BASE}/api/artworks/${id}/internal`, data);
    return response.data;
  } catch (err) {
    console.error('שגיאה בעדכון מעקב פנימי:', err.message);
    throw err;
  }
}

// גרסאות יצירה (ניהול גרסאות)
export async function getArtworkVersions(artworkId) {
  try {
    const response = await axios.get(`${API_BASE}/api/artworks/${artworkId}/versions`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת גרסאות:', err.message);
    return [];
  }
}

export async function restoreArtworkVersion(artworkId, versionId) {
  try {
    const response = await axios.post(`${API_BASE}/api/artworks/${artworkId}/restore/${versionId}`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשחזור גרסה:', err.message);
    throw err;
  }
}

export async function deleteArtwork(id) {
  try {
    await axios.delete(`${API_BASE}/api/artworks/${id}`);
    return true;
  } catch (err) {
    console.error('שגיאה במחיקת יצירה:', err.message);
    return false;
  }
}

export async function syncFromWordPress() {
  try {
    const response = await axios.post(`${API_BASE}/api/artworks/sync-from-wp`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בסנכרון מוורדפרס:', err.message);
    throw err;
  }
}

// Tasks API
export async function getTasks() {
  try {
    const response = await axios.get(`${API_BASE}/api/tasks`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת משימות:', err.message);
    return [];
  }
}

export async function createTask(taskData) {
  try {
    const response = await axios.post(`${API_BASE}/api/tasks`, taskData);
    return response.data;
  } catch (err) {
    console.error('שגיאה ביצירת משימה:', err.message);
    throw err;
  }
}

export async function updateTask(id, taskData) {
  try {
    const response = await axios.put(`${API_BASE}/api/tasks/${id}`, taskData);
    return response.data;
  } catch (err) {
    console.error('שגיאה בעדכון משימה:', err.message);
    throw err;
  }
}

export async function moveTask(id, status, order, newOrder) {
  try {
    const response = await axios.put(`${API_BASE}/api/tasks/${id}/move`, {
      status,
      order,
      newOrder
    });
    return response.data;
  } catch (err) {
    console.error('שגיאה בהעברת משימה:', err.message);
    throw err;
  }
}

export async function deleteTask(id) {
  try {
    await axios.delete(`${API_BASE}/api/tasks/${id}`);
    return true;
  } catch (err) {
    console.error('שגיאה במחיקת משימה:', err.message);
    return false;
  }
}

export async function addCommentToTask(id, comment) {
  try {
    const response = await axios.post(`${API_BASE}/api/tasks/${id}/comments`, comment);
    return response.data;
  } catch (err) {
    console.error('שגיאה בהוספת תגובה:', err.message);
    throw err;
  }
}

// Clients API (CRM)
export async function getClients() {
  try {
    const response = await axios.get(`${API_BASE}/api/clients`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת לקוחות:', err.message);
    return [];
  }
}

export async function getClient(id) {
  try {
    const response = await axios.get(`${API_BASE}/api/clients/${id}`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת לקוח:', err.message);
    throw err;
  }
}

export async function createClient(clientData) {
  try {
    const response = await axios.post(`${API_BASE}/api/clients`, clientData);
    return response.data;
  } catch (err) {
    console.error('שגיאה ביצירת לקוח:', err.message);
    throw err;
  }
}

export async function updateClient(id, clientData) {
  try {
    const response = await axios.put(`${API_BASE}/api/clients/${id}`, clientData);
    return response.data;
  } catch (err) {
    console.error('שגיאה בעדכון לקוח:', err.message);
    throw err;
  }
}

export async function deleteClient(id) {
  try {
    await axios.delete(`${API_BASE}/api/clients/${id}`);
    return true;
  } catch (err) {
    console.error('שגיאה במחיקת לקוח:', err.message);
    throw err;
  }
}

// Events API
export async function getEvents(startDate, endDate) {
  try {
    const params = {};
    if (startDate && endDate) {
      params.start = startDate;
      params.end = endDate;
    }
    const response = await axios.get(`${API_BASE}/api/events/calendar`, { params });
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת אירועים:', err.message);
    return [];
  }
}

export async function getAllEvents(filters = {}) {
  try {
    const response = await axios.get(`${API_BASE}/api/events`, { params: filters });
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת כל האירועים:', err.message);
    return [];
  }
}

export async function getUpcomingEvents(limit = 10) {
  try {
    const response = await axios.get(`${API_BASE}/api/events/upcoming`, { params: { limit } });
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת אירועים קרובים:', err.message);
    return [];
  }
}

export async function createEvent(eventData) {
  try {
    console.log('📤 Sending POST request to:', `${API_BASE}/api/events`);
    console.log('📦 Event data:', eventData);
    const response = await axios.post(`${API_BASE}/api/events`, eventData);
    console.log('✅ Response received:', response.status, response.data);
    return response.data;
  } catch (err) {
    console.error('❌ Error creating event:', err);
    console.error('❌ Error response:', err.response?.data);
    console.error('❌ Error status:', err.response?.status);
    console.error('❌ Error URL:', err.config?.url);
    throw err;
  }
}

export async function updateEvent(id, eventData) {
  try {
    console.log('📤 Sending PUT request to:', `${API_BASE}/api/events/${id}`);
    console.log('📦 Event data:', eventData);
    const response = await axios.put(`${API_BASE}/api/events/${id}`, eventData);
    console.log('✅ Response received:', response.status, response.data);
    return response.data;
  } catch (err) {
    console.error('❌ Error updating event:', err);
    console.error('❌ Error response:', err.response?.data);
    console.error('❌ Error status:', err.response?.status);
    throw err;
  }
}

export async function deleteEvent(id) {
  try {
    await axios.delete(`${API_BASE}/api/events/${id}`);
    return true;
  } catch (err) {
    console.error('שגיאה במחיקת אירוע:', err.message);
    return false;
  }
}

export async function getEventById(id) {
  try {
    const response = await axios.get(`${API_BASE}/api/events/${id}`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת אירוע:', err.message);
    throw err;
  }
}

export async function getHolidays(year) {
  try {
    const params = year ? { year } : {};
    const response = await axios.get(`${API_BASE}/api/events/holidays/list`, { params });
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת חגים:', err.message);
    return [];
  }
}

// 🔐 Password Management API
// GET all passwords (metadata only, no decrypted passwords)
export async function getPasswords(filters = {}) {
  try {
    const params = new URLSearchParams();
    if (filters.category) params.append('category', filters.category);
    if (filters.search) params.append('search', filters.search);
    if (filters.favorite) params.append('favorite', filters.favorite);
    
    const response = await axios.get(`${API_BASE}/api/passwords?${params.toString()}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken') || 'default-token'}`
      }
    });
    return response.data;
  } catch (err) {
    console.error('❌ Error fetching passwords:', err.message);
    return [];
  }
}

// GET password by ID with decrypted password
export async function getPassword(id, decrypt = false) {
  try {
    const response = await axios.get(`${API_BASE}/api/passwords/${id}?decrypt=${decrypt}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken') || 'default-token'}`
      }
    });
    return response.data;
  } catch (err) {
    console.error('❌ Error fetching password:', err.message);
    throw err;
  }
}

// CREATE new password
export async function createPassword(passwordData) {
  try {
    console.log('📤 Sending POST request to create password:', {
      url: `${API_BASE}/api/passwords`,
      hasPassword: !!passwordData.password,
      title: passwordData.title
    });
    
    const response = await axios.post(`${API_BASE}/api/passwords`, passwordData, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken') || 'default-token'}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Password created successfully:', response.status);
    return response.data;
  } catch (err) {
    console.error('❌ Error creating password:', err);
    console.error('❌ Error details:', {
      message: err.message,
      status: err.response?.status,
      statusText: err.response?.statusText,
      data: err.response?.data,
      config: err.config ? {
        url: err.config.url,
        method: err.config.method,
        headers: err.config.headers
      } : null
    });
    
    // Improve error message for user
    if (err.response) {
      // Server responded with error status
      const errorMessage = err.response.data?.error || err.response.statusText || 'שגיאה בשרת';
      throw new Error(errorMessage);
    } else if (err.request) {
      // Request was made but no response received
      throw new Error('לא התקבלה תגובה מהשרת. בדוק שהשרת פועל.');
    } else {
      // Something else happened
      throw new Error(err.message || 'שגיאה לא ידועה');
    }
  }
}

// UPDATE password
export async function updatePassword(id, passwordData) {
  try {
    const response = await axios.put(`${API_BASE}/api/passwords/${id}`, passwordData, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken') || 'default-token'}`,
        'Content-Type': 'application/json'
      }
    });
    return response.data;
  } catch (err) {
    console.error('❌ Error updating password:', err.message);
    throw err;
  }
}

// DELETE password
export async function deletePassword(id) {
  try {
    const response = await axios.delete(`${API_BASE}/api/passwords/${id}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken') || 'default-token'}`
      }
    });
    return response.data;
  } catch (err) {
    console.error('❌ Error deleting password:', err.message);
    throw err;
  }
}

// GET categories
export async function getPasswordCategories() {
  try {
    const response = await axios.get(`${API_BASE}/api/passwords/categories/list`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken') || 'default-token'}`
      }
    });
    return response.data;
  } catch (err) {
    console.error('❌ Error fetching password categories:', err.message);
    return [];
  }
}

// CHECK password strength
export async function checkPasswordStrength(password) {
  try {
    const response = await axios.post(`${API_BASE}/api/passwords/check-strength`, { password }, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken') || 'default-token'}`,
        'Content-Type': 'application/json'
      }
    });
    return response.data;
  } catch (err) {
    console.error('❌ Error checking password strength:', err.message);
    return { strength: 0, strengthLevel: 'חלש', feedback: [] };
  }
}

// Backup API - גיבוי יצירות ל-GCS (timeout ארוך - העלאת תמונות יכולה לקחת זמן)
export async function backupArtworks() {
  try {
    const response = await axios.post(`${API_BASE}/api/backup/artworks`, {}, {
      timeout: 300000 // 5 דקות
    });
    return response.data;
  } catch (err) {
    console.error('שגיאה בגיבוי:', err.message);
    throw err;
  }
}

export async function getBackups(limit = 20) {
  try {
    const response = await axios.get(`${API_BASE}/api/backup/artworks`, { params: { limit } });
    return response.data;
  } catch (err) {
    console.error('שגיאה ברשימת גיבויים:', err.message);
    return { backups: [] };
  }
}

// תוכן דף באתר – כותרת, טקסט, תמונה, כפתור
export async function getPageContents() {
  try {
    const response = await axios.get(`${API_BASE}/api/page-content`);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשליפת תוכן דפים:', err.message);
    return [];
  }
}

export async function getPageContent(pageId) {
  try {
    const response = await axios.get(`${API_BASE}/api/page-content/${encodeURIComponent(pageId)}`);
    return response.data;
  } catch (err) {
    if (err.response?.status === 404) return null;
    console.error('שגיאה בשליפת תוכן דף:', err.message);
    return null;
  }
}

export async function updatePageContent(pageId, data) {
  try {
    const response = await axios.put(`${API_BASE}/api/page-content/${encodeURIComponent(pageId)}`, data);
    return response.data;
  } catch (err) {
    console.error('שגיאה בשמירת תוכן דף:', err.message);
    throw err;
  }
}
