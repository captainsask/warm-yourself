import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

function setup(settings, { reducedMotion = false, random = 0, web = false } = {}) {
  let now = 0;
  let nextTimer = 0;
  const timers = new Map();
  const listeners = new Map();
  const events = [];
  const classes = new Set();
  const text = Array.from({ length: 2 }, () => ({
    textContent: "",
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    removeAttribute(name) { delete this.attributes[name]; },
    getComputedTextLength() { return this.textContent.length * 5; },
  }));
  const tail = { setAttribute() {} };
  const bubble = {
    setAttribute() {},
    querySelector() { return tail; },
    querySelectorAll() { return text; },
  };
  const fire = {
    classList: {
      add(...names) { names.forEach((name) => classes.add(name)); },
      remove(...names) { names.forEach((name) => classes.delete(name)); },
      contains(name) { return classes.has(name); },
    },
    getBoundingClientRect() {},
    matches() { return true; },
    dispatchEvent(event) { events.push({ type: event.type, at: now, bubbles: event.bubbles }); },
    querySelector() { return bubble; },
  };
  const document = {
    addEventListener(name, callback) { listeners.set(name, callback); },
    getElementById() { return web ? { textContent: JSON.stringify(settings) } : null; },
  };
  const math = Object.create(Math);
  math.random = () => random;
  const source = readFileSync(new URL("../public/campfire-interaction.js", import.meta.url), "utf8");
  vm.runInNewContext(source, {
    document,
    window: web ? {} : { campfireVisitorSettings: settings },
    Math: math,
    matchMedia: () => ({ matches: reducedMotion }),
    setTimeout(callback, delay) {
      const id = ++nextTimer;
      timers.set(id, { callback, at: now + delay });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    console,
    Event,
  });
  return {
    fire,
    text,
    events,
    addLog() { listeners.get("add-log")({ target: fire }); },
    visit(name) { listeners.get(`visit-${name}`)({ target: fire }); },
    advance(milliseconds) {
      const target = now + milliseconds;
      while (true) {
        const due = [...timers.entries()]
          .filter(([, timer]) => timer.at <= target)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        const [id, timer] = due;
        timers.delete(id);
        now = timer.at;
        timer.callback();
      }
      now = target;
    },
  };
}

function visitor(message, durationSeconds = 4, chance = 100, enabled = true) {
  return { speechBubble: { enabled, message, durationSeconds, chance } };
}

test("one flare sound event is synchronized to each log, including reduced motion", () => {
  const scene = setup({});
  scene.addLog();
  scene.advance(1000);
  scene.addLog();
  scene.advance(619);
  assert.equal(scene.events.length, 0);
  scene.advance(1);
  assert.deepEqual(scene.events, [{ type: "fire-flare", at: 1620, bubbles: true }]);
  scene.advance(1980);
  scene.addLog();
  scene.advance(1620);
  assert.equal(scene.events.length, 2);

  const reduced = setup({}, { reducedMotion: true });
  reduced.addLog();
  reduced.advance(0);
  assert.deepEqual(reduced.events, [{ type: "fire-flare", at: 0, bubbles: true }]);
});

test("only the solo Yeti roars, synchronized to his pose even with speech disabled", () => {
  for (const reducedMotion of [false, true]) {
    const settings = Object.fromEntries(["yeti", "snowman-yeti", "krampus-yeti"].map(name =>
      [name, visitor("", 4, 100, false)]));
    const scene = setup(settings, { reducedMotion });
    const delay = reducedMotion ? 1000 : 2500;
    scene.visit("yeti");
    scene.advance(delay - 1);
    assert.deepEqual(scene.events, []);
    scene.advance(1);
    assert.deepEqual(scene.events, [{ type: "yeti-roar", at: delay, bubbles: true }]);
    scene.advance((reducedMotion ? 4500 : 7500) - delay);
    assert.equal(scene.events.length, 1);
    for (const pair of ["snowman-yeti", "krampus-yeti"]) {
      scene.visit(pair);
      scene.advance(12000);
      assert.equal(scene.events.length, 1, "Non-roaring pair scenes stay quiet");
    }
  }
});

test("switching or reinviting the Yeti cancels stale roars and stops the current voice", () => {
  for (const reducedMotion of [false, true]) {
    const delay = reducedMotion ? 1000 : 2500;
    const settings = { yeti: visitor("", 4, 100, false), santa: visitor("", 4, 100, false) };
    for (const interruption of [delay - 1, delay + 500]) {
      const scene = setup(settings, { reducedMotion });
      scene.visit("yeti");
      scene.advance(interruption);
      scene.visit("santa");
      assert.deepEqual(scene.events.at(-1), { type: "yeti-roar-stop", at: interruption, bubbles: true });
      const count = scene.events.length;
      scene.advance(10000);
      assert.equal(scene.events.length, count, "Do not play a canceled roar later");
      assert.equal(scene.events.filter(event => event.type === "yeti-roar").length, interruption < delay ? 0 : 1);
    }
    const scene = setup(settings, { reducedMotion });
    scene.visit("yeti");
    scene.advance(delay);
    scene.visit("yeti");
    assert.equal(scene.events.at(-1).type, "yeti-roar-stop");
    scene.advance(delay - 1);
    assert.equal(scene.events.filter(event => event.type === "yeti-roar").length, 1);
    scene.advance(1);
    assert.deepEqual(scene.events.at(-1), { type: "yeti-roar", at: delay * 2, bubbles: true });
  }
});

test("speech appears after arrival for the configured duration", () => {
  const scene = setup({ santa: visitor("A warm welcome to the fireside", 2) });
  scene.visit("santa");
  scene.advance(1499);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
  scene.advance(1);
  assert.equal(scene.fire.classList.contains("speech-visible"), true);
  assert.deepEqual(scene.text.map((line) => line.textContent), ["A warm welcome to", "the fireside"]);
  scene.advance(1999);
  assert.equal(scene.fire.classList.contains("speech-visible"), true);
  scene.advance(1);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
});

test("Handyman extinguishes the fire before arrival and only speaks after the fireball relights it", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({ handyman: visitor("It's a me!") }, { reducedMotion });
    const out = reducedMotion ? 0 : 1800;
    const arrival = reducedMotion ? 1500 : 4200;
    const impact = reducedMotion ? 3900 : 6600;
    const speechAt = reducedMotion ? 4200 : 7200;
    const duration = reducedMotion ? 7500 : 12000;
    scene.visit("handyman");
    assert.equal(scene.fire.classList.contains("visiting-handyman"), true);
    if (out > 0) {
      scene.advance(out - 1);
      assert.equal(scene.events.length, 0);
      assert.equal(scene.fire.classList.contains("fire-extinguished"), false);
      scene.advance(1);
    } else {
      scene.advance(0);
    }
    assert.equal(scene.fire.classList.contains("fire-extinguished"), true);
    assert.deepEqual(scene.events, [{ type: "fire-state-change", at: out, bubbles: true }]);
    scene.advance(arrival - out - 1);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    assert.deepEqual(scene.text.map((line) => line.textContent), ["It's a me!", ""]);
    scene.advance(impact - arrival - 1);
    assert.equal(scene.fire.classList.contains("fire-extinguished"), true);
    assert.equal(scene.events.length, 1);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("fire-extinguished"), false);
    assert.deepEqual(scene.events.slice(1), [
      { type: "fire-state-change", at: impact, bubbles: true },
      { type: "fire-flare", at: impact, bubbles: true },
    ]);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(speechAt - impact - 1);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("speech-visible"), true);
    scene.advance(duration - speechAt - 1);
    assert.equal(scene.fire.classList.contains("visiting-handyman"), true);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("visiting-handyman"), false);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    assert.equal(scene.events.length, 3);
  }
});

test("Handyman's delayed speech respects short durations and never outlasts his visit", () => {
  for (const reducedMotion of [false, true]) {
    for (const durationSeconds of [1, 30]) {
      const scene = setup({ handyman: visitor("It's a me!", durationSeconds) }, { reducedMotion });
      const speechAt = reducedMotion ? 4200 : 7200;
      const visitDuration = reducedMotion ? 7500 : 12000;
      const visibleDuration = Math.min(durationSeconds * 1000, 4500, visitDuration - speechAt);
      scene.visit("handyman");
      scene.advance(speechAt + visibleDuration - 1);
      assert.equal(scene.fire.classList.contains("speech-visible"), true);
      scene.advance(1);
      assert.equal(scene.fire.classList.contains("speech-visible"), false);
    }
  }
});
test("interrupting Handyman restores the fire and cancels pending effects even with speech disabled", () => {
  for (const reducedMotion of [false, true]) {
    for (const interruption of [0, reducedMotion ? 2000 : 5000]) {
      const scene = setup({
        handyman: visitor("", 4, 100, false),
        santa: visitor("", 4, 100, false),
      }, { reducedMotion });
      scene.visit("handyman");
      scene.advance(interruption);
      scene.visit("santa");
      assert.equal(scene.fire.classList.contains("visiting-handyman"), false);
      assert.equal(scene.fire.classList.contains("fire-extinguished"), false);
      const eventsAfterSwitch = scene.events.length;
      scene.advance(12000);
      assert.equal(scene.events.length, eventsAfterSwitch);
      assert.equal(scene.events.some(event => event.type === "fire-flare"), false);
    }
  }
});

test("reinviting Handyman restarts the extinguishing and relighting sequence without stale timers", () => {
  const scene = setup({ handyman: visitor("", 4, 100, false) });
  scene.visit("handyman");
  scene.advance(5000);
  scene.visit("handyman");
  assert.equal(scene.fire.classList.contains("fire-extinguished"), false);
  scene.advance(1800);
  assert.equal(scene.fire.classList.contains("fire-extinguished"), true);
  assert.equal(scene.events.some(event => event.type === "fire-flare"), false);
  scene.advance(4800);
  assert.equal(scene.fire.classList.contains("fire-extinguished"), false);
  assert.deepEqual(scene.events.filter(event => event.type === "fire-flare"), [
    { type: "fire-flare", at: 11600, bubbles: true },
  ]);
});

test("chance, disabled bubbles and switching visitors are respected", () => {
  const settings = { santa: visitor("Hello", 4, 50), elf: visitor("Hi", 4, 100, false) };
  const scene = setup(settings, { random: 0.5 });
  scene.visit("santa");
  scene.advance(1500);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
  settings.santa.speechBubble.chance = 51;
  scene.visit("santa");
  scene.advance(1500);
  assert.equal(scene.fire.classList.contains("speech-visible"), true);
  scene.visit("elf");
  scene.advance(1500);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
});

test("long durations are capped and reduced-motion speech starts immediately", () => {
  const scene = setup({ traveler: visitor("Rest your feet by the fire.", 30) }, { reducedMotion: true });
  scene.visit("traveler");
  scene.advance(0);
  assert.equal(scene.fire.classList.contains("speech-visible"), true);
  scene.advance(4499);
  assert.equal(scene.fire.classList.contains("speech-visible"), true);
  scene.advance(1);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
  assert.equal(scene.fire.classList.contains("visiting-traveler"), false);
});

test("web visits use the speech settings embedded in the page", () => {
  const scene = setup({ traveler: visitor("A custom greeting", 1) }, { web: true });
  scene.visit("traveler");
  scene.advance(1500);
  assert.equal(scene.fire.classList.contains("speech-visible"), true);
  assert.equal(scene.text[0].textContent, "A custom greeting");
  scene.advance(1000);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
});

test("Krampus visits switch exclusively and end in both motion modes", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({
      together: visitor("", 4, 100, false),
      krampus: visitor("", 4, 100, false),
    }, { reducedMotion });
    scene.visit("together");
    scene.visit("krampus");
    assert.equal(scene.fire.classList.contains("visiting-krampus"), true);
    assert.equal(scene.fire.classList.contains("visiting-santa"), false);
    assert.equal(scene.fire.classList.contains("visiting-elf"), false);
    scene.visit("together");
    assert.equal(scene.fire.classList.contains("visiting-krampus"), false);
    scene.visit("krampus");
    scene.advance(reducedMotion ? 4500 : 7500);
    assert.equal(scene.fire.classList.contains("visiting-krampus"), false);
  }
});

test("Nutcracker visits switch exclusively and end in both motion modes without default speech", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({
      nutcracker: visitor("", 4, 100, false),
      child: visitor("AHHHHHHHH", 3),
    }, { reducedMotion });
    const duration = reducedMotion ? 4500 : 7500;
    scene.visit("child");
    scene.visit("nutcracker");
    assert.equal(scene.fire.classList.contains("visiting-nutcracker"), true);
    assert.equal(scene.fire.classList.contains("visiting-child"), false);
    scene.advance(duration - 1);
    assert.equal(scene.fire.classList.contains("visiting-nutcracker"), true);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("visiting-nutcracker"), false);
    scene.visit("nutcracker");
    scene.visit("child");
    assert.equal(scene.fire.classList.contains("visiting-nutcracker"), false);
    assert.equal(scene.fire.classList.contains("visiting-child"), true);
    assert.equal(scene.events.length, 0);
  }
});

test("the child's scream waits two seconds after hands reach his cheeks in both motion modes", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({ child: visitor("AHHHHHHHH", 30) }, { reducedMotion });
    const handsAt = reducedMotion ? 1500 : 2700;
    const delay = handsAt + 2000;
    const duration = reducedMotion ? 6500 : 9500;
    scene.visit("child");
    assert.equal(scene.fire.classList.contains("visiting-child"), true);
    assert.deepEqual(scene.text.map(line => line.textContent), ["AHHHHHHHH", ""]);
    assert.equal(scene.text[0].attributes.x, "58");
    scene.advance(handsAt);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(1999);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("speech-visible"), true);
    scene.advance(2999);
    assert.equal(scene.fire.classList.contains("speech-visible"), true);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    if (!reducedMotion) {
      assert.equal(scene.fire.classList.contains("visiting-child"), true);
      scene.advance(duration - delay - 3000);
    }
    assert.equal(scene.fire.classList.contains("visiting-child"), false);
    assert.equal(scene.events.length, 0);
  }
});

test("switching to or from the child clears the previous visitor and pending speech", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({
      child: visitor("AHHHHHHHH", 3),
      santa: visitor("", 4, 100, false),
    }, { reducedMotion });
    scene.visit("santa");
    scene.visit("child");
    assert.equal(scene.fire.classList.contains("visiting-santa"), false);
    scene.advance(1000);
    scene.visit("santa");
    assert.equal(scene.fire.classList.contains("visiting-child"), false);
    scene.advance(5000);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.visit("child");
    scene.advance(reducedMotion ? 3500 : 4700);
    assert.equal(scene.fire.classList.contains("speech-visible"), true);
    scene.visit("santa");
    assert.equal(scene.fire.classList.contains("visiting-child"), false);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
  }
});

test("carolers show their configured music note after arrival and switch cleanly", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({
      carolers: visitor("\u266a"),
      traveler: visitor("Welcome"),
    }, { reducedMotion });
    scene.visit("carolers");
    assert.equal(scene.fire.classList.contains("visiting-carolers"), true);
    if (!reducedMotion) {
      scene.advance(1499);
      assert.equal(scene.fire.classList.contains("speech-visible"), false);
      scene.advance(1);
    } else {
      scene.advance(0);
    }
    assert.equal(scene.fire.classList.contains("speech-visible"), true);
    assert.deepEqual(scene.text.map((line) => line.textContent), ["\u266a", ""]);
    scene.visit("traveler");
    assert.equal(scene.fire.classList.contains("visiting-carolers"), false);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.visit("carolers");
    assert.equal(scene.fire.classList.contains("visiting-traveler"), false);
    scene.advance(reducedMotion ? 4500 : 7500);
    assert.equal(scene.fire.classList.contains("visiting-carolers"), false);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
  }
});

test("Santa and Krampus have a longer exclusive visit in both motion modes", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({
      "santa-krampus": visitor("", 4, 100, false),
      santa: visitor("", 4, 100, false),
      krampus: visitor("", 4, 100, false),
    }, { reducedMotion });
    const duration = reducedMotion ? 7500 : 12000;
    scene.visit("santa");
    scene.advance(3000);
    scene.visit("santa-krampus");
    assert.equal(scene.fire.classList.contains("visiting-santa"), false);
    scene.advance(duration - 1);
    assert.equal(scene.fire.classList.contains("visiting-santa-krampus"), true);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("visiting-santa-krampus"), false);
    scene.visit("santa-krampus");
    scene.advance(1000);
    scene.visit("krampus");
    assert.equal(scene.fire.classList.contains("visiting-santa-krampus"), false);
    assert.equal(scene.fire.classList.contains("visiting-krampus"), true);
  }
});

test("Santa and Mrs. Claus share hearts for the longer scene duration", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({ "santa-mrs-claus": visitor("", 4, 100, false) }, { reducedMotion });
    scene.visit("santa-mrs-claus");
    scene.advance((reducedMotion ? 7500 : 12000) - 1);
    assert.equal(scene.fire.classList.contains("visiting-santa-mrs-claus"), true);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("visiting-santa-mrs-claus"), false);
  }
});

test("snowman asks Daddy after a pause, and switching visitors cancels the pair", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({
      "snowman-yeti": visitor("Daddy?"),
      yeti: visitor("", 4, 100, false),
    }, { reducedMotion });
    const delay = reducedMotion ? 1500 : 3600;
    scene.visit("snowman-yeti");
    assert.deepEqual(scene.text.map((line) => line.textContent), ["Daddy?", ""]);
    scene.advance(delay - 1);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("speech-visible"), true);
    scene.advance(4000);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance((reducedMotion ? 7500 : 12000) - delay - 4000);
    assert.equal(scene.fire.classList.contains("visiting-snowman-yeti"), false);
    scene.visit("snowman-yeti");
    scene.visit("yeti");
    scene.advance(delay);
    assert.equal(scene.fire.classList.contains("visiting-snowman-yeti"), false);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
  }
});

test("narrow yeti bubbles fit custom speech and reset text sizing for other visitors", () => {
  const message = "123456789012345678";
  for (const name of ["yeti", "snowman-yeti"]) {
    const scene = setup({ [name]: visitor(message), santa: visitor(message) });
    scene.visit(name);
    assert.equal(scene.text[0].attributes.textLength, "58");
    scene.visit("santa");
    assert.equal(scene.text[0].attributes.textLength, undefined);
  }
});

test("speech stays centered for single lines, two lines, narrow bubbles, and carolers", () => {
  const scene = setup({
    handyman: visitor("It's a me!"),
    traveler: visitor("A warm welcome to the fireside"),
    yeti: visitor("123456789012345678"),
    "snowman-yeti": visitor("Father?"),
    carolers: visitor("\u266a"),
  });
  scene.visit("handyman");
  assert.equal(scene.text[0].attributes.x, "58");
  assert.equal(scene.text[0].attributes.y, "19");
  scene.visit("traveler");
  assert.deepEqual(scene.text.map(line => line.attributes.x), ["58", "58"]);
  assert.deepEqual(scene.text.map(line => line.attributes.y), ["14", "23"]);
  for (const name of ["yeti", "snowman-yeti"]) {
    scene.visit(name);
    assert.equal(scene.text[0].attributes.x, "37.7");
    assert.equal(scene.text[0].attributes.y, "19");
  }
  scene.visit("carolers");
  assert.equal(scene.text[0].attributes.x, "58");
  assert.equal(scene.text[0].attributes.y, "14");
  scene.visit("handyman");
  assert.equal(scene.text[0].attributes.x, "58");
  assert.equal(scene.text[0].attributes.y, "19");
  assert.equal(scene.text[0].attributes.textLength, undefined);
});

test("Krampus and Yeti visit together for the longer duration and switch exclusively", () => {
  for (const reducedMotion of [false, true]) {
    const scene = setup({
      "krampus-yeti": visitor("", 4, 100, false),
      yeti: visitor("", 4, 100, false),
    }, { reducedMotion });
    const duration = reducedMotion ? 7500 : 12000;
    scene.visit("yeti");
    scene.visit("krampus-yeti");
    assert.equal(scene.fire.classList.contains("visiting-yeti"), false);
    scene.advance(duration - 1);
    assert.equal(scene.fire.classList.contains("visiting-krampus-yeti"), true);
    assert.equal(scene.fire.classList.contains("speech-visible"), false);
    scene.advance(1);
    assert.equal(scene.fire.classList.contains("visiting-krampus-yeti"), false);
    scene.visit("krampus-yeti");
    scene.visit("yeti");
    assert.equal(scene.fire.classList.contains("visiting-krampus-yeti"), false);
  }
});

test("optional scene speech waits for Santa to arrive", () => {
  const scene = setup({ "santa-krampus": visitor("Ho ho ho!", 2) });
  scene.visit("santa-krampus");
  scene.advance(4199);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
  scene.advance(1);
  assert.equal(scene.fire.classList.contains("speech-visible"), true);
  assert.equal(scene.text[0].textContent, "Ho ho ho!");
  scene.advance(2000);
  assert.equal(scene.fire.classList.contains("speech-visible"), false);
  assert.equal(scene.fire.classList.contains("visiting-santa-krampus"), true);
});
