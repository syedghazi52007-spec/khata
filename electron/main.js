const { app, BrowserWindow, Menu, shell, ipcMain } = require("electron");
const path = require("path");
const { getDeviceId, getLicenseStatus, saveLicenseToken } = require("./license");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let mainWindow = null;

  function registerLicenseIpc() {
    ipcMain.handle("license:get-device-id", () => getDeviceId());
    ipcMain.handle("license:get-status", () => getLicenseStatus(app));
    ipcMain.handle("license:save-token", (_event, token) => saveLicenseToken(app, token));
  }

  function createWindow() {
    Menu.setApplicationMenu(null);

    const isProd = app.isPackaged;

    mainWindow = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 420,
      minHeight: 620,
      show: false,
      backgroundColor: "#dce8f6",
      title: "KhataPro Offline",
      icon: path.join(__dirname, "..", "icon.png"),
      autoHideMenuBar: true,
      webPreferences: {
        preload: path.join(__dirname, "preload.js"),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        devTools: !isProd
      }
    });

    // Block F12 and DevTools shortcuts in packaged production builds
    if (isProd) {
      mainWindow.webContents.on("before-input-event", (event, input) => {
        const key = (input.key || "").toUpperCase();
        const isDevShortcut =
          key === "F12" ||
          (input.control && input.shift && (key === "I" || key === "J" || key === "C")) ||
          (input.meta && input.alt && (key === "I" || key === "J" || key === "C"));
        if (isDevShortcut) {
          event.preventDefault();
        }
      });
    }

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith("https://wa.me/") || url.startsWith("https://")) {
        shell.openExternal(url);
      }
      return { action: "deny" };
    });

    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
    mainWindow.once("ready-to-show", () => mainWindow.show());
    mainWindow.on("closed", () => { mainWindow = null; });
  }

  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    registerLicenseIpc();
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
