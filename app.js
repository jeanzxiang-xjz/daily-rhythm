/* Daily Rhythm — glass time wheel.
   Geometry is in a 1080×1920 stage. The current hour is pinned
   to the leftmost point of the dial; the wheel turns beneath it. */

const CFG = {
  cx: 1143,
  cy: 1016,
  r: 618,
  petalOut: 613,
  petalIn: 228,
  halfOuter: 22.15,
  halfInner: 18.8,
  petalShift: -0.15,
  labelR: 644,
  tickMajor: 15,
  tickMinor: 7,
  hoursPerSecond: 1 / 1.85,
};

const STATES = [
  { id: "sleep", name: "Sleep", start: 0, end: 3 },
  { id: "rest", name: "Rest", start: 3, end: 6 },
  { id: "breathe", name: "Breathe", start: 6, end: 9 },
  { id: "focus", name: "Focus", start: 9, end: 12 },
  { id: "energy", name: "Energy", start: 12, end: 15 },
  { id: "stress", name: "Stress", start: 15, end: 18 },
  { id: "burnout", name: "Burnout", start: 18, end: 21 },
  { id: "calm", name: "Calm", start: 21, end: 24 },
];

const ICONS = {
  focus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 12c2.1-3.7 5-5.6 8.8-5.6s6.7 1.9 8.8 5.6c-2.1 3.7-5 5.6-8.8 5.6s-6.7-1.9-8.8-5.6z"/><circle cx="12" cy="12" r="2.15" fill="currentColor" stroke="none"/></svg>`,
  energy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-32 12 12)"><path d="M12 20.2S6.4 14.6 7.3 8.4C8.1 4.2 12 2.8 12 2.8s3.9 1.4 4.7 5.6c.9 6.2-4.7 11.8-4.7 11.8z"/><path d="M12 18.4c.15-3.1.9-5.7 2.5-8.2"/></g></svg>`,
  breathe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8h7.6"/><path d="M3 12h12.2a2.15 2.15 0 1 1-2 2.9"/><path d="M5.2 16.1h10.6a2.45 2.45 0 1 1-2.2 3.3"/></svg>`,
  stress: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.4 13.2h5.1l2.1-5.6 3.3 9.2 2.5-3.6h6.2"/></svg>`,
  burnout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(38 12 12)"><rect x="9.15" y="3.1" width="5.7" height="17.8" rx="2.85"/><path d="M9.15 8.15h5.7"/></g></svg>`,
  calm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5.5" r="2.05"/><path d="M7.1 12.2c1.45 1.9 3.05 2.75 4.9 2.75s3.45-.85 4.9-2.75"/><path d="M5.3 16.7c1.9 1.45 4.15 2.05 6.7 2.05s4.8-.6 6.7-2.05"/></svg>`,
  rest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.6 17.4h9.2a3.15 3.15 0 0 0 .35-6.28 4.35 4.35 0 0 0-8.35-1.35 2.85 2.85 0 0 0-1.2 7.63z"/></svg>`,
  sleep: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15.2 4.2a6.7 6.7 0 1 0 4.6 11.2A6.35 6.35 0 0 1 15.2 4.2z"/></svg>`,
};

const params = new URLSearchParams(location.search);
const frozen = params.has("hour") || params.get("still") === "1";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const frame = document.getElementById("frame");
const stage = document.getElementById("stage");
const petalsEl = document.getElementById("petals");
const dial = document.getElementById("dial");
const callout = document.getElementById("callout");
const bigTime = document.getElementById("bigTime");
const sub = document.getElementById("sub");
const sky = document.getElementById("sky");
const bloom = document.getElementById("bloom");
const bloomHot = document.getElementById("bloomHot");
const bed = document.getElementById("bed");
const hint = document.getElementById("hint");

let hour = params.has("hour") ? Number(params.get("hour")) : 10;
if (!Number.isFinite(hour)) hour = 10;
hour = ((hour % 24) + 24) % 24;

let playing = !frozen && !reduced;
let audioOn = false;
let armed = false;
let dragging = false;
let dragY = 0;
let dragHour = 0;

if (frozen || reduced) document.body.classList.add("is-still");

function fit() {
  const s = Math.min(frame.clientWidth / 1080, frame.clientHeight / 1920);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener("resize", fit);
fit();

function pad(n) {
  return String(n).padStart(2, "0");
}
function wrapHour(h) {
  return ((h % 24) + 24) % 24;
}
function angDist(a, b) {
  let d = Math.abs(a - b) % 24;
  if (d > 12) d = 24 - d;
  return d;
}
/** Math degrees: 0 east, 90 north, 180 west. Current hour sits at 180. */
function screenDeg(h, current) {
  return 180 - (h - current) * 15;
}
function polar(deg, radius) {
  const a = (deg * Math.PI) / 180;
  return [CFG.cx + Math.cos(a) * radius, CFG.cy - Math.sin(a) * radius];
}
function stateAt(h) {
  const x = wrapHour(h);
  return STATES.find((s) => x >= s.start && x < s.end) || STATES[0];
}
function rangeText(state) {
  return `${pad(state.start)}-${pad(state.end % 24)}`;
}

function lerp(a, b, t) { return a + (b - a) * t; }

/** Fatter shield: broad outer arc against the ring, blunt inner cap. */
function petalPoints(midDeg) {
  const rOut = CFG.petalOut;
  const rIn = CFG.petalIn;
  const halfO = CFG.halfOuter;
  const halfI = CFG.halfInner;
  const fillet = 64;
  const deltaO = (fillet / rOut) * (180 / Math.PI);
  const deltaI = (fillet / rIn) * (180 / Math.PI) * 0.9;
  const pts = [];
  const arcN = 14;
  const cornerN = 7;

  function pushArc(a0, a1, radius, n) {
    for (let i = 0; i <= n; i++) pts.push(polar(a0 + (a1 - a0) * (i / n), radius));
  }
  function pushQuad(p0, c, p2, n) {
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      const u = 1 - t;
      pts.push([
        u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0],
        u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1],
      ]);
    }
  }

  const o0 = midDeg - halfO + deltaO;
  const o1 = midDeg + halfO - deltaO;
  const i0 = midDeg - halfI + deltaI;
  const i1 = midDeg + halfI - deltaI;
  pushArc(o0, o1, rOut, arcN);

  const sideOutR = polar(midDeg + halfO, rOut);
  const sideInR = polar(midDeg + halfI, rIn);
  const bowR = polar(midDeg + (halfO + halfI) / 2 + 0.35, (rOut + rIn) / 2);
  pushQuad(pts[pts.length - 1], sideOutR, bowR, cornerN);
  pts.push(bowR);
  pushQuad(bowR, sideInR, polar(i1, rIn), cornerN);

  pushArc(i1, i0, rIn, arcN);

  const sideOutL = polar(midDeg - halfO, rOut);
  const sideInL = polar(midDeg - halfI, rIn);
  const bowL = polar(midDeg - (halfO + halfI) / 2 - 0.35, (rOut + rIn) / 2);
  pushQuad(pts[pts.length - 1], sideInL, bowL, cornerN);
  pts.push(bowL);
  pushQuad(bowL, sideOutL, polar(o0, rOut), cornerN);
  return pts;
}

function glassPaint(deg, s, bloomXY) {
  const north = Math.sin((deg * Math.PI) / 180);
  const warm = [214, 104, 90];
  const cool = [168, 204, 222];
  const t = Math.max(0, Math.min(1, north * 0.58 + 0.38));
  let rgb = warm.map((c, i) => c * t + cool[i] * (1 - t));
  const pull = 0.04 + s * 0.2;
  const peachLift = [255, 178, 158];
  rgb = rgb.map((c, i) => c + (255 - c) * pull + (peachLift[i] - c) * s * 0.45);
  const alpha = 0.4 + s * 0.26;
  const hi = 0.1 + s * 0.16;
  const body = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c))));
  const peach = (0.12 + s * 0.5).toFixed(3);
  const [bx, by] = bloomXY;
  return `radial-gradient(240px 200px at ${bx.toFixed(0)}px ${by.toFixed(0)}px, rgba(255,196,174,${peach}) 0%, rgba(255,186,164,${(s * 0.22).toFixed(3)}) 42%, transparent 72%),
    linear-gradient(206deg, rgba(255,255,255,${hi.toFixed(3)}) 0%, rgba(${body.join(",")},${alpha.toFixed(3)}) 38%, rgba(${body.map((c) => Math.round(c * 0.9)).join(",")},${(alpha * 0.88).toFixed(3)}) 100%)`;
}

function strengthFor(mid, current) {
  const d = angDist(mid, current);
  const t = Math.min(d / 2.35, 1);
  const s = 1 - t;
  return 0.07 + 0.93 * s * s;
}

const NS = "http://www.w3.org/2000/svg";
function svgEl(name, attrs) {
  const el = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

const ringSoft = svgEl("circle", {
  fill: "none",
  stroke: "white",
  "stroke-width": "14",
  opacity: "0.22",
});
const ring = svgEl("circle", {
  fill: "none",
  stroke: "white",
  "stroke-width": "1.4",
  opacity: "0.82",
});
const tickLayer = svgEl("g", {});
const labelLayer = svgEl("g", {});
const edgeLayer = svgEl("g", {});
const glow = svgEl("filter", { id: "rim", x: "-40%", y: "-40%", width: "180%", height: "180%" });
glow.append(svgEl("feGaussianBlur", { stdDeviation: "0.35" }));
const seamBlur = svgEl("filter", { id: "seam", x: "-80%", y: "-80%", width: "260%", height: "260%" });
seamBlur.append(svgEl("feGaussianBlur", { stdDeviation: "3.2" }));
const defs = svgEl("defs", {});
defs.append(glow, seamBlur);
dial.append(defs, edgeLayer, ringSoft, ring, tickLayer, labelLayer);

const tickEls = [];
for (let i = 0; i < 96; i++) {
  const major = i % 4 === 0;
  const el = svgEl("line", {
    stroke: "white",
    "stroke-linecap": "round",
    "stroke-width": major ? "1.7" : "1.15",
  });
  tickLayer.append(el);
  tickEls.push(el);
}
const labelEls = [];
for (let h = 0; h < 24; h++) {
  const el = svgEl("text", {
    fill: "white",
    "font-family": "Outfit, sans-serif",
    "font-size": "19",
    "font-weight": "500",
    "text-anchor": "middle",
    "dominant-baseline": "middle",
  });
  el.textContent = `${pad(h)}:00`;
  labelLayer.append(el);
  labelEls.push(el);
}
const seamEls = STATES.map(() => {
  const el = svgEl("polygon", {
    fill: "none",
    stroke: "white",
    "stroke-linejoin": "round",
    "stroke-linecap": "round",
    filter: "url(#seam)",
  });
  edgeLayer.append(el);
  return el;
});
const edgeEls = STATES.map(() => {
  const el = svgEl("polygon", {
    fill: "none",
    stroke: "white",
    "stroke-linejoin": "round",
    "stroke-linecap": "round",
  });
  edgeLayer.append(el);
  return el;
});

const spillsEl = document.getElementById("spills");
const veil = document.getElementById("veil");
const petalEls = STATES.map((state) => {
  const petal = document.createElement("div");
  petal.className = "petal";
  const mark = document.createElement("div");
  mark.className = "mark";
  mark.innerHTML = `${ICONS[state.id]}<div class="name">${state.name}</div>`;
  petal.append(mark);
  petalsEl.append(petal);
  const spill = document.createElement("div");
  spill.className = "spill";
  spillsEl.append(spill);
  return { state, petal, mark, spill };
});

function placeCallout() {
  const left = CFG.cx - CFG.r;
  callout.style.left = "0px";
  callout.style.top = `${CFG.cy}px`;
  callout.style.width = `${left - 2}px`;
  callout.style.transform = "translateY(calc(-50% - 22px))";
  bloom.style.left = `${left + 70}px`;
  bloom.style.top = `${CFG.cy}px`;
  bloomHot.style.left = `${left + 120}px`;
  bloomHot.style.top = `${CFG.cy - 6}px`;
  const veilR = CFG.r - 8;
  veil.style.left = `${CFG.cx - veilR}px`;
  veil.style.top = `${CFG.cy - veilR}px`;
  veil.style.width = `${veilR * 2}px`;
  veil.style.height = `${veilR * 2}px`;
  ring.setAttribute("cx", CFG.cx);
  ring.setAttribute("cy", CFG.cy);
  ring.setAttribute("r", CFG.r);
  ringSoft.setAttribute("cx", CFG.cx);
  ringSoft.setAttribute("cy", CFG.cy);
  ringSoft.setAttribute("r", CFG.r);
}
placeCallout();

function dialOpacity(delta) {
  const d = angDist(delta, 0);
  if (d < 0.42) return 0;
  if (d < 2.4) return 0.94 - d * 0.06;
  return Math.max(0, 0.62 * Math.exp(-((d - 1.2) * (d - 1.2)) / 12));
}
function tickOpacity(delta, major) {
  const d = angDist(delta, 0);
  const x = Math.min(d / 7.4, 1);
  const base = major ? 0.78 : 0.42;
  return base * (1 - x * 0.82);
}
function labelRot(screen) {
  let rot = 90 - screen;
  const a = (screen * Math.PI) / 180;
  if (-Math.sin(a) > 0.04) rot += 180;
  while (rot > 180) rot -= 360;
  while (rot < -180) rot += 360;
  const mag = Math.abs(rot);
  if (mag > 46) rot = Math.sign(rot) * (46 + (mag - 46) * 0.62);
  return rot;
}

const PALETTES = [
  { h: 2, mist: "rgba(110,150,190,0.32)", warm: "rgba(64,34,40,0.45)", top: "#1c222c", mid: "#314058", low: "#16344e" },
  { h: 8, mist: "rgba(140,188,220,0.5)", warm: "rgba(150,64,50,0.78)", top: "#3a201c", mid: "#4a403c", low: "#1a4464" },
  { h: 10.5, mist: "rgba(140,188,220,0.5)", warm: "rgba(156,68,52,0.8)", top: "#3a201c", mid: "#4c403c", low: "#1a4464" },
  { h: 15, mist: "rgba(118,166,200,0.4)", warm: "rgba(110,48,38,0.7)", top: "#2c1612", mid: "#4a403c", low: "#153248" },
  { h: 18.5, mist: "rgba(110,158,196,0.38)", warm: "rgba(120,46,38,0.66)", top: "#2a1412", mid: "#46362f", low: "#143044" },
  { h: 22, mist: "rgba(100,140,184,0.3)", warm: "rgba(80,36,44,0.5)", top: "#201820", mid: "#38344a", low: "#14304c" },
];

function mixHex(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(lerp(v, pb[i], t)));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
function paletteAt(h) {
  const x = wrapHour(h);
  let i = 0;
  for (; i < PALETTES.length - 1; i++) {
    if (x >= PALETTES[i].h && x <= PALETTES[i + 1].h) break;
  }
  if (x < PALETTES[0].h || x > PALETTES[PALETTES.length - 1].h) {
    return PALETTES[0];
  }
  const a = PALETTES[i];
  const b = PALETTES[Math.min(i + 1, PALETTES.length - 1)];
  const t = a === b ? 0 : (x - a.h) / (b.h - a.h);
  return {
    mist: a.mist,
    warm: a.warm,
    top: mixHex(a.top, b.top, t),
    mid: mixHex(a.mid, b.mid, t),
    low: mixHex(a.low, b.low, t),
    bloom: a.bloom,
  };
}

function render(current) {
  const shown = Math.floor(wrapHour(current) + 1e-6) % 24;
  const state = stateAt(current);
  bigTime.textContent = `${pad(shown)}:00`;
  sub.textContent = `${pad(shown)}:00 · ${state.name} · ${rangeText(state)}`;

  const pal = paletteAt(current);
  sky.style.background = `
    linear-gradient(180deg, transparent 72%, rgba(8,24,42,0.38) 100%),
    linear-gradient(90deg, #375673 0%, rgba(55,86,115,0.35) 30%, transparent 56%),
    radial-gradient(62% 42% at 30% 78%, ${pal.mist}, transparent 66%),
    radial-gradient(78% 56% at 102% -2%, ${pal.warm}, transparent 52%),
    linear-gradient(200deg, ${pal.top} 0%, ${pal.mid} 40%, ${pal.low} 100%)`;

  for (let i = 0; i < 96; i++) {
    const h = i / 4;
    const major = i % 4 === 0;
    const deg = screenDeg(h, current);
    const inner = CFG.r - (major ? 2 : 1);
    const outer = CFG.r + (major ? CFG.tickMajor : CFG.tickMinor);
    const [x1, y1] = polar(deg, inner);
    const [x2, y2] = polar(deg, outer);
    const el = tickEls[i];
    el.setAttribute("x1", x1.toFixed(2));
    el.setAttribute("y1", y1.toFixed(2));
    el.setAttribute("x2", x2.toFixed(2));
    el.setAttribute("y2", y2.toFixed(2));
    el.setAttribute("opacity", tickOpacity(h - current, major).toFixed(3));
  }

  labelEls.forEach((el, h) => {
    const deg = screenDeg(h, current);
    const [x, y] = polar(deg, CFG.labelR);
    const op = dialOpacity(h - current);
    el.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${labelRot(deg).toFixed(2)})`);
    el.setAttribute("opacity", op.toFixed(3));
  });

  const order = petalEls
    .map((entry, index) => {
      const mid = (entry.state.start + entry.state.end) / 2 + CFG.petalShift;
      return { entry, index, mid, s: strengthFor(mid, current) };
    })
    .sort((a, b) => a.s - b.s);

  order.forEach(({ entry, index, mid, s }, draw) => {
    const deg = screenDeg(mid, current);
    const pts = petalPoints(deg);
    const poly = pts.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",");
    entry.petal.style.clipPath = `polygon(${poly})`;
    entry.petal.style.zIndex = String(draw + 1);
    const bloomR = CFG.petalIn + (CFG.petalOut - CFG.petalIn) * 0.72;
    const bloomAt = polar(deg, bloomR);
    entry.petal.style.background = glassPaint(deg, s, bloomAt);
    const blur = 14 + s * 10;
    entry.petal.style.backdropFilter = `blur(${blur.toFixed(1)}px) saturate(${(1.15 + s * 0.45).toFixed(2)})`;
    entry.petal.style.webkitBackdropFilter = entry.petal.style.backdropFilter;

    const labelR = CFG.petalIn + (CFG.petalOut - CFG.petalIn) * 0.58;
    const [lx, ly] = polar(deg, labelR);
    entry.mark.style.left = `${lx}px`;
    entry.mark.style.top = `${ly}px`;
    entry.mark.style.opacity = (0.55 + s * 0.45).toFixed(3);

    const north = Math.sin((deg * Math.PI) / 180);
    const spillSize = 220 + s * 460;
    entry.spill.style.left = `${lx}px`;
    entry.spill.style.top = `${ly}px`;
    entry.spill.style.width = `${spillSize}px`;
    entry.spill.style.height = `${spillSize * 0.9}px`;
    entry.spill.style.opacity = (0.22 + s * 0.78).toFixed(3);
    const glow = s > 0.55
      ? "255, 176, 150"
      : north > 0.05
        ? "255, 146, 124"
        : "176, 210, 226";
    entry.spill.style.background = `radial-gradient(circle, rgba(${glow},0.72) 0%, rgba(${glow},0.22) 46%, transparent 72%)`;
    entry.spill.classList.toggle("hot", s > 0.72);

    const pointStr = pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    const seam = seamEls[index];
    seam.setAttribute("points", pointStr);
    seam.setAttribute("stroke-width", s > 0.55 ? "14" : "9");
    seam.setAttribute("opacity", (0.18 + s * 0.28).toFixed(3));
    const edge = edgeEls[index];
    edge.setAttribute("points", pointStr);
    edge.setAttribute("stroke-width", s > 0.55 ? "0.85" : "0.6");
    edge.setAttribute("opacity", (0.62 + s * 0.34).toFixed(3));
    edge.setAttribute("filter", "url(#rim)");
  });
}

let last = performance.now();
function frameLoop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (playing && !dragging) hour = wrapHour(hour + dt * CFG.hoursPerSecond);
  render(hour);
  requestAnimationFrame(frameLoop);
}
function markReady() {
  render(hour);
  document.body.dataset.ready = "1";
}
if (frozen) {
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(markReady);
  } else {
    markReady();
  }
} else {
  markReady();
  requestAnimationFrame(frameLoop);
}

function stageScale() {
  return frame.getBoundingClientRect().width / 1080;
}

async function enableAudio() {
  if (audioOn) return;
  try {
    await bed.play();
    audioOn = true;
    armed = true;
    if (hint) hint.textContent = playing ? "Sound on · click to pause · drag to scrub" : "Paused · click to play";
  } catch {
    if (hint) hint.textContent = "Click to start sound";
  }
}

frame.addEventListener("pointerdown", (e) => {
  dragging = true;
  dragY = e.clientY;
  dragHour = hour;
  frame.classList.add("is-drag");
  frame.setPointerCapture(e.pointerId);
  enableAudio();
});
frame.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const dy = e.clientY - dragY;
  if (Math.abs(dy) > 4) playing = false;
  const pxPerHour = 150 * stageScale();
  hour = wrapHour(dragHour + dy / pxPerHour);
});
frame.addEventListener("pointerup", (e) => {
  const dy = Math.abs(e.clientY - dragY);
  dragging = false;
  frame.classList.remove("is-drag");
  if (dy < 6 && armed) {
    playing = !playing;
    if (hint) hint.textContent = playing ? "Playing · click to pause · drag to scrub" : "Paused · click to play";
  }
});
frame.addEventListener("pointercancel", () => {
  dragging = false;
  frame.classList.remove("is-drag");
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    playing = !playing;
    enableAudio();
  } else if (e.code === "ArrowDown" || e.code === "ArrowRight") {
    hour = wrapHour(hour + 0.25);
  } else if (e.code === "ArrowUp" || e.code === "ArrowLeft") {
    hour = wrapHour(hour - 0.25);
  }
});

bed.volume = 0.9;
if (!frozen) enableAudio();
