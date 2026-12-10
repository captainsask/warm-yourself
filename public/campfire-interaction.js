function addLog(fire) {
  if (fire.classList.contains("adding-log")) return;

  fire.classList.add("adding-log");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = reducedMotion ? 1000 : 3600;
  // Match the log release at 45% of its 3.6-second animation.
  setTimeout(() => fire.dispatchEvent(new Event("fire-flare", { bubbles: true })), reducedMotion ? 0 : 1620);
  setTimeout(() => fire.classList.remove("adding-log"), duration);
}

let visitTimeout;
let visitTimers = [];
const visitOptions = ["santa", "elf", "together", "reindeer", "snowman", "traveler", "krampus", "carolers", "santa-krampus", "yeti", "mrs-claus", "santa-mrs-claus", "snowman-yeti", "krampus-yeti", "scrooge", "handyman", "child", "nutcracker"];

function setFireExtinguished(fire, extinguished) {
  if (fire.classList.contains("fire-extinguished") === extinguished) return;
  if (extinguished) fire.classList.add("fire-extinguished");
  else fire.classList.remove("fire-extinguished");
  fire.dispatchEvent(new Event("fire-state-change", { bubbles: true }));
}

function showSpeech(fire, visitor, reducedMotion) {
  let visitorSettings = window.campfireVisitorSettings;
  if (!visitorSettings) {
    const settingsElement = document.getElementById("visitor-settings");
    if (!settingsElement) {
      console.error("Could not display visitor speech: visitor settings were not found.");
      return;
    }
    visitorSettings = JSON.parse(settingsElement.textContent);
  }
  const settings = visitorSettings[visitor]?.speechBubble;
  if (!settings) {
    console.error("Could not display visitor speech: settings were not found for", visitor);
    return;
  }
  if (!settings.enabled || Math.random() * 100 >= settings.chance) return;

  const bubble = fire.querySelector(".speech-bubble");
  if (!bubble) {
    console.error("Could not display visitor speech: the speech bubble was not found.");
    return;
  }

  const characters = Array.from(settings.message.trim());
  let split = Math.min(18, characters.length);
  if (characters.length > 18) {
    const wordBreak = characters.slice(0, 18).lastIndexOf(" ");
    if (wordBreak > 0 && characters.length - wordBreak - 1 <= 18) split = wordBreak;
  }
  const lines = [
    characters.slice(0, split).join("").trim(),
    characters.slice(split).join("").trim(),
  ];
  const coupleScene = visitor === "santa-mrs-claus" || visitor === "krampus-yeti";
  const besideYeti = visitor === "yeti" || visitor === "snowman-yeti";
  const onLeft = visitor === "santa" || visitor === "traveler" || visitor === "santa-krampus" || visitor === "reindeer" || visitor === "yeti" || visitor === "scrooge" || visitor === "handyman";
  // The couple scene bubble sits above both heads, clear of the hearts.
  bubble.setAttribute("transform", coupleScene ? "translate(22 -24)" : besideYeti ? "translate(95 0)" : onLeft ? "" : visitor === "child" ? "translate(50 34)" : visitor === "carolers" ? "translate(68 15)" : "translate(50 0)");
  bubble.querySelector(".speech-tail").setAttribute("transform", coupleScene ? "translate(20 0)" : besideYeti ? "translate(30 0)" : onLeft ? "" : "translate(55 0)");
  const maxTextLength = besideYeti ? 58 : 92;
  bubble.querySelectorAll("text").forEach((text, index) => {
    text.removeAttribute("textLength");
    text.textContent = lines[index];
    text.setAttribute("x", String(besideYeti ? 37.7 : 58));
    text.setAttribute("y", String(lines[1] || visitor === "carolers" ? (index === 0 ? 14 : 23) : 19));
    if (text.getComputedTextLength() > maxTextLength) {
      text.setAttribute("textLength", String(maxTextLength));
      text.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
  });

  const delay = visitor === "snowman-yeti" ? (reducedMotion ? 1500 : 3600)
    : visitor === "scrooge" ? (reducedMotion ? 1500 : 2700)
    : visitor === "handyman" ? (reducedMotion ? 4200 : 7200)
    : visitor === "child" ? (reducedMotion ? 3500 : 4700)
    : reducedMotion ? 0 : visitor === "santa-krampus" || visitor === "santa-mrs-claus" || visitor === "krampus-yeti" ? 4200 : 1500;
  const remaining = visitor === "handyman" ? (reducedMotion ? 7500 : 12000) - delay : visitor === "child" ? 3000 : 4500;
  const visibleDuration = Math.min(settings.durationSeconds * 1000, 4500, remaining);
  visitTimers.push(setTimeout(() => fire.classList.add("speech-visible"), delay));
  visitTimers.push(setTimeout(() => fire.classList.remove("speech-visible"), delay + visibleDuration));
}

function visit(fire, visitor) {
  const classes = visitor === "together"
    ? ["visiting-santa", "visiting-elf"]
    : [`visiting-${visitor}`];
  if (fire.classList.contains("visiting-yeti")) {
    fire.dispatchEvent(new Event("yeti-roar-stop", { bubbles: true }));
  }
  clearTimeout(visitTimeout);
  visitTimers.forEach(clearTimeout);
  visitTimers = [];
  setFireExtinguished(fire, false);
  fire.classList.remove("visiting-santa", "visiting-elf", "visiting-reindeer", "visiting-snowman", "visiting-traveler", "visiting-krampus", "visiting-carolers", "visiting-santa-krampus", "visiting-yeti", "visiting-mrs-claus", "visiting-santa-mrs-claus", "visiting-snowman-yeti", "visiting-krampus-yeti", "visiting-scrooge", "visiting-handyman", "visiting-child", "visiting-nutcracker", "speech-visible");
  void fire.getBoundingClientRect();
  fire.classList.add(...classes);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  showSpeech(fire, visitor, reducedMotion);
  if (visitor === "yeti") {
    // Match the raised arms and open mouth at one third of the 7.5-second visit.
    visitTimers.push(setTimeout(() => {
      fire.dispatchEvent(new Event("yeti-roar", { bubbles: true }));
    }, reducedMotion ? 1000 : 2500));
  }
  if (visitor === "handyman") {
    visitTimers.push(setTimeout(() => setFireExtinguished(fire, true), reducedMotion ? 0 : 1800));
    // Match fireball impact at 55% of 12 s (52% of 7.5 s with reduced motion).
    visitTimers.push(setTimeout(() => {
      setFireExtinguished(fire, false);
      fire.dispatchEvent(new Event("fire-flare", { bubbles: true }));
    }, reducedMotion ? 3900 : 6600));
  }
  const duration = visitor === "child" ? (reducedMotion ? 6500 : 9500)
    : visitor === "santa-krampus" || visitor === "santa-mrs-claus" || visitor === "snowman-yeti" || visitor === "krampus-yeti" || visitor === "handyman"
    ? (reducedMotion ? 7500 : 12000)
    : (reducedMotion ? 4500 : 7500);
  visitTimeout = setTimeout(() => fire.classList.remove(...classes), duration);
}

document.addEventListener("click", (event) => {
  const invite = event.target.closest("[data-invite-visitor]");
  if (invite) {
    const fire = document.querySelector("[data-campfire]");
    const visitor = invite.dataset.inviteVisitor;
    if (!fire) console.error("Could not invite a visitor: the campfire was not found.");
    else if (visitOptions.includes(visitor)) visit(fire, visitor);
    else console.error("Could not invite an unknown visitor:", visitor);
    return;
  }
  const fire = event.target.closest("[data-campfire]");
  if (fire) addLog(fire);
});

document.addEventListener("add-log", (event) => {
  if (event.target.matches("[data-campfire]")) addLog(event.target);
});

for (const visitor of visitOptions) {
  document.addEventListener(`visit-${visitor}`, (event) => {
    if (event.target.matches("[data-campfire]")) visit(event.target, visitor);
  });
}

document.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("[data-campfire]")) {
    event.preventDefault();
    addLog(event.target);
  }
});
