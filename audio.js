/*
 * Daily Rhythm sound engine.
 *
 * One idea: the sound belongs to the day, not to a player.
 *   - Bed: a quiet pad tuned to the current state. It follows the same continuous
 *     state value as the glass cells, so it crosses from one state to the next
 *     exactly while the cells hand over.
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
  const STATE_SOUND = [
    { id: "sleep", hz: 493.88, cutoff: 650, level: 0.5, lfoHz: 0.07, lfoDepth: 0.5 },
    { id: "rest", hz: 587.33, cutoff: 850, level: 0.5, lfoHz: 0.1, lfoDepth: 0.4 },
    { id: "breathe", hz: 739.99, cutoff: 1150, level: 0.6, lfoHz: 0.2, lfoDepth: 0.7 },
    { id: "focus", hz: 880.0, cutoff: 1700, level: 0.55, lfoHz: 0.0, lfoDepth: 0.0 },
    { id: "energy", hz: 987.77, cutoff: 2300, level: 0.6, lfoHz: 0.35, lfoDepth: 0.25 },
    { id: "stress", hz: 1174.66, cutoff: 2100, level: 0.65, lfoHz: 1.6, lfoDepth: 0.35 },
    { id: "burnout", hz: 440.0, cutoff: 550, level: 0.5, lfoHz: 0.1, lfoDepth: 0.2 },
    { id: "calm", hz: 659.26, cutoff: 950, level: 0.55, lfoHz: 0.12, lfoDepth: 0.5 },
  ];
  const VOICES = [
    { ratio: 0.25, gain: 0.55 },
    { ratio: 0.5, gain: 0.38 },
    { ratio: 0.75, gain: 0.16 },
  ];
  const PAD_LEVEL = 0.1;
  const MASTER_LEVEL = 0.9;
  const MIN_TICK_GAP = 0.035;
  const MIN_CHIME_GAP = 0.2;

  let ctx = null;
  let master = null;
  let analyser = null;
  let sfxBus = null;
  let pad = null;
  let sprite = null;
  let buffer = null;
  let muted = false;
  let started = false;
  let loading = null;
  let lastBlendAt = -1;
  let lastTickAt = -1;
  let lastChimeAt = -1;
  let lastTickVariant = -1;

  const wrap8 = (n) => ((n % 8) + 8) % 8;
  const hzAt = (kf, key) => {
    const a = Math.floor(kf);
    const w = kf - a;
    const A = STATE_SOUND[wrap8(a)][key];
    const B = STATE_SOUND[wrap8(a + 1)][key];
    return key === "hz" ? A * Math.pow(B / A, w) : A + (B - A) * w;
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

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.4;
    filter.frequency.value = 900;
    const trem = ctx.createGain();
    trem.gain.value = 1;
    const level = ctx.createGain();
    level.gain.value = 0;
    filter.connect(trem);
    trem.connect(level);
    level.connect(master);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.1;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0;
    lfo.connect(lfoDepth);
    lfoDepth.connect(trem.gain);
    lfo.start();

    const oscs = [];
    VOICES.forEach((v) => {
      const g = ctx.createGain();
      g.gain.value = v.gain;
      g.connect(filter);
      [-5, 5].forEach((cents) => {
        const o = ctx.createOscillator();
        o.type = "sine";
        o.detune.value = cents;
        o.frequency.value = 220;
        o.connect(g);
        o.start();
        oscs.push({ o, ratio: v.ratio });
      });
    });
    pad = { filter, trem, level, lfo, lfoDepth, oscs };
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
      if (now - lastBlendAt < 0.04) return;
      lastBlendAt = now;
      const hz = hzAt(kf, "hz");
      const tc = 0.1;
      pad.oscs.forEach(({ o, ratio }) => o.frequency.setTargetAtTime(hz * ratio, now, tc));
      pad.filter.frequency.setTargetAtTime(hzAt(kf, "cutoff"), now, tc);
      pad.level.gain.setTargetAtTime(PAD_LEVEL * hzAt(kf, "level"), now, tc);
      const depth = hzAt(kf, "lfoDepth");
      pad.lfo.frequency.setTargetAtTime(Math.max(0.02, hzAt(kf, "lfoHz")), now, tc);
      pad.lfoDepth.gain.setTargetAtTime(depth * 0.5, now, tc);
      pad.trem.gain.setTargetAtTime(1 - depth * 0.5, now, tc);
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
