import { app, BrowserWindow } from 'electron';
import path from 'path';

import { registerIpcHandlers } from './ipc.js';
import { initDb } from './db/index.js';

let mainWindow: BrowserWindow | null = null;

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    const rendererPath = path.join(__dirname, '..', 'dist-renderer', 'index.html');
    mainWindow.loadFile(rendererPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await initDb();
  registerIpcHandlers();
  const { initReadyState } = await import('./ollama/ready.js');
  initReadyState();
  createWindow();

  const { setDomainApprovalGetWebContents } = await import('./domainApproval.js');
  setDomainApprovalGetWebContents(() => mainWindow?.webContents ?? null);

  const { startTelegramPoll } = await import('./telegramPoll.js');
  void startTelegramPoll(() => mainWindow?.webContents ?? null);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
