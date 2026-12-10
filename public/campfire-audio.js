(() => {
  let context;
  let master;
  let noise;
  let roarNoise;
  let timer;
  let enabled = false;
  let volume = 0.5;
  let revision = 0;
  let pending = false;
  let extinguished = false;
  const bursts = new Set();
  const roarBursts = new Set();

  function updateControls() {
    const button = document.querySelector("[data-fire-audio]");
    if (button) {
      button.textContent = pending ? "Starting..." : enabled ? "Sound on" : "Sound off";
      button.disabled = pending;
      button.setAttribute("aria-pressed", String(enabled));
      button.setAttribute("aria-label", enabled ? "Mute fire sounds" : "Enable fire sounds");
    }
    const slider = document.querySelector("[data-fire-volume]");
    if (slider) slider.value = String(Math.round(volume * 100));
    const output = document.querySelector("[data-fire-volume-output]");
    if (output) output.textContent = `${Math.round(volume * 100)}%`;
  }

  function initialize() {
    if (context) return;
    if (typeof window.AudioContext !== "function") {
      throw new Error("Fire sounds require a browser with Web Audio support.");
    }
    context = new window.AudioContext({ latencyHint: "playback" });
    master = context.createGain();
    master.gain.value = 0;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.knee.value = 12;
    limiter.ratio.value = 8;
    master.connect(limiter);
    limiter.connect(context.destination);

    const length = context.sampleRate * 4;
    noise = context.createBuffer(1, length, context.sampleRate);
    const white = noise.getChannelData(0);
    for (let i = 0; i < length; i++) {
      white[i] = Math.random() * 2 - 1;
    }
  }

  function playBurst(duration, filter, envelope, buffer = noise, when = context.currentTime) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    bursts.add(source);
    source.onended = () => {
      bursts.delete(source);
      roarBursts.delete(source);
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
    source.start(when, Math.random() * (buffer.duration - duration), duration);
    return source;
  }

  function playCrackle(pop, now = context.currentTime, strength = 1) {
    const duration = pop ? 0.1 + Math.random() * 0.14 : 0.015 + Math.random() * 0.05;
    const filter = context.createBiquadFilter();
    filter.type = pop ? "lowpass" : "bandpass";
    filter.frequency.value = pop ? 900 + Math.random() * 1400 : 1400 + Math.random() * 4000;
    filter.Q.value = 0.7;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    const peak = pop ? 0.25 + Math.random() * 0.2 : 0.04 + Math.random() * 0.12;
    envelope.gain.exponentialRampToValueAtTime(peak * strength, now + 0.002);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    playBurst(duration, filter, envelope, noise, now);
  }

  function crackle() {
    if (!enabled || extinguished) return;
    if (context.state !== "running") {
      timer = setTimeout(crackle, 250);
      return;
    }
    playCrackle(Math.random() < 0.07);
    timer = setTimeout(crackle, 60 + Math.random() * 190);
  }

  function playFlare() {
    if (!enabled || pending || extinguished || context.state !== "running") return;
    const now = context.currentTime;
    const duration = 3;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.45;
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + duration * 0.17);
    filter.frequency.exponentialRampToValueAtTime(430, now + duration * 0.58);
    filter.frequency.exponentialRampToValueAtTime(350, now + duration);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(0.6, now + duration * 0.15);
    envelope.gain.exponentialRampToValueAtTime(0.34, now + duration * 0.32);
    envelope.gain.linearRampToValueAtTime(0.46, now + duration * 0.51);
    envelope.gain.exponentialRampToValueAtTime(0.16, now + duration * 0.72);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    playBurst(duration, filter, envelope, noise, now);

    const rumble = context.createBiquadFilter();
    rumble.type = "lowpass";
    rumble.frequency.value = 180;
    rumble.Q.value = 0.5;
    const undertone = context.createGain();
    undertone.gain.setValueAtTime(0.0001, now);
    undertone.gain.linearRampToValueAtTime(0.14, now + duration * 0.25);
    undertone.gain.exponentialRampToValueAtTime(0.09, now + duration * 0.58);
    undertone.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    playBurst(duration, rumble, undertone, noise, now);
  }

  function stopYetiRoar() {
    for (const source of roarBursts) source.stop();
    roarBursts.clear();
  }

  function playYetiRoar() {
    if (!enabled || pending || context.state !== "running") return;
    stopYetiRoar();
    const duration = 2.4;
    if (!roarNoise) {
      roarNoise = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const samples = roarNoise.getChannelData(0);
      let phase = 0;
      for (let i = 0; i < samples.length; i++) {
        const time = i / context.sampleRate;
        const pitch = 95 - 37 * time / duration +
          6 * Math.sin(time * Math.PI * 2 * 6) + 2 * Math.sin(time * Math.PI * 2 * 17);
        phase += pitch / context.sampleRate;
        const voice = 2 * (phase % 1) - 1;
        const breath = Math.random() * 2 - 1;
        const rasp = 0.8 + 0.15 * Math.sin(time * Math.PI * 2 * 23) +
          0.05 * Math.sin(time * Math.PI * 2 * 7);
        samples[i] = (voice * 0.7 + breath * 0.3) * rasp;
      }
    }
    const now = context.currentTime;
    const throat = context.createBiquadFilter();
    throat.type = "bandpass";
    throat.Q.value = 0.8;
    throat.frequency.setValueAtTime(700, now);
    throat.frequency.exponentialRampToValueAtTime(1050, now + 0.2);
    throat.frequency.exponentialRampToValueAtTime(450, now + duration);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(0.85, now + 0.15);
    envelope.gain.exponentialRampToValueAtTime(0.7, now + 0.8);
    envelope.gain.exponentialRampToValueAtTime(0.5, now + 1.7);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    roarBursts.add(playBurst(duration, throat, envelope, roarNoise, now));

    const chest = context.createBiquadFilter();
    chest.type = "lowpass";
    chest.frequency.value = 220;
    chest.Q.value = 0.65;
    const bass = context.createGain();
    bass.gain.setValueAtTime(0.0001, now);
    bass.gain.linearRampToValueAtTime(0.45, now + 0.15);
    bass.gain.exponentialRampToValueAtTime(0.36, now + 0.8);
    bass.gain.exponentialRampToValueAtTime(0.28, now + 1.7);
    bass.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    roarBursts.add(playBurst(duration, chest, bass, roarNoise, now));
  }

  async function setEnabled(value) {
    if (typeof value !== "boolean") throw new TypeError("Sound enabled must be true or false.");
    const request = ++revision;
    enabled = value;
    pending = value;
    clearTimeout(timer);
    updateControls();
    try {
      if (value) {
        initialize();
        await context.resume();
        if (request !== revision) return enabled;
        if (context.state !== "running") throw new Error("Fire sounds could not start. Try enabling sound again.");
        master.gain.setTargetAtTime(volume * 0.45, context.currentTime, 0.04);
        crackle();
      } else if (context) {
        master.gain.setTargetAtTime(0, context.currentTime, 0.04);
        for (const source of bursts) source.stop();
        bursts.clear();
        await context.suspend();
      }
    } catch (error) {
      if (request === revision) {
        enabled = false;
        if (master) master.gain.setTargetAtTime(0, context.currentTime, 0.04);
      }
      throw error;
    } finally {
      if (request === revision) {
        pending = false;
        updateControls();
      }
    }
    return enabled;
  }

  function setVolume(value) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError("Fire volume must be a number from 0 to 1.");
    }
    volume = value;
    if (context) master.gain.setTargetAtTime(volume * 0.45, context.currentTime, 0.04);
    updateControls();
    return volume;
  }

  function reportError(error) {
    console.error("Could not play fire sounds:", error);
    const status = document.querySelector("[data-fire-audio-status]");
    if (status) status.textContent = error instanceof Error ? error.message : String(error);
  }

  window.campfireAudio = {
    setEnabled,
    setVolume,
    get enabled() { return enabled; },
    get volume() { return volume; },
  };

  document.addEventListener("click", async (event) => {
    if (!event.target.closest("[data-fire-audio]")) return;
    const status = document.querySelector("[data-fire-audio-status]");
    if (status) status.textContent = "";
    try {
      await setEnabled(!enabled);
    } catch (error) {
      reportError(error);
    }
  });
  document.addEventListener("input", (event) => {
    if (!event.target.matches("[data-fire-volume]")) return;
    try {
      setVolume(Number(event.target.value) / 100);
    } catch (error) {
      reportError(error);
    }
  });
  document.addEventListener("fire-flare", (event) => {
    if (!event.target.matches("[data-campfire]")) return;
    try {
      playFlare();
    } catch (error) {
      reportError(error);
    }
  });
  document.addEventListener("yeti-roar", (event) => {
    if (!event.target.matches("[data-campfire]")) return;
    try {
      playYetiRoar();
    } catch (error) {
      reportError(error);
    }
  });
  document.addEventListener("yeti-roar-stop", (event) => {
    if (!event.target.matches("[data-campfire]")) return;
    try {
      stopYetiRoar();
    } catch (error) {
      reportError(error);
    }
  });
  document.addEventListener("fire-state-change", (event) => {
    if (!event.target.matches("[data-campfire]")) return;
    try {
      extinguished = event.target.classList.contains("fire-extinguished");
      clearTimeout(timer);
      if (extinguished) {
        for (const source of bursts) source.stop();
        bursts.clear();
      } else if (enabled && !pending) {
        crackle();
      }
    } catch (error) {
      reportError(error);
    }
  });
  updateControls();
})();
