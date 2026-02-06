const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');

const isDev = process.env.ELECTRON_DEV === '1';
const PORT = process.env.PORT || 5000;

let mainWindow = null;
let server = null;

function getServerPath() {
  if (isDev) {
    return path.join(__dirname, '..', 'server', 'server.js');
  }
  return path.join(process.resourcesPath, 'server', 'server.js');
}

function getBuildPath() {
  if (isDev) {
    return path.join(__dirname, '..', 'ebart-dashboard', 'ebart-dashboard', 'build');
  }
  return path.join(process.resourcesPath, 'app-build');
}

function startExpressServer() {
  return new Promise((resolve, reject) => {
    process.env.SERVE_APP = '1';
    process.env.ELECTRON_APP_BUILD = getBuildPath();
    process.env.PORT = String(PORT);
    // תיקיית uploads בתיקיית המשתמש (לא ב-Program Files)
    process.env.UPLOAD_DIR = path.join(app.getPath('userData'), 'uploads');

    const serverPath = getServerPath();
    try {
      const serverModule = require(serverPath);
      if (serverModule.startServer) {
        server = serverModule.startServer();
        server.on('listening', () => resolve());
        server.on('error', (err) => reject(err));
      } else {
        reject(new Error('Server module does not export startServer'));
      }
    } catch (err) {
      reject(err);
    }
  });
}

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'ebart-dashboard', 'ebart-dashboard', 'public', 'logo192.png');
  
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'eBart Art Management',
    icon: iconPath,
    show: false,
    frame: true,
    autoHideMenuBar: true,
    backgroundColor: '#1a1a2e',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      devTools: isDev,
    },
  });

  const url = `http://localhost:${PORT}`;
  mainWindow.loadURL(url);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    await startExpressServer();
    createWindow();
  } catch (err) {
    console.error('Failed to start server:', err);
    const errMsg = err && err.message ? err.message : String(err);
    let detail = `שגיאה: ${errMsg}`;
    if (errMsg.includes('EADDRINUSE') || errMsg.includes('address already in use')) {
      detail += `\n\nפורט ${PORT} תפוס. נסה:\n• לסגור עותקים אחרים של האפליקציה\n• לסגור טרמינל/שרת שרץ עם node או npm על פורט ${PORT}\n• להפעיל מחדש את המחשב`;
    } else {
      detail += '\n\nאפשרויות:\n• וודא ש-MongoDB רץ על המחשב\n• צור קובץ .env בתיקיית השרת עם MONGO_URI';
    }
    await dialog.showMessageBox({
      type: 'error',
      title: 'eBart Art Management - שגיאה',
      message: 'האפליקציה לא הצליחה להיטען',
      detail,
      buttons: ['סגור']
    });
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (server && server.close) {
    server.close();
    server = null;
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    startExpressServer()
      .then(createWindow)
      .catch((err) => console.error('Failed to start server:', err));
  }
});

app.on('before-quit', () => {
  if (server && server.close) {
    server.close();
  }
});
