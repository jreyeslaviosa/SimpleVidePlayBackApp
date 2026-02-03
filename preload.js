const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Control window API
  openFileDialog: () => ipcRenderer.invoke('open-file-dialog'),
  getDisplays: () => ipcRenderer.invoke('get-displays'),
  getRecentFiles: () => ipcRenderer.invoke('get-recent-files'),
  addRecentFile: (filePath) => ipcRenderer.invoke('add-recent-file', filePath),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  sendCommand: (command) => ipcRenderer.send('player-command', command),
  onDisplayList: (callback) => ipcRenderer.on('display-list', (_, data) => callback(data)),
  onPlayerStatus: (callback) => ipcRenderer.on('player-status', (_, data) => callback(data)),

  // Player window API
  onCommand: (callback) => ipcRenderer.on('command', (_, data) => callback(data)),
  sendStatus: (status) => ipcRenderer.send('player-status', status),
});
