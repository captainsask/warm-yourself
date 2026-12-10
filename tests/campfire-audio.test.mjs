import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

function setup({ failResume = false } = {}) {
  const contexts = [];
  const timers = new Map();
  const listeners = new Map();
  const errors = [];
  let nextTimer = 0;
  const button = {
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
  };
  const slider = { value: "50" };
  const output = {};
  const status = { textContent: "" };
  const elements = {
    "[data-fire-audio]": button,
    "[data-fire-volume]": slider,
    "[data-fire-volume-output]": output,
    "[data-fire-audio-status]": status,
  };
  function param() {
    return {
      value: 0,
      ramps: [],
      setValueAtTime(value) { this.value = value; },
      setTargetAtTime(value) { this.value = value; },
      linearRampToValueAtTime(value, time) {
        this.value = value;
        this.ramps.push({ value, time });
      },
      exponentialRampToValueAtTime(value, time) {
        this.value = value;
        this.ramps.push({ value, time });
      },
    };
  }
  function node() {
    return {
      connections: [],
      connect(destination) { this.connections.push(destination); },
      disconnect() { this.connections = []; },
    };
  }
  class AudioContext {
    constructor() {
      this.sampleRate = 1000;
      this.currentTime = 1;
      this.state = "suspended";
      this.destination = {};
      this.sources = [];
      this.gains = [];
      contexts.push(this);
    }
    createGain() {
      const gain = { ...node(), gain: param() };
      this.gains.push(gain);
      return gain;
    }
    createDynamicsCompressor() {
      return { ...node(), threshold: param(), knee: param(), ratio: param() };
    }
    createBiquadFilter() {
      return { ...node(), frequency: param(), Q: param() };
    }
    createBuffer(channels, length, sampleRate) {
      const samples = new Float32Array(length);
      return { duration: length / sampleRate, getChannelData() { return samples; } };
    }
    createBufferSource() {
      const source = {
        ...node(),
        start(...args) { this.startArguments = args; },
        stop() { this.stopped = true; this.onended?.(); },
      };
      this.sources.push(source);
      return source;
    }
    async resume() {
      if (failResume) throw new Error("Playback blocked");
      this.state = "running";
    }
    async suspend() { this.state = "suspended"; }
  }
  const math = Object.create(Math);
  const window = { AudioContext };
  vm.runInNewContext(readFileSync(new URL("../public/campfire-audio.js", import.meta.url), "utf8"), {
    window,
    document: {
      querySelector(selector) { return elements[selector]; },
      addEventListener(name, callback) { listeners.set(name, callback); },
    },
    Math: math,
    console: { error(...args) { errors.push(args); } },
    setTimeout(callback, delay) {
      const id = ++nextTimer;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
  });
  return {
    audio: window.campfireAudio, contexts, timers, button, slider, status, errors,
    clickSound() { return listeners.get("click")({ target: { closest() { return button; } } }); },
    clickFire() { return listeners.get("click")({ target: { closest() { return null; } } }); },
    flare() { listeners.get("fire-flare")({ target: { matches() { return true; } } }); },
    roar() { listeners.get("yeti-roar")({ target: { matches() { return true; } } }); },
    stopRoar() { listeners.get("yeti-roar-stop")({ target: { matches() { return true; } } }); },
    extinguish(value) {
      listeners.get("fire-state-change")({
        target: {
          matches() { return true; },
          classList: { contains() { return value; } },
        },
      });
    },
    changeVolume(value) {
      slider.value = String(value);
      listeners.get("input")({ target: { ...slider, matches() { return true; } } });
    },
    allowPlayback() { failResume = false; },
    random(value) { math.random = () => value; },
    tick() {
      const [id, timer] = timers.entries().next().value;
      timers.delete(id);
      timer.callback();
    },
  };
}

test("sound is opt-in, uses only short crackles and pops, and suspends when muted", async () => {
  const scene = setup();
  await scene.clickFire();
  assert.equal(scene.audio.enabled, false);
  assert.equal(scene.contexts.length, 0);
  await scene.clickSound();
  const context = scene.contexts[0];
  assert.equal(context.state, "running");
  assert.equal(scene.timers.size, 1);
  scene.random(0.01);
  scene.tick();
  assert.ok(context.sources.at(-1).startArguments[2] >= 0.1);
  scene.random(0.99);
  scene.tick();
  assert.ok(context.sources.at(-1).startArguments[2] < 0.1);
  context.state = "suspended";
  const beforeInterruption = context.sources.length;
  scene.tick();
  assert.equal(context.sources.length, beforeInterruption);
  context.state = "running";
  await scene.clickSound();
  assert.equal(context.state, "suspended");
  assert.equal(scene.timers.size, 0);
  assert.equal(context.gains[0].gain.value, 0);
  await scene.clickSound();
  assert.equal(scene.contexts.length, 1);
  assert.ok(context.sources.every((source) => !source.loop && source.startArguments[2] > 0 && source.startArguments[2] < 0.25));
  assert.equal(scene.timers.size, 1);
});

test("volume works before and during playback, including silence, and rejects invalid input", async () => {
  const scene = setup();
  scene.audio.setVolume(0.25);
  assert.equal(scene.contexts.length, 0);
  assert.equal(scene.slider.value, "25");
  await scene.audio.setEnabled(true);
  const master = scene.contexts[0].gains[0].gain;
  assert.equal(master.value, 0.25 * 0.45);
  scene.changeVolume(75);
  assert.equal(scene.audio.volume, 0.75);
  assert.equal(master.value, 0.75 * 0.45);
  scene.audio.setVolume(0);
  assert.equal(master.value, 0);
  for (const invalid of [-0.01, 1.01, NaN, Infinity, "0.5"]) {
    assert.throws(() => scene.audio.setVolume(invalid), /Fire volume must be/);
  }
});

test("flares layer a quiet rumble beneath an airy puff and respect volume and mute", async () => {
  const scene = setup();
  scene.flare();
  assert.equal(scene.contexts.length, 0);
  await scene.audio.setEnabled(true);
  scene.audio.setVolume(0.25);
  const context = scene.contexts[0];
  const before = context.sources.length;
  scene.flare();
  const flare = context.sources.slice(before);
  assert.equal(flare.length, 2, "Layer only the airy woof and its quiet rumble, without extra pops");
  assert.ok(flare[0].startArguments[2] >= 2.8 && flare[0].startArguments[2] <= 3.2,
    "Give the flare about three seconds to swell and fade");
  const filter = flare[0].connections[0];
  assert.equal(filter.type, "bandpass", "Keep deep rumble and sharp hiss out of the flare");
  assert.ok(filter.Q.value < 0.7, "Use a broad, non-ringing band");
  const envelope = filter.connections[0].gain;
  const peak = envelope.ramps.reduce((peak, ramp) => ramp.value > peak.value ? ramp : peak);
  assert.ok(peak.value <= 0.7, "Keep the flare lighter than the old explosive roar");
  assert.ok(peak.time - context.currentTime >= 0.4, "Stretch the buildup rather than only adding a long tail");
  const tailPuff = envelope.ramps.find((ramp, index, ramps) =>
    index > 0 && ramp.value > ramps[index - 1].value &&
    ramp.time - context.currentTime > flare[0].startArguments[2] * 0.4);
  assert.ok(tailPuff && tailPuff.value >= peak.value * 0.65, "Give the tail a substantial, gently rising puff");
  assert.ok(filter.frequency.ramps.at(-1).value < filter.frequency.ramps[0].value,
    "Warm the breathy tail with a downward frequency sweep");
  const rumble = flare[1].connections[0];
  assert.equal(rumble.type, "lowpass");
  assert.ok(rumble.frequency.value >= 80 && rumble.frequency.value <= 250, "Keep the undertone low");
  const rumbleRamps = rumble.connections[0].gain.ramps;
  const rumblePeak = rumbleRamps.reduce((peak, ramp) => ramp.value > peak.value ? ramp : peak);
  assert.ok(rumblePeak.value <= peak.value * 0.25, "Keep the rumble underneath the airy layer");
  assert.ok(rumblePeak.time - context.currentTime >= 0.6, "Let the rumble build slowly beneath the flare");
  assert.equal(flare[1].startArguments[0], flare[0].startArguments[0]);
  assert.equal(flare[1].startArguments[2], flare[0].startArguments[2]);
  assert.ok(rumbleRamps.at(-1).value <= 0.0001, "Fade the rumble away with the flare");
  for (const ramps of [envelope.ramps, rumbleRamps]) {
    assert.equal(ramps.at(-1).time, context.currentTime + flare[0].startArguments[2],
      "Both layers should use the full duration for their fade");
  }
  assert.ok(flare.every(source => !source.loop &&
    source.startArguments[1] >= 0 &&
    source.startArguments[1] + source.startArguments[2] <= source.buffer.duration &&
    source.connections[0].connections[0].connections[0] === context.gains[0]));
  assert.equal(context.gains[0].gain.value, 0.25 * 0.45);
  assert.equal(scene.timers.size, 1);
  context.state = "suspended";
  scene.flare();
  assert.equal(context.sources.length, before + flare.length);
  context.state = "running";
  await scene.audio.setEnabled(false);
  assert.ok(flare.every(source => source.stopped));
  scene.flare();
  assert.equal(context.sources.length, before + flare.length);
  assert.equal(scene.timers.size, 0);
});

test("the Yeti roar is opt-in, uses shared volume, and stops without silencing the fire", async () => {
  const scene = setup();
  scene.roar();
  assert.equal(scene.contexts.length, 0);
  const enabling = scene.audio.setEnabled(true);
  const context = scene.contexts[0];
  scene.roar();
  assert.equal(context.sources.length, 0, "Do not roar while sound startup is pending");
  await enabling;
  scene.audio.setVolume(0.25);
  scene.flare();
  const fireSources = [...context.sources];
  scene.roar();
  const layers = context.sources.slice(fireSources.length);
  assert.equal(layers.length, 2, "Layer a deep chest growl beneath the rasp");
  const [roar, bass] = layers;
  const [when, offset, duration] = roar.startArguments;
  assert.ok(duration >= 2 && duration <= 2.5, "Fit the roar inside the visible roaring pose");
  assert.equal(when, context.currentTime);
  assert.ok(offset >= 0 && offset + duration <= roar.buffer.duration);
  assert.notEqual(roar.buffer, fireSources[0].buffer, "Use a voiced growl rather than fire noise");
  assert.equal(bass.buffer, roar.buffer);
  assert.deepEqual(bass.startArguments, roar.startArguments, "Keep both voices aligned");
  assert.equal(roar.connections[0].type, "bandpass", "Keep the original rasp");
  assert.equal(bass.connections[0].type, "lowpass");
  assert.ok(bass.connections[0].frequency.value <= 250, "Give the chest layer a bass-heavy tone");
  assert.ok(layers.every(source => source.connections[0].connections[0].connections[0] === context.gains[0]));
  assert.equal(context.gains[0].gain.value, 0.25 * 0.45);
  scene.stopRoar();
  assert.ok(layers.every(source => source.stopped && source.connections.length === 0));
  assert.ok(fireSources.every(source => !source.stopped));
  assert.equal(scene.timers.size, 1, "Ambient crackling should continue");
  scene.roar();
  const nextRoar = context.sources.slice(-2);
  await scene.audio.setEnabled(false);
  assert.ok(nextRoar.every(source => source.stopped));
  const count = context.sources.length;
  scene.roar();
  assert.equal(context.sources.length, count);
  assert.equal(scene.audio.volume, 0.25);
  assert.deepEqual(scene.errors, []);
});

test("Yeti roar replay replaces the previous voice and releases naturally ended sources", async () => {
  const scene = setup();
  await scene.audio.setEnabled(true);
  const context = scene.contexts[0];
  context.state = "suspended";
  const before = context.sources.length;
  scene.roar();
  assert.equal(context.sources.length, before);
  context.state = "running";
  scene.roar();
  const first = context.sources.slice(-2);
  scene.roar();
  const second = context.sources.slice(-2);
  assert.ok(first.every(source => source.stopped));
  second.forEach(source => source.onended());
  scene.stopRoar();
  assert.ok(second.every(source => !source.stopped && source.connections.length === 0),
    "Release both layers when they finish naturally");
  scene.roar();
  assert.equal(context.sources.at(-1).buffer, second[1].buffer);
});

test("playback failures are visible, leave sound off, and permit retry", async () => {
  const scene = setup({ failResume: true });
  await scene.clickSound();
  assert.equal(scene.audio.enabled, false);
  assert.equal(scene.button.disabled, false);
  assert.equal(scene.button.attributes["aria-pressed"], "false");
  assert.match(scene.status.textContent, /Playback blocked/);
  assert.equal(scene.errors.length, 1);
  assert.equal(scene.timers.size, 0);
  scene.allowPlayback();
  await scene.clickSound();
  assert.equal(scene.audio.enabled, true);
  assert.equal(scene.status.textContent, "");
  assert.equal(scene.contexts.length, 1);
});

test("an extinguished fire stops crackling and flares without changing sound or volume choices", async () => {
  const scene = setup();
  await scene.audio.setEnabled(true);
  scene.audio.setVolume(0.25);
  const context = scene.contexts[0];
  scene.flare();
  scene.extinguish(true);
  assert.ok(context.sources.every(source => source.stopped));
  assert.equal(scene.timers.size, 0);
  assert.equal(scene.audio.enabled, true);
  assert.equal(scene.audio.volume, 0.25);
  const before = context.sources.length;
  scene.flare();
  assert.equal(context.sources.length, before);
  scene.extinguish(false);
  assert.equal(scene.timers.size, 1);
  assert.equal(context.sources.length, before + 1);
  scene.flare();
  assert.ok(context.sources.length > before + 1);
  assert.equal(context.gains[0].gain.value, 0.25 * 0.45);
});

test("sound toggles while the fire is out remain quiet until it relights and never unmute it", async () => {
  const scene = setup();
  scene.extinguish(true);
  assert.equal(scene.contexts.length, 0);
  await scene.audio.setEnabled(true);
  const context = scene.contexts[0];
  assert.equal(context.sources.length, 0);
  assert.equal(scene.timers.size, 0);
  await scene.audio.setEnabled(false);
  scene.extinguish(false);
  scene.flare();
  assert.equal(scene.audio.enabled, false);
  assert.equal(context.sources.length, 0);
  assert.equal(scene.timers.size, 0);
});

test("muting while startup is pending cannot start a stale crackle timer", async () => {
  const scene = setup();
  await Promise.all([scene.audio.setEnabled(true), scene.audio.setEnabled(false)]);
  assert.equal(scene.audio.enabled, false);
  assert.equal(scene.contexts[0].state, "suspended");
  assert.equal(scene.timers.size, 0);
});
