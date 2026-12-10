const { app, BrowserWindow, Menu, dialog, ipcMain, powerMonitor, screen } = require("electron");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { VISITORS, parseVisitorSettings, VisitorScheduler } = require("./visitors.cjs");

let window;
let scheduler;
let dragging;
let audioEnabled = false;
let audioChanging = false;
let volume = 50;

function reportError(error) {
  console.error(error);
  dialog.showErrorBox("Warm Yourself", error instanceof Error ? error.message : String(error));
}

function sendEvent(name) {
  if (!window || window.isDestroyed()) throw new Error("The desktop fire is not ready.");
  return window.webContents.executeJavaScript(`
    (() => {
      const fire = document.querySelector("[data-campfire]");
      if (!fire) throw new Error("The campfire artwork is not ready.");
      fire.dispatchEvent(new Event(${JSON.stringify(name)}, { bubbles: true }));
    })();
  `);
}

async function setAudioEnabled(enabled) {
  audioChanging = true;
  try {
    await window.webContents.executeJavaScript(`window.campfireAudio.setEnabled(${enabled})`);
    audioEnabled = enabled;
  } finally {
    audioChanging = false;
  }
}

function showMenu() {
  Menu.buildFromTemplate([
    {
      label: audioEnabled ? "Mute Fire Sounds" : "Enable Fire Sounds",
      type: "checkbox", checked: audioEnabled, enabled: !audioChanging,
      click: () => setAudioEnabled(!audioEnabled).catch(reportError),
    },
    {
      label: "Fire Volume",
      submenu: [0, 25, 50, 75, 100].map(level => ({
        label: `${level}%`, type: "radio", checked: volume === level,
        click: () => window.webContents.executeJavaScript(`window.campfireAudio.setVolume(${level / 100})`)
          .then(() => { volume = level; }).catch(reportError),
      })),
    },
    { type: "separator" },
    ...VISITORS.map(([name, label]) => ({
      label: `Invite ${label}`, click: () => sendEvent(`visit-${name}`).catch(reportError),
    })),
    { type: "separator" },
    { label: "Quit Warm Yourself", click: () => app.quit() },
  ]).popup({ window });
}

async function createWindow() {
  const settings = parseVisitorSettings(readFileSync(path.join(__dirname, "../visitor-settings.json"), "utf8"));
  const area = screen.getPrimaryDisplay().workArea;
  window = new BrowserWindow({
    title: "Warm Yourself",
    width: 303, height: 277, x: area.x + area.width - 333, y: area.y + area.height - 307,
    transparent: true, backgroundColor: "#00000000", frame: false, hasShadow: false,
    alwaysOnTop: true, resizable: false, maximizable: false, fullscreenable: false, show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false, contextIsolation: true, sandbox: true,
      autoplayPolicy: "no-user-gesture-required", backgroundThrottling: false,
    },
  });
  Menu.setApplicationMenu(null);
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", event => event.preventDefault());
  window.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  window.webContents.session.setPermissionCheckHandler(() => false);
  window.webContents.on("context-menu", showMenu);
  window.webContents.on("console-message", details => {
    if (details.level === "error") console.error(details.message);
  });
  window.webContents.on("render-process-gone", (_event, details) => {
    reportError(new Error(`The desktop fire stopped: ${details.reason}`));
    app.quit();
  });
  window.once("ready-to-show", () => window.show());
  window.on("closed", () => app.quit());
  scheduler = new VisitorScheduler(settings, visitor => sendEvent(`visit-${visitor}`).catch(reportError));
  await window.loadFile(path.join(__dirname, "../fire.html"));
  await setAudioEnabled(true).catch(reportError);
  scheduler.start();
}

ipcMain.on("desktop-pointer", (event, phase) => {
  if (!window || window.isDestroyed() || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) {
    console.error("Rejected a desktop pointer message from an unknown frame.");
    return;
  }
  const cursor = screen.getCursorScreenPoint();
  if (phase === "down") {
    dragging = { cursor, origin: window.getPosition(), moved: false };
  } else if (phase === "move" && dragging) {
    const dx = cursor.x - dragging.cursor.x;
    const dy = cursor.y - dragging.cursor.y;
    if (dragging.moved || Math.hypot(dx, dy) >= 3) {
      dragging.moved = true;
      window.setPosition(dragging.origin[0] + dx, dragging.origin[1] + dy);
    }
  } else if (phase === "up") {
    const click = dragging && !dragging.moved;
    dragging = undefined;
    if (click) sendEvent("add-log").catch(reportError);
  } else if (phase === "cancel") {
    dragging = undefined;
  } else if (phase !== "move") {
    console.error("Rejected an unknown desktop pointer phase:", phase);
  }
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { window?.show(); window?.focus(); });
  app.on("before-quit", () => scheduler?.stop());
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(async () => {
    powerMonitor.on("suspend", () => scheduler?.stop());
    powerMonitor.on("resume", () => scheduler?.start());
    await createWindow();
  }).catch(error => {
    reportError(error);
    app.quit();
  });
}
