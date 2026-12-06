/*
 * Daily Rhythm sound engine.
 *
 * One idea: the sound belongs to the day, not to a player.
 *   - Ambience, one of two background layers (?ambience=chime, the default, or
 *     ?ambience=nature). Both read the same continuous state value as the glass
 *     cells, so they cross over exactly while the cells hand over.
 *       chime: sparse music-box / wind-chime notes in the glass notes' key. No
 *       held tone, no low end, no pulse.
 *   - Detent: a dry tick each time the wheel passes a whole hour.
 *   - Chime: a tuned glass note when the wheel enters a new state. Pitch is how
 *     activated the state is, so the day draws an arc: B4 D5 F#5 A5 B5 D6 up to
 *     Stress, then A4 for Burnout and E5 for Calm.
 *   - Press: a soft tick for buttons.
 * Ticks and notes are cut from the source clip (audio/day.mp3 -> glass-sprite.wav,
 * see scripts/build-sprite.py). Nothing loops and nothing plays on its own before
 * the person presses Begin.
 *       nature: synthesized, no recordings. Soft wind and leaf rustle by day,
 *       sparse birdsong around dawn, crickets in the evening, near silence at
 *       night. High-passed so there is no rumble, low-passed so there is no hiss.
 */
(function () {
  // hz: chime pitch. gap: mean seconds between chime-ambience events. bright: 0..1, where they fall in the scale.
  // wind, leaf: nature levels 0..1. bird, bug: nature events per second.
  const STATE_SOUND = [
    { id: "sleep", hz: 493.88, gap: 16, bright: 0.1, wind: 0.0, leaf: 0.0, bird: 0.0, bug: 0.1 },
    { id: "rest", hz: 587.33, gap: 6.5, bright: 0.3, wind: 0.1, leaf: 0.0, bird: 0.18, bug: 0.03 },
    { id: "breathe", hz: 739.99, gap: 4.2, bright: 0.45, wind: 0.15, leaf: 0.08, bird: 0.42, bug: 0.0 },
    { id: "focus", hz: 880.0, gap: 3.4, bright: 0.55, wind: 0.38, leaf: 0.3, bird: 0.1, bug: 0.0 },
    { id: "energy", hz: 987.77, gap: 2.5, bright: 0.8, wind: 0.42, leaf: 0.38, bird: 0.12, bug: 0.0 },
    { id: "stress", hz: 1174.66, gap: 1.9, bright: 1.0, wind: 0.6, leaf: 0.32, bird: 0.03, bug: 0.0 },
    { id: "burnout", hz: 440.0, gap: 13, bright: 0.15, wind: 0.16, leaf: 0.06, bird: 0.02, bug: 0.3 },
    { id: "calm", hz: 659.26, gap: 5.5, bright: 0.3, wind: 0.06, leaf: 0.0, bird: 0.0, bug: 0.45 },
  ];
  // D major pentatonic (D E F# A B), the key of the glass notes.
  const SCALE = [587.33, 659.26, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0, 1975.53];
  const SPARKLE_MIN_GAP = 0.9;
  const SPARKLE_MAX_SPEED = 0.4;
  const MASTER_LEVEL = 0.9;
  const MIN_TICK_GAP = 0.035;
  const MIN_CHIME_GAP = 0.2;

  let ctx = null;
  let master = null;
  let analyser = null;
  let sfxBus = null;
  let sprite = null;
  let buffer = null;
  let muted = false;
  let started = false;
  let loading = null;
  let lastBlendAt = -1;
  let lastKf = null;
  let smoothSpeed = 0;
  let lastSparkleAt = -10;
  let ambience = new URLSearchParams(typeof location === "undefined" ? "" : location.search).get("ambience") === "nature" ? "nature" : "chime";
  let nature = null;
  let lastLeafAt = -1;
  let lastBirdAt = -10;
  let lastBugAt = -10;
  let lastTickAt = -1;
  let lastChimeAt = -1;
  let lastTickVariant = -1;

  const wrap8 = (n) => ((n % 8) + 8) % 8;
  const hzAt = (kf, key) => {
    const a = Math.floor(kf);
    const w = kf - a;
    const A = STATE_SOUND[wrap8(a)][key];
    const B = STATE_SOUND[wrap8(a + 1)][key];
    if (key === "hz") return A * Math.pow(B / A, w);
    if (key === "gap") return 1 / (1 / A + (1 / B - 1 / A) * w);
    return A + (B - A) * w;
  };

  function buildGraph() {
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    master.connect(comp);
    comp.connect(ctx.destination);
    comp.connect(analyser);

    sfxBus = ctx.createGain();
    sfxBus.connect(master);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.23;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 2600;
    const send = ctx.createGain();
    send.gain.value = 0.22;
    sfxBus.connect(send);
    send.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(master);
  }

  const WIND_GAIN = 0.26;
  const LEAF_GAIN = 0.13;
  const BIRD_LEVEL = 0.065;
  const BUG_LEVEL = 0.03;

  function pinkBuffer(seconds) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        const v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
        b6 = w * 0.115926;
        d[i] = v;
        sum += v * v;
      }
      const k = 0.25 / Math.sqrt(sum / n);
      for (let i = 0; i < n; i++) d[i] *= k;
    }
    return buf;
  }

  function buildNature() {
    const bus = ctx.createGain();
    bus.connect(master);
    const noise = pinkBuffer(8);
    const loop = (offset) => {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.start(0, offset);
      return src;
    };

    const windHp = ctx.createBiquadFilter();
    windHp.type = "highpass";
    windHp.frequency.value = 520;
    windHp.Q.value = 0.55;
    const windHp2 = ctx.createBiquadFilter();
    windHp2.type = "highpass";
    windHp2.frequency.value = 520;
    windHp2.Q.value = 0.55;
    const windLp = ctx.createBiquadFilter();
    windLp.type = "lowpass";
    windLp.frequency.value = 1000;
    windLp.Q.value = 0.3;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    loop(0).connect(windHp);
    windHp.connect(windHp2);
    windHp2.connect(windLp);
    windLp.connect(windGain);
    windGain.connect(bus);
    const gust = [0.071, 0.113].map((hz) => {
      const o = ctx.createOscillator();
      o.frequency.value = hz;
      const g = ctx.createGain();
      g.gain.value = 0;
      o.connect(g);
      g.connect(windGain.gain);
      o.start();
      return g;
    });
    const sway = ctx.createOscillator();
    sway.frequency.value = 0.089;
    const swayDepth = ctx.createGain();
    swayDepth.gain.value = 260;
    sway.connect(swayDepth);
    swayDepth.connect(windLp.frequency);
    sway.start();

    const leafBp = ctx.createBiquadFilter();
    leafBp.type = "bandpass";
    leafBp.frequency.value = 2600;
    leafBp.Q.value = 0.8;
    const leafLp = ctx.createBiquadFilter();
    leafLp.type = "lowpass";
    leafLp.frequency.value = 4200;
    const leafGain = ctx.createGain();
    leafGain.gain.value = 0;
    loop(3.1).connect(leafBp);
    leafBp.connect(leafLp);
    leafLp.connect(leafGain);
    leafGain.connect(bus);

    nature = { bus, windLp, windGain, gust, leafGain };
  }

  function bird(kind, level, when, pan) {
    const out = ctx.createGain();
    out.gain.value = level;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 4600;
    tone.Q.value = 0.3;
    out.connect(tone);
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      tone.connect(p);
      p.connect(sfxBus);
    } else {
      tone.connect(sfxBus);
    }
    const note = (t, f0, f1, dur, amp) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + Math.min(0.02, dur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.03);
    };
    const base = 2100 + Math.random() * 900;
    if (kind === 0) {
      note(when, base, base * 1.32, 0.1, 1);
      note(when + 0.17, base * 1.08, base * 1.4, 0.1, 0.85);
    } else if (kind === 1) {
      note(when, base * 1.45, base * 0.95, 0.3, 1);
    } else if (kind === 2) {
      const n = 5 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        note(when + i * 0.055, base * (i % 2 ? 1.18 : 1), base * (i % 2 ? 1.1 : 1.12), 0.04, 0.8 - i * 0.04);
      }
    } else {
      note(when, base * 0.8, base * 1.12, 0.08, 0.9);
    }
  }

  function cricket(level, when, pan) {
    const out = ctx.createGain();
    out.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 4200;
    const o = ctx.createOscillator();
    o.type = "sine";
    const f = 3000 + Math.random() * 450;
    o.frequency.value = f;
    o.connect(out);
    out.connect(tone);
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      tone.connect(p);
      p.connect(nature.bus);
    } else {
      tone.connect(nature.bus);
    }
    const chirps = 2 + Math.floor(Math.random() * 3);
    let t = when;
    for (let c = 0; c < chirps; c++) {
      for (let i = 0; i < 3; i++) {
        const t0 = t + i * 0.036;
        out.gain.setValueAtTime(0, t0);
        out.gain.linearRampToValueAtTime(level, t0 + 0.008);
        out.gain.linearRampToValueAtTime(0, t0 + 0.026);
      }
      t += 0.3;
    }
    o.start(when);
    o.stop(t + 0.1);
  }

  function updateNature(kf, dt, now, still) {
    const tc = 0.6;
    const wind = hzAt(kf, "wind");
    const leaf = hzAt(kf, "leaf");
    nature.windGain.gain.setTargetAtTime(WIND_GAIN * wind * 0.7, now, tc);
    nature.gust.forEach((g, i) => g.gain.setTargetAtTime(WIND_GAIN * wind * (i ? 0.1 : 0.2), now, tc));
    nature.windLp.frequency.setTargetAtTime(1300 + 1000 * wind, now, tc);
    if (now - lastLeafAt > 0.09) {
      lastLeafAt = now;
      const flutter = 0.12 + 0.88 * Math.pow(Math.random(), 2.4);
      nature.leafGain.gain.setTargetAtTime(LEAF_GAIN * leaf * flutter, now, 0.05);
    }
    if (muted || !still) return;
    const th = Math.min(dt, 0.2);
    const birdRate = hzAt(kf, "bird");
    if (now - lastBirdAt > 1.4 && Math.random() < 1 - Math.exp(-birdRate * th)) {
      lastBirdAt = now;
      const kind = Math.floor(Math.random() * 4);
      bird(kind, BIRD_LEVEL * (0.7 + 0.3 * Math.random()), now + 0.01, (Math.random() * 2 - 1) * 0.6);
    }
    const bugRate = hzAt(kf, "bug");
    if (now - lastBugAt > 0.9 && Math.random() < 1 - Math.exp(-bugRate * th)) {
      lastBugAt = now;
      cricket(BUG_LEVEL * (0.7 + 0.3 * Math.random()), now + 0.01, (Math.random() * 2 - 1) * 0.7);
    }
  }

  async function loadSprite() {
    const [wav, map] = await Promise.all([
      fetch("audio/glass-sprite.wav").then((r) => r.arrayBuffer()),
      fetch("audio/glass-sprite.json").then((r) => r.json()),
    ]);
    buffer = await ctx.decodeAudioData(wav);
    sprite = map;
  }

  function nearestNote(hz) {
    let best = sprite.notes[0];
    for (const n of sprite.notes) {
      if (Math.abs(Math.log(n.hz / hz)) < Math.abs(Math.log(best.hz / hz))) best = n;
    }
    return best;
  }

  function playSlice(slice, { rate = 1, gain = 1, bus = sfxBus } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(bus);
    src.start(ctx.currentTime, slice.start, slice.dur);
  }

  function tine(hz, level, when, pan) {
    const out = ctx.createGain();
    out.gain.value = level;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 4200;
    tone.Q.value = 0.3;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    out.connect(tone);
    if (p) {
      p.pan.value = pan;
      tone.connect(p);
      p.connect(sfxBus);
    } else {
      tone.connect(sfxBus);
    }
    [
      { r: 1, g: 1, d: 0.75 },
      { r: 2, g: 0.28, d: 0.38 },
      { r: 5.4, g: 0.05, d: 0.12 },
    ].forEach((part) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = hz * part.r;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(part.g, when + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, when + part.d);
      o.connect(g);
      g.connect(out);
      o.start(when);
      o.stop(when + part.d + 0.05);
    });
  }

  function sparkle(bright) {
    const now = ctx.currentTime + 0.01;
    const centre = 0.5 + bright * 7.5;
    let i = Math.round(centre + (Math.random() * 2 - 1) * 1.6);
    i = Math.max(0, Math.min(SCALE.length - 1, i));
    const level = 0.04 + 0.035 * bright;
    const pan = (Math.random() * 2 - 1) * 0.5;
    tine(SCALE[i], level, now, pan);
    if (Math.random() < 0.3 + 0.25 * bright) {
      const step = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2));
      const j = Math.max(0, Math.min(SCALE.length - 1, i + step));
      tine(SCALE[j], level * 0.7, now + 0.14 + Math.random() * 0.12, -pan);
    }
  }

  function applyMaster(fade) {
    if (!master) return;
    const target = muted ? 0 : MASTER_LEVEL;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(target, ctx.currentTime, fade);
  }

  const api = {
    async start(options = {}) {
      if (started) {
        if (ctx.state === "suspended") await ctx.resume().catch(() => {});
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC && !options.context) return false;
      try {
        ctx = options.context || new AC({ latencyHint: "interactive" });
        if (options.ambience === "nature" || options.ambience === "chime") ambience = options.ambience;
        buildGraph();
        if (ambience === "nature") buildNature();
        await ctx.resume().catch(() => {});
      } catch {
        return false;
      }
      started = true;
      applyMaster(0.5);
      loading = loadSprite().catch(() => {});
      return true;
    },
    whenReady() {
      return loading || Promise.resolve();
    },
    get started() {
      return started;
    },
    get ambience() {
      return ambience;
    },
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = !!value;
      applyMaster(0.12);
    },
    setBlend(kf) {
      if (!started) return;
      const now = ctx.currentTime;
      const dt = now - lastBlendAt;
      if (dt < 0.04) return;
      lastBlendAt = now;
      let speed = 0;
      if (lastKf !== null && dt < 0.5) {
        let d = (kf - lastKf) % 8;
        if (d > 4) d -= 8;
        if (d < -4) d += 8;
        speed = Math.abs(d) / dt;
      }
      lastKf = kf;
      smoothSpeed += (speed - smoothSpeed) * (1 - Math.exp(-dt / 0.25));
      const still = Math.max(speed, smoothSpeed) <= SPARKLE_MAX_SPEED;
      if (nature) {
        updateNature(kf, dt, now, still);
        return;
      }
      if (muted || !still || now - lastSparkleAt < SPARKLE_MIN_GAP) return;
      const rate = 1 / hzAt(kf, "gap");
      if (Math.random() < 1 - Math.exp(-rate * Math.min(dt, 0.2))) {
        lastSparkleAt = now;
        sparkle(Math.max(0, Math.min(1, hzAt(kf, "bright"))));
      }
    },
    tick(strength = 0.6) {
      if (!started || !sprite || muted) return;
      const now = ctx.currentTime;
      if (now - lastTickAt < MIN_TICK_GAP) return;
      lastTickAt = now;
      let v = Math.floor(Math.random() * sprite.ticks.length);
      if (v === lastTickVariant) v = (v + 1) % sprite.ticks.length;
      lastTickVariant = v;
      playSlice(sprite.ticks[v], {
        rate: 0.96 + Math.random() * 0.08,
        gain: 0.08 + 0.2 * Math.min(1, Math.max(0, strength)),
      });
    },
    chime(stateIndex, strength = 0.8) {
      if (!started || !sprite || muted) return;
      const now = ctx.currentTime;
      if (now - lastChimeAt < MIN_CHIME_GAP) return;
      lastChimeAt = now;
      const hz = STATE_SOUND[wrap8(stateIndex)].hz;
      const note = nearestNote(hz);
      playSlice(note, { rate: hz / note.hz, gain: 0.22 + 0.26 * Math.min(1, Math.max(0, strength)) });
    },
    press() {
      if (!started || !sprite || muted) return;
      playSlice(sprite.ticks[0], { rate: 1.25, gain: 0.16 });
    },
    suspend() {
      if (started && ctx.state === "running") ctx.suspend().catch(() => {});
    },
    resume() {
      if (started && ctx.state === "suspended") ctx.resume().catch(() => {});
    },
    level() {
      if (!analyser) return 0;
      const buf = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      return Math.sqrt(sum / buf.length);
    },
    get context() {
      return ctx;
    },
    get ready() {
      return started && !!sprite;
    },
    STATE_SOUND,
  };
  window.RhythmAudio = api;
})();
