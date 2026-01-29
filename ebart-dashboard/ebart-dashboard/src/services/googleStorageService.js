const API_URL = 'http://localhost:5000/api/google-storage';

/**
 * בדיקת חיבור ל-Google Cloud Storage
 */
export const testConnection = async () => {
  try {
    const response = await fetch(`${API_URL}/test`);
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('❌ שגיאה בבדיקת חיבור:', error);
    throw error;
  }
};

/**
 * קבלת רשימת כל הקבצים והתיקיות
 */
export const getFiles = async (prefix = '') => {
  try {
    const url = prefix ? `${API_URL}/files?prefix=${encodeURIComponent(prefix)}` : `${API_URL}/files`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('שגיאה בטעינת הקבצים');
    }
    const data = await response.json();
    return {
      folders: data.folders || [],
      files: data.files || [],
      currentPrefix: data.currentPrefix || ''
    };
  } catch (error) {
    console.error('❌ שגיאה בטעינת קבצים:', error);
    throw error;
  }
};

/**
 * יצירת תיקייה חדשה
 */
export const createFolder = async (folderName, parentPrefix = '') => {
  try {
    const response = await fetch(`${API_URL}/folders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ folderName, parentPrefix }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'שגיאה ביצירת התיקייה');
    }

    const data = await response.json();
    return data.folder;
  } catch (error) {
    console.error('❌ שגיאה ביצירת תיקייה:', error);
    throw error;
  }
};

/**
 * העלאת קובץ חדש (עם תמיכה בתיקיות)
 */
export const uploadFile = async (file, description = '', category = '', folder = '') => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('description', description);
    formData.append('category', category);
    formData.append('folder', folder);

    const response = await fetch(`${API_URL}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'שגיאה בהעלאת הקובץ');
    }

    const data = await response.json();
    return data.file;
  } catch (error) {
    console.error('❌ שגיאה בהעלאת קובץ:', error);
    throw error;
  }
};

/**
 * מחיקת קובץ
 */
export const deleteFile = async (filename) => {
  try {
    const response = await fetch(`${API_URL}/files/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'שגיאה במחיקת הקובץ');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('❌ שגיאה במחיקת קובץ:', error);
    throw error;
  }
};

/**
 * מחיקת תיקייה (עם כל התוכן)
 */
export const deleteFolder = async (folderPath) => {
  try {
    const response = await fetch(`${API_URL}/folders/${encodeURIComponent(folderPath)}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'שגיאה במחיקת התיקייה');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('❌ שגיאה במחיקת תיקייה:', error);
    throw error;
  }
};

/**
 * קבלת קישור זמני לקובץ
 */
export const getFileUrl = async (filename, expiresIn = 7) => {
  try {
    const response = await fetch(`${API_URL}/files/${encodeURIComponent(filename)}/url?expiresIn=${expiresIn}`);
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'שגיאה ביצירת קישור');
    }

    const data = await response.json();
    return data.url;
  } catch (error) {
    console.error('❌ שגיאה ביצירת קישור:', error);
    throw error;
  }
};

/**
 * העתקת קישור ללוח
 */
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('❌ שגיאה בהעתקה ללוח:', error);
    return false;
  }
};
