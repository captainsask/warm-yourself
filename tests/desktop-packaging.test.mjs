import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";
import { VISITORS, parseVisitorSettings, chooseVisitor, VisitorScheduler } from "../desktop/windows/visitors.cjs";
import { renderDesktopHTML, selectTargets } from "../scripts/package-desktop.mjs";

const settingsJSON = readFileSync(new URL("../desktop/visitor-settings.json", import.meta.url), "utf8");

function fakeClock() {
  let now = 0;
  let next = 0;
  const timers = new Map();
  return {
    timers,
    setTimer(callback, delay) {
      const id = ++next;
      timers.set(id, { callback, at: now + delay, delay });
      return id;
    },
    clearTimer(id) { timers.delete(id); },
    advance(duration) {
      const target = now + duration;
      while (true) {
        const due = [...timers].filter(([, timer]) => timer.at <= target)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        const [id, timer] = due;
        now = timer.at;
        timers.delete(id);
        timer.callback();
      }
      now = target;
    },
  };
}

test("Windows settings preserve every visitor's configured distribution and reject invalid input", () => {
  const settings = parseVisitorSettings(settingsJSON);
  const draws = Array.from({ length: 100 }, (_, draw) => chooseVisitor(settings, draw));
  assert.deepEqual(VISITORS.map(([name]) => name), Object.keys(settings.visitors));
  for (const [name] of VISITORS) {
    assert.equal(draws.filter(visitor => visitor === name).length, settings.visitors[name].percentage);
  }
  for (const mutate of [
    settings => { settings.windowMinutes = 0; },
    settings => { settings.windowMinutes = "1"; },
    settings => { settings.windowMinutes = Number.MAX_VALUE; },
    settings => { delete settings.visitors.yeti; },
    settings => { settings.visitors.santa.percentage = 1.5; },
    settings => { settings.visitors.santa.percentage += 1; },
    settings => { settings.visitors.santa.speechBubble.message = "line\nbreak"; },
    settings => { settings.visitors.santa.speechBubble.durationSeconds = 0; },
    settings => { settings.visitors.santa.speechBubble.chance = 101; },
  ]) {
    const invalid = JSON.parse(settingsJSON);
    mutate(invalid);
    assert.throws(() => parseVisitorSettings(JSON.stringify(invalid)));
  }
  assert.throws(() => chooseVisitor(settings, 100), /draws/);
});

test("Windows scheduler visits once per window, stops on sleep, and resumes without catch-up visits", () => {
  const clock = fakeClock();
  const settings = parseVisitorSettings(settingsJSON);
  const visits = [];
  const scheduler = new VisitorScheduler(settings, visitor => visits.push(visitor), { ...clock, random: () => 0.5 });
  scheduler.start();
  scheduler.start();
  clock.advance(29_999);
  assert.deepEqual(visits, []);
  clock.advance(1);
  assert.equal(visits.length, 1);
  clock.advance(59_999);
  assert.equal(visits.length, 1);
  clock.advance(1);
  assert.equal(visits.length, 2);
  scheduler.stop();
  assert.equal(clock.timers.size, 0);
  clock.advance(600_000);
  assert.equal(visits.length, 2);
  scheduler.start();
  clock.advance(30_000);
  assert.equal(visits.length, 3);
  scheduler.stop();
});

test("long visitor windows are not clamped into immediate JavaScript timers", () => {
  const clock = fakeClock();
  const settings = parseVisitorSettings(settingsJSON);
  settings.windowMinutes = 50_000;
  const visits = [];
  const scheduler = new VisitorScheduler(settings, visitor => visits.push(visitor), { ...clock, random: () => 0.9 });
  scheduler.start();
  assert.ok([...clock.timers.values()].every(timer => timer.delay <= 2_147_483_647));
  clock.advance(2_147_483_647);
  assert.equal(visits.length, 0);
  clock.advance(2_700_000_000 - 2_147_483_647);
  assert.equal(visits.length, 1);
  scheduler.stop();
  assert.equal(clock.timers.size, 0);
});

test("Windows HTML embeds standalone assets and safely serializes visitor speech", () => {
  const settings = JSON.parse(settingsJSON);
  settings.visitors.santa.speechBubble.message = "</script>\u2028snow";
  const template = readFileSync(new URL("../desktop/fire.html", import.meta.url), "utf8");
  const html = renderDesktopHTML(template, {
    artwork: "<svg>$& {{AUDIO}}</svg>", interaction: "/* interaction */", audio: "/* audio */",
    settings: JSON.stringify(settings),
  });
  assert.ok(html.includes("<svg>$& {{AUDIO}}</svg>"), "Do not replace tokens inside embedded assets");
  const script = html.match(/<script>(window\.campfireVisitorSettings = .*?;)<\/script>/s)?.[1];
  assert.ok(script);
  assert.equal(script.includes("</script>"), false);
  const context = { window: {} };
  vm.runInNewContext(script, context);
  assert.equal(context.window.campfireVisitorSettings.santa.speechBubble.message,
    settings.visitors.santa.speechBubble.message);
  assert.throws(() => renderDesktopHTML(template.replace("{{AUDIO}}", ""), {
    artwork: "", interaction: "", audio: "", settings: settingsJSON,
  }), /missing/);
});

test("installer commands select both targets on Mac and fail clearly for unsupported arguments", () => {
  assert.deepEqual(selectTargets([], "darwin"), ["mac", "win"]);
  assert.deepEqual(selectTargets([], "win32"), ["win"]);
  assert.deepEqual(selectTargets(["--win"], "darwin"), ["win"]);
  assert.throws(() => selectTargets(["--mac"], "win32"), /macOS/);
  assert.throws(() => selectTargets(["--unknown"], "darwin"), /Usage/);
});
