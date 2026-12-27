const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("khataDesktop", {
  isDesktop: true,
  platform: process.platform
});
