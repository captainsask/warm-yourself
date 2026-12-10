import assert from "node:assert/strict";
import test from "node:test";
import { parseVisitorSettings } from "../app/visitor-settings.ts";

function settings() {
  const names = ["santa", "elf", "together", "reindeer", "snowman", "traveler", "krampus", "carolers", "santa-krampus", "yeti", "mrs-claus", "santa-mrs-claus", "snowman-yeti", "krampus-yeti", "scrooge", "handyman", "child", "nutcracker"];
  return {
    visitors: Object.fromEntries(names.map((name) => [name, {
      percentage: 0,
      speechBubble: { enabled: false, message: "", durationSeconds: 4, chance: 100 },
    }])),
  };
}

test("parses configured speech without exposing other visitor fields", () => {
  const config = settings();
  config.visitors.traveler.speechBubble = {
    enabled: true, message: "A custom greeting", durationSeconds: 2, chance: 30,
  };
  assert.deepEqual(parseVisitorSettings(JSON.stringify(config)).traveler, {
    speechBubble: { enabled: true, message: "A custom greeting", durationSeconds: 2, chance: 30 },
  });
  config.visitors.krampus.speechBubble = {
    enabled: true, message: "Winter has arrived.", durationSeconds: 3, chance: 25,
  };
  assert.deepEqual(parseVisitorSettings(JSON.stringify(config)).krampus, {
    speechBubble: { enabled: true, message: "Winter has arrived.", durationSeconds: 3, chance: 25 },
  });
  config.visitors.carolers.speechBubble = {
    enabled: true, message: "\u266a", durationSeconds: 4, chance: 100,
  };
  assert.deepEqual(parseVisitorSettings(JSON.stringify(config)).carolers, {
    speechBubble: { enabled: true, message: "\u266a", durationSeconds: 4, chance: 100 },
  });
  config.visitors["santa-krampus"].speechBubble = {
    enabled: true, message: "Ho ho ho!", durationSeconds: 2, chance: 50,
  };
  assert.deepEqual(parseVisitorSettings(JSON.stringify(config))["santa-krampus"], {
    speechBubble: { enabled: true, message: "Ho ho ho!", durationSeconds: 2, chance: 50 },
  });
  config.visitors.child.speechBubble = {
    enabled: true, message: "AHHHHHHHH", durationSeconds: 3, chance: 100,
  };
  assert.deepEqual(parseVisitorSettings(JSON.stringify(config)).child, {
    speechBubble: { enabled: true, message: "AHHHHHHHH", durationSeconds: 3, chance: 100 },
  });
});

test("rejects invalid or missing speech settings", () => {
  for (const speech of [
    { enabled: true, message: "", durationSeconds: 4, chance: 100 },
    { enabled: true, message: "x".repeat(37), durationSeconds: 4, chance: 100 },
    { enabled: true, message: "hello\nthere", durationSeconds: 4, chance: 100 },
    { enabled: true, message: "hello", durationSeconds: 0, chance: 100 },
    { enabled: true, message: "hello", durationSeconds: 4, chance: 101 },
  ]) {
    const config = settings();
    config.visitors.traveler.speechBubble = speech;
    assert.throws(() => parseVisitorSettings(JSON.stringify(config)), /Invalid speech bubble settings/);
  }
  const config = settings();
  delete config.visitors.traveler;
  assert.throws(() => parseVisitorSettings(JSON.stringify(config)), /Missing speech bubble settings/);
  const missingCarolers = settings();
  delete missingCarolers.visitors.carolers;
  assert.throws(() => parseVisitorSettings(JSON.stringify(missingCarolers)), /Missing speech bubble settings for carolers/);
  const missingScene = settings();
  delete missingScene.visitors["santa-krampus"];
  assert.throws(() => parseVisitorSettings(JSON.stringify(missingScene)), /Missing speech bubble settings for santa-krampus/);
  const missingPair = settings();
  delete missingPair.visitors["krampus-yeti"];
  assert.throws(() => parseVisitorSettings(JSON.stringify(missingPair)), /Missing speech bubble settings for krampus-yeti/);
});
