const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require("electron");
const fs = require("fs");
const path = require("path");
const { startResumeServer } = require("../ui/server");

let server = null;
let mainWindow = null;
let ipcHandlersRegistered = false;

const seedEntries = [
  "assets",
  "content",
  "examples",
  "resumes",
  "scripts",
  "templates",
  "tex",
  "versions",
  ".gitignore",
  "README.md",
];

function copyRecursive(source, target) {
  if (!fs.existsSync(source)) return;
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(target, { recursive: true });
    for (const entry of fs.readdirSync(source)) {
      copyRecursive(path.join(source, entry), path.join(target, entry));
    }
    return;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (!fs.existsSync(target)) {
    fs.copyFileSync(source, target);
  }
}

function ensureWorkspace(appRoot) {
  const explicitWorkspace = process.env.RESUME_APP_WORKSPACE;
  const workspace = explicitWorkspace || path.join(app.getPath("userData"), "workspace");
  fs.mkdirSync(workspace, { recursive: true });

  const marker = path.join(workspace, ".resume-studio-workspace.json");
  for (const entry of seedEntries) {
    copyRecursive(path.join(appRoot, entry), path.join(workspace, entry));
  }

  if (!fs.existsSync(marker)) {
    fs.writeFileSync(marker, JSON.stringify({
      createdAt: new Date().toISOString(),
      appVersion: app.getVersion(),
      workspace,
    }, null, 2), "utf8");
  }

  return workspace;
}

function createMenu(workspace) {
  return Menu.buildFromTemplate([
    {
      label: "File",
      submenu: [
        {
          label: "Open Workspace",
          click: () => shell.openPath(workspace),
        },
        {
          label: "Reload",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow && mainWindow.reload(),
        },
        { type: "separator" },
        { role: "quit" },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "toggleDevTools" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "About LaTeX Resume Studio",
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: "info",
              title: "About LaTeX Resume Studio",
              message: "LaTeX Resume Studio",
              detail: `Workspace:\n${workspace}\n\nUse templates, resumes, and scripts from this local workspace.`,
            });
          },
        },
      ],
    },
  ]);
}

function registerIpcHandlers(workspace) {
  if (ipcHandlersRegistered) return;
  ipcHandlersRegistered = true;

  ipcMain.handle("dialog:open-file", async (_event, options = {}) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: options.title || "Choose file",
      properties: ["openFile"],
      filters: options.filters || [
        { name: "LaTeX templates and images", extensions: ["tex", "png", "jpg", "jpeg", "pdf"] },
        { name: "All files", extensions: ["*"] },
      ],
    });
    return result.canceled ? "" : result.filePaths[0];
  });

  ipcMain.handle("dialog:open-directory", async (_event, options = {}) => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: options.title || "Choose folder",
      properties: ["openDirectory"],
    });
    return result.canceled ? "" : result.filePaths[0];
  });

  ipcMain.handle("shell:open-path", async (_event, relativeOrAbsolutePath = "") => {
    const target = path.isAbsolute(relativeOrAbsolutePath)
      ? relativeOrAbsolutePath
      : path.join(workspace, relativeOrAbsolutePath);
    return shell.openPath(target);
  });
}

function createWindow(url, workspace) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 980,
    minHeight: 720,
    title: "LaTeX Resume Studio",
    show: false,
    icon: path.join(__dirname, "assets", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    shell.openExternal(targetUrl);
    return { action: "deny" };
  });
  mainWindow.loadURL(url);
  Menu.setApplicationMenu(createMenu(workspace));
  registerIpcHandlers(workspace);
}

app.whenReady().then(async () => {
  const appRoot = app.getAppPath();
  const workspace = ensureWorkspace(appRoot);
  const uiDir = path.join(appRoot, "ui");
  server = await startResumeServer({
    root: workspace,
    uiDir,
    host: "127.0.0.1",
    port: 0,
  });
  const address = server.address();
  createWindow(`http://127.0.0.1:${address.port}/`, workspace);
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0 && server) {
    const workspace = process.env.RESUME_APP_WORKSPACE || path.join(app.getPath("userData"), "workspace");
    createWindow(`http://127.0.0.1:${server.address().port}/`, workspace);
  }
});

app.on("before-quit", () => {
  if (server) {
    server.close();
    server = null;
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
