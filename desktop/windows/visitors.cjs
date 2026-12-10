const VISITORS = [
  ["santa", "Santa"], ["elf", "Elf"], ["together", "Santa & Elf"],
  ["reindeer", "Rudolph"], ["snowman", "Snowman"], ["traveler", "Traveler"],
  ["krampus", "Krampus"], ["carolers", "Carolers"], ["santa-krampus", "Santa & Krampus"],
  ["yeti", "Abominable Snowman"], ["mrs-claus", "Mrs. Claus"],
  ["santa-mrs-claus", "Santa & Mrs. Claus"], ["snowman-yeti", "Snowman & Abominable Snowman"],
  ["krampus-yeti", "Krampus & Abominable Snowman"], ["scrooge", "Scrooge"],
  ["handyman", "Handyman"], ["child", "Child"], ["nutcracker", "Nutcracker"],
];

function parseVisitorSettings(json) {
  const settings = JSON.parse(json);
  const windowMs = settings?.windowMinutes * 60_000;
  if (typeof settings?.windowMinutes !== "number" || !Number.isFinite(windowMs) || windowMs <= 0) {
    throw new Error("The visitor window must be a positive, finite number of minutes.");
  }
  let total = 0;
  for (const [name] of VISITORS) {
    const visitor = settings.visitors?.[name];
    if (!visitor || !Number.isInteger(visitor.percentage) || visitor.percentage < 0 || visitor.percentage > 100) {
      throw new Error(`Invalid visitor percentage for ${name}.`);
    }
    total += visitor.percentage;
    const speech = visitor.speechBubble;
    if (!speech || typeof speech.enabled !== "boolean" || typeof speech.message !== "string" ||
        Array.from(speech.message).length > 36 || /\p{Cc}/u.test(speech.message) ||
        (speech.enabled && !speech.message.trim()) ||
        !Number.isFinite(speech.durationSeconds) || speech.durationSeconds <= 0 ||
        !Number.isInteger(speech.chance) || speech.chance < 0 || speech.chance > 100) {
      throw new Error(`Invalid speech bubble settings for ${name}.`);
    }
  }
  if (total !== 100) throw new Error("Visitor percentages must add up to 100.");
  return settings;
}

function chooseVisitor(settings, draw) {
  if (!Number.isInteger(draw) || draw < 0 || draw >= 100) {
    throw new RangeError("Visitor draws must be whole numbers from 0 to 99.");
  }
  let total = 0;
  for (const [name] of VISITORS) {
    total += settings.visitors[name].percentage;
    if (draw < total) return name;
  }
  throw new Error("Visitor percentages must add up to 100.");
}

class VisitorScheduler {
  constructor(settings, onVisit, { random = Math.random, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
    this.settings = settings;
    this.onVisit = onVisit;
    this.random = random;
    this.setTimer = setTimer;
    this.clearTimer = clearTimer;
    this.running = false;
  }

  schedule(callback, remaining) {
    let timer;
    const arm = (delay) => {
      const chunk = Math.min(delay, 2_147_483_647);
      timer = this.setTimer(() => {
        if (delay > chunk) arm(delay - chunk);
        else callback();
      }, chunk);
    };
    arm(remaining);
    return () => this.clearTimer(timer);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.nextWindow();
  }

  nextWindow() {
    this.cancelVisit?.();
    const duration = this.settings.windowMinutes * 60_000;
    const offset = this.random() * duration;
    const visitor = chooseVisitor(this.settings, Math.floor(this.random() * 100));
    this.cancelVisit = this.schedule(() => this.onVisit(visitor), offset);
    this.cancelWindow = this.schedule(() => this.nextWindow(), duration);
  }

  stop() {
    this.running = false;
    this.cancelVisit?.();
    this.cancelWindow?.();
  }
}

module.exports = { VISITORS, parseVisitorSettings, chooseVisitor, VisitorScheduler };
