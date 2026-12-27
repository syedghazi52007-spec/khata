const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("khataDesktop", {
  isDesktop: true,
  platform: process.platform,
  getDeviceId: () => ipcRenderer.invoke("license:get-device-id"),
  getLicenseStatus: () => ipcRenderer.invoke("license:get-status"),
  saveLicenseToken: (token) => ipcRenderer.invoke("license:save-token", token)
});
