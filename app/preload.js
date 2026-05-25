const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ResumeStudio", {
  platform: process.platform,
  desktop: true,
  chooseFile: (options) => ipcRenderer.invoke("dialog:open-file", options),
  chooseDirectory: (options) => ipcRenderer.invoke("dialog:open-directory", options),
  openPath: (targetPath) => ipcRenderer.invoke("shell:open-path", targetPath),
});
