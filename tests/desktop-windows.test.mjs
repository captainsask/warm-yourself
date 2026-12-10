import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import test from "node:test";
import { VISITORS, parseVisitorSettings } from "../desktop/windows/visitors.cjs";

test("Windows shell bridges invitations, click/drag, audio controls and sleep scheduling", async () => {
  const app = new EventEmitter();
  const ipcMain = new EventEmitter();
  const powerMonitor = new EventEmitter();
  const events = [];
  const errors = [];
  const audio = { enabled: false, volume: 0.5 };
  const instances = { windows: [], schedulers: [] };
  let menu;
  let cursor = { x: 100, y: 100 };
  const fire = { dispatchEvent(event) { events.push(event.type); } };
  const renderer = vm.createContext({
    Event, document: { querySelector() { return fire; } },
    window: { campfireAudio: {
      async setEnabled(value) { audio.enabled = value; },
      setVolume(value) { audio.volume = value; },
    } },
  });
  class BrowserWindow extends EventEmitter {
    constructor() {
      super();
      instances.windows.push(this);
      this.position = [10, 20];
      this.webContents = new EventEmitter();
      Object.assign(this.webContents, {
        mainFrame: {},
        session: { setPermissionRequestHandler() {}, setPermissionCheckHandler() {} },
        setWindowOpenHandler() {},
        async executeJavaScript(script) { return vm.runInContext(script, renderer); },
      });
    }
    isDestroyed() { return false; }
    getPosition() { return this.position; }
    setPosition(x, y) { this.position = [x, y]; }
    async loadFile(filename) { this.page = filename; }
    show() {}
  }
  class VisitorScheduler {
    constructor(_settings, onVisit) { instances.schedulers.push(this); this.onVisit = onVisit; }
    start() { this.running = true; }
    stop() { this.running = false; }
  }
  Object.assign(app, {
    requestSingleInstanceLock: () => true,
    whenReady: () => Promise.resolve(),
    quit() { app.emit("before-quit"); },
  });
  const electron = {
    app, BrowserWindow, ipcMain, powerMonitor,
    screen: { getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1000, height: 800 } }),
      getCursorScreenPoint: () => cursor },
    dialog: { showErrorBox(_title, message) { errors.push(message); } },
    Menu: { setApplicationMenu() {}, buildFromTemplate(items) {
      menu = items;
      return { popup() {} };
    } },
  };
  vm.runInNewContext(readFileSync(new URL("../desktop/windows/main.cjs", import.meta.url), "utf8"), {
    __dirname: fileURLToPath(new URL("../desktop/windows/", import.meta.url)),
    console: { error(error) { errors.push(String(error)); } },
    require(name) {
      if (name === "electron") return electron;
      if (name === "node:fs") return { readFileSync };
      if (name === "node:path") return path;
      if (name === "./visitors.cjs") return { VISITORS, parseVisitorSettings, VisitorScheduler };
      throw new Error(`Unexpected dependency: ${name}`);
    },
  });
  await new Promise(resolve => setImmediate(resolve));
  const window = instances.windows[0];
  const scheduler = instances.schedulers[0];
  assert.equal(audio.enabled, true);
  assert.equal(scheduler.running, true);
  assert.equal(path.basename(window.page), "fire.html");
  window.webContents.emit("context-menu");
  assert.equal(menu.filter(item => item.label?.startsWith("Invite ")).length, VISITORS.length);
  await menu.find(item => item.label === "Invite Abominable Snowman").click();
  assert.deepEqual(events, ["visit-yeti"]);
  await menu.find(item => item.label === "Fire Volume").submenu[1].click();
  assert.equal(audio.volume, 0.25);
  await menu[0].click();
  assert.equal(audio.enabled, false);

  const sender = { sender: window.webContents, senderFrame: window.webContents.mainFrame };
  ipcMain.emit("desktop-pointer", sender, "down");
  cursor = { x: 120, y: 110 };
  ipcMain.emit("desktop-pointer", sender, "move");
  ipcMain.emit("desktop-pointer", sender, "up");
  assert.deepEqual(window.position, [30, 30]);
  assert.deepEqual(events, ["visit-yeti"], "Dragging must not add a log");
  ipcMain.emit("desktop-pointer", sender, "down");
  ipcMain.emit("desktop-pointer", sender, "up");
  assert.deepEqual(events, ["visit-yeti", "add-log"]);
  powerMonitor.emit("suspend");
  assert.equal(scheduler.running, false);
  powerMonitor.emit("resume");
  assert.equal(scheduler.running, true);
  app.quit();
  assert.equal(scheduler.running, false);
  assert.deepEqual(errors, []);
});
