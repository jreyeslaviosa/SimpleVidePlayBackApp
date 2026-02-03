const { app, BrowserWindow, ipcMain, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs');

let controlWindow = null;
let playerWindow = null;

const RECENT_FILES_PATH = path.join(app.getPath('userData'), 'recent-files.json');
const SETTINGS_PATH = path.join(app.getPath('userData'), 'settings.json');
const MAX_RECENT = 10;

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    }
  } catch {}
  return {};
}

function saveSettings(settings) {
  try {
    const current = loadSettings();
    const merged = { ...current, ...settings };
    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(merged));
  } catch {}
}

function loadRecentFiles() {
  try {
    if (fs.existsSync(RECENT_FILES_PATH)) {
      return JSON.parse(fs.readFileSync(RECENT_FILES_PATH, 'utf8'));
    }
  } catch {}
  return [];
}

function saveRecentFile(filePath) {
  let recent = loadRecentFiles();
  recent = recent.filter((f) => f !== filePath);
  recent.unshift(filePath);
  if (recent.length > MAX_RECENT) recent = recent.slice(0, MAX_RECENT);
  try {
    fs.writeFileSync(RECENT_FILES_PATH, JSON.stringify(recent));
  } catch {}
  return recent;
}

function createControlWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { x, y } = primaryDisplay.workArea;

  controlWindow = new BrowserWindow({
    width: 520,
    height: 520,
    x: x + 50,
    y: y + 50,
    resizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  controlWindow.loadFile('index.html');

  controlWindow.on('closed', () => {
    controlWindow = null;
    if (playerWindow) {
      playerWindow.close();
    }
    app.quit();
  });

  controlWindow.webContents.on('did-finish-load', () => {
    sendDisplayList();
  });
}

function createPlayerWindow(display) {
  if (playerWindow && !playerWindow.isDestroyed()) {
    playerWindow.close();
  }

  const { x, y, width, height } = display.bounds;

  playerWindow = new BrowserWindow({
    x,
    y,
    width,
    height,
    frame: false,
    fullscreen: true,
    backgroundColor: '#000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  playerWindow.loadFile('player.html');

  playerWindow.on('closed', () => {
    playerWindow = null;
  });

  return playerWindow;
}

function sendDisplayList() {
  if (!controlWindow || controlWindow.isDestroyed()) return;
  const displays = screen.getAllDisplays();
  const list = displays.map((d, i) => ({
    id: d.id,
    label: `Display ${i + 1} (${d.size.width}x${d.size.height})`,
    bounds: d.bounds,
    primary: d.id === screen.getPrimaryDisplay().id,
  }));
  controlWindow.webContents.send('display-list', list);
}

function ensurePlayerWindow(displayId) {
  const displays = screen.getAllDisplays();
  const target = displays.find((d) => d.id === displayId) || displays[displays.length - 1];

  if (!playerWindow || playerWindow.isDestroyed()) {
    createPlayerWindow(target);
  } else {
    const { x, y, width, height } = target.bounds;
    playerWindow.setBounds({ x, y, width, height });
    playerWindow.setFullScreen(true);
  }

  return new Promise((resolve) => {
    if (playerWindow.webContents.isLoading()) {
      playerWindow.webContents.on('did-finish-load', () => resolve());
    } else {
      resolve();
    }
  });
}

function sendToPlayer(command) {
  if (playerWindow && !playerWindow.isDestroyed()) {
    playerWindow.webContents.send('command', command);
  }
}

// IPC Handlers

ipcMain.handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog(controlWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Video Files', extensions: ['mp4', 'mov', 'webm', 'ogv', 'ogg', 'mp3', 'wav'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('get-displays', () => {
  const displays = screen.getAllDisplays();
  return displays.map((d, i) => ({
    id: d.id,
    label: `Display ${i + 1} (${d.size.width}x${d.size.height})`,
    bounds: d.bounds,
    primary: d.id === screen.getPrimaryDisplay().id,
  }));
});

ipcMain.handle('get-recent-files', () => {
  return loadRecentFiles();
});

ipcMain.handle('add-recent-file', (event, filePath) => {
  return saveRecentFile(filePath);
});

ipcMain.handle('get-settings', () => {
  return loadSettings();
});

ipcMain.handle('save-settings', (event, settings) => {
  saveSettings(settings);
});

ipcMain.on('player-command', async (event, command) => {
  const { action, displayId, filePath, volume, time, rate, loop } = command;

  if (action === 'load') {
    await ensurePlayerWindow(displayId);
    playerWindow.webContents.send('command', { action: 'load', filePath });
  } else if (action === 'play') {
    sendToPlayer({ action: 'play' });
  } else if (action === 'pause') {
    sendToPlayer({ action: 'pause' });
  } else if (action === 'stop') {
    sendToPlayer({ action: 'stop' });
  } else if (action === 'volume') {
    sendToPlayer({ action: 'volume', volume });
  } else if (action === 'seek') {
    sendToPlayer({ action: 'seek', time });
  } else if (action === 'skip') {
    sendToPlayer({ action: 'skip', time });
  } else if (action === 'rate') {
    sendToPlayer({ action: 'rate', rate });
  } else if (action === 'loop') {
    sendToPlayer({ action: 'loop', loop });
  } else if (action === 'toggle-fullscreen') {
    if (playerWindow && !playerWindow.isDestroyed()) {
      playerWindow.setFullScreen(!playerWindow.isFullScreen());
    }
  }
});

ipcMain.on('player-status', (event, status) => {
  if (controlWindow && !controlWindow.isDestroyed()) {
    controlWindow.webContents.send('player-status', status);
  }
});

// Display change detection
app.whenReady().then(() => {
  createControlWindow();

  screen.on('display-added', () => sendDisplayList());
  screen.on('display-removed', () => sendDisplayList());
});

app.on('window-all-closed', () => {
  app.quit();
});
