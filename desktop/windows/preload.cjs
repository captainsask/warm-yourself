const { ipcRenderer } = require("electron");

window.addEventListener("DOMContentLoaded", () => {
  const fire = document.querySelector("[data-campfire]");
  if (!fire) throw new Error("The campfire artwork is not ready.");
  fire.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    fire.setPointerCapture(event.pointerId);
    ipcRenderer.send("desktop-pointer", "down");
  });
  fire.addEventListener("pointermove", (event) => {
    if (fire.hasPointerCapture(event.pointerId)) ipcRenderer.send("desktop-pointer", "move");
  });
  fire.addEventListener("pointerup", (event) => {
    if (event.button === 0) ipcRenderer.send("desktop-pointer", "up");
  });
  fire.addEventListener("pointercancel", () => ipcRenderer.send("desktop-pointer", "cancel"));
  fire.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
});
