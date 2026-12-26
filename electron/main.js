const { app, BrowserWindow, Menu } = require("electron");
const path = require("path");

// Keep only one clean app instance open
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let mainWindow = null;

  function createWindow() {
    Menu.setApplicationMenu(null);

    mainWindow = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 420,
      minHeight: 620,
      show: false,
      backgroundColor: "#eaf1f8",
      title: "KhataPro Offline",
      icon: path.join(__dirname, "..", "icon.png"),
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true
      }
    });

    mainWindow.loadFile(path.join(__dirname, "..", "www", "index.html"));

    mainWindow.once("ready-to-show", () => {
      mainWindow.show();
    });

    mainWindow.on("closed", () => {
      mainWindow = null;
    });
  }

  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
