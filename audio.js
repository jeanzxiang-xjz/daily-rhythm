/*
 * Daily Rhythm sound engine.
 *
 * One idea: the sound belongs to the day, not to a player.
 *   - Sparkle: sparse, very light music-box / wind-chime notes. No held tone, no
 *     low end, no pulse; silence between notes. The more active the state the
 *     denser and brighter they fall. It reads the same continuous state value as
 *     the glass cells, so the density crosses over while the cells hand over.
 *   - Detent: a dry tick each time the wheel passes a whole hour.
 *   - Chime: a tuned glass note when the wheel enters a new state. Pitch is how
 *     activated the state is, so the day draws an arc: B4 D5 F#5 A5 B5 D6 up to
 *     Stress, then A4 for Burnout and E5 for Calm.
 *   - Press: a soft tick for buttons.
 * Ticks and notes are cut from the source clip (audio/day.mp3 -> glass-sprite.wav,
 * see scripts/build-sprite.py). Nothing loops and nothing plays on its own before
 * the person presses Begin.
 */
(function () {
  // hz: chime pitch. gap: mean seconds between sparkle events. bright: 0..1, where in the scale they fall.
  const STATE_SOUND = [
    { id: "sleep", hz: 493.88, gap: 16, bright: 0.1 },
    { id: "rest", hz: 587.33, gap: 6.5, bright: 0.3 },
    { id: "breathe", hz: 739.99, gap: 4.2, bright: 0.45 },
    { id: "focus", hz: 880.0, gap: 3.4, bright: 0.55 },
    { id: "energy", hz: 987.77, gap: 2.5, bright: 0.8 },
    { id: "stress", hz: 1174.66, gap: 1.9, bright: 1.0 },
    { id: "burnout", hz: 440.0, gap: 13, bright: 0.15 },
    { id: "calm", hz: 659.26, gap: 5.5, bright: 0.3 },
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
        buildGraph();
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
      if (muted || Math.max(speed, smoothSpeed) > SPARKLE_MAX_SPEED || now - lastSparkleAt < SPARKLE_MIN_GAP) return;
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
