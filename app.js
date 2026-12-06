/* Daily Rhythm: glass time wheel.
   Geometry lives in a 1080x1920 stage. The current hour is pinned to the
   leftmost point of the ring (180deg); the dial and cells turn beneath it.
   Ring, tick, label and cell geometry were fitted to the reference frames
   (see artifacts/REPORT.md for the measurements). */

const CFG = {
  cx: 1062.5,
  cy: 959.7,
  r: 512.4,
  labelR: 610,
  dIn: 124,
  dOut: 366,
  dOutActive: 381.5,
  sideDeg: 21.9,
  gap: 4.5,
  filletIn: 28,
  filletOut: 76,
  bulgeSide: 4,
  bulgeOut: 9,
  bulgeOutActive: 3.5,
  bulgeOutFar: 17,
  dOutUpperFar: 9,
  seamGain: 1, seamWidth: 6, seamR0: 118, seamR1: 215,
  seamStops: [[0, 0], [0.14, 0.7], [0.5, 0.6], [1, 0]],
  upperLowerOutRadius: 1,
  growUpperMIn: 0,
  growUpperMOut: 11,
  growUpperIn: 4.5,
  growUpperOut: 9,
  bulgeOutUpper: 8,
  growLowerIn: 2,
  growLowerOut: 11,
  bulgeIn: 2,
  cornerK: 0.5,
  cornerKIn: 0.5,
  bulgeSkew: 0.45,
  radiusSkew: 0.04,
  coreGain: 0,
  rimAxis: [[0, 0.6], [0.45, 0.95], [1, 1]],
  rimReachUpper: 30, rimUpperG: 196, rimUpperB: 178,
  rimAxisUpper: [[0, 0.03], [0.7, 0.06], [0.88, 0.4], [1, 1]],
  sheenGain: 1,
  sheenBands: [[0, 0, "rgb(255,244,240)"], [0.2, 0, "rgb(255,244,240)"], [0.32, 0.1, "rgb(255,244,240)"], [0.44, 0, "rgb(255,244,240)"], [0.6, 0.07, "rgb(150,70,66)"], [0.74, 0, "rgb(150,70,66)"], [1, 0, "rgb(255,244,240)"]],
  growActiveOut: 5,
  upperOutScale: 1.0,
  cornerKUpperOut: 0.36,
  hubGain: 0,
  liftR: 72, liftD: 225, liftT: 28, liftGain: 0.28,
  edgeFarLower: 0.95,
  hubStopsBase: [[0, 0.5], [0.45, 0.18], [1, 0]],
  hubMidUpper: { gain: 0.7, stops: [[0, 0.5], [0.45, 0.18], [1, 0]] },
  hubMidLower: { gain: 0.3, stops: [[0.3, 0.5], [0.55, 0.38], [1, 0]] },
  rimWide: 0.68,
  rimReach: 34,
  rimReachFar: 24,
  rimFarUpper: 0.5,
  rimFarLower: 0.06,
  lipActive: 0.32,
  lipFar: 0.05,
  lipLower: 0.08,
  coolGain: 1,
  coolHubGain: 1,
  kissGain: 0.25,
  haloGain: 0.4,
  haloR: 356,
  ringOuterGain: 0.2,
  ringOuterOffset: 5,
  ringOuterWidth: 16,
  spillGain: 0.15,
  shadeGain: 0.48,
  markD: 268,
  turnShift: 0.03,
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
  focus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 12c2.1-3.7 5-5.6 8.8-5.6s6.7 1.9 8.8 5.6c-2.1 3.7-5 5.6-8.8 5.6s-6.7-1.9-8.8-5.6z"/><circle cx="12" cy="12" r="2.15" fill="currentColor" stroke="none"/></svg>`,
  energy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-32 12 12)"><path d="M12 20.2S6.4 14.6 7.3 8.4C8.1 4.2 12 2.8 12 2.8s3.9 1.4 4.7 5.6c.9 6.2-4.7 11.8-4.7 11.8z"/><path d="M12 18.4c.15-3.1.9-5.7 2.5-8.2"/></g></svg>`,
  breathe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8h7.6"/><path d="M3 12h12.2a2.15 2.15 0 1 1-2 2.9"/><path d="M5.2 16.1h10.6a2.45 2.45 0 1 1-2.2 3.3"/></svg>`,
  stress: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M2.4 13.2h5.1l2.1-5.6 3.3 9.2 2.5-3.6h6.2"/></svg>`,
  burnout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-40 12 12)"><rect x="3.4" y="7.6" width="17.2" height="8.8" rx="4.4"/><path d="M12 7.6v8.8"/></g></svg>`,
  calm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.6" r="1.7"/><path d="M12 8.2v4.6"/><path d="M6.2 15.6c1.7-1.9 3.6-2.8 5.8-2.8s4.1.9 5.8 2.8"/><path d="M4.6 18.4c2.1 1.5 4.7 2.2 7.4 2.2s5.3-.7 7.4-2.2"/></svg>`,
  rest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M7.6 17.4h9.2a3.15 3.15 0 0 0 .35-6.28 4.35 4.35 0 0 0-8.35-1.35 2.85 2.85 0 0 0-1.2 7.63z"/></svg>`,
  sleep: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M15.2 4.2a6.7 6.7 0 1 0 4.6 11.2A6.35 6.35 0 0 1 15.2 4.2z"/></svg>`,
};


const params = new URLSearchParams(location.search);
const frozen = params.has("hour") || params.get("still") === "1";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const frame = document.getElementById("frame");
const stage = document.getElementById("stage");
const marksEl = document.getElementById("marks");
const dial = document.getElementById("dial");
const sub = document.getElementById("sub");
const skyCanvas = document.getElementById("sky");

let hour = params.has("hour") ? Number(params.get("hour")) : frozen ? 10 : 0;
if (!Number.isFinite(hour)) hour = 10;
hour = ((hour % 24) + 24) % 24;

if (frozen || reduced) document.body.classList.add("is-still");
if (frozen) document.body.classList.add("is-frozen");

/* On-screen scale of the 1080×1920 stage. Cached so a drag does not
   call getBoundingClientRect on every pointermove. */
let viewScale = 1;
function fit() {
  const raw = Math.min(frame.clientWidth / 1080, frame.clientHeight / 1920);
  viewScale = raw > 0 ? raw : 1;
  stage.style.transform = `translate(-50%, -50%) scale(${viewScale})`;
}
window.addEventListener("resize", fit);
fit();

function pad(n) {
  return String(n).padStart(2, "0");
}
function wrapHour(h) {
  return ((h % 24) + 24) % 24;
}
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function smooth(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
/** Signed hour offset in (-12, 12]. */
function hourDelta(h, current) {
  let d = (h - current) % 24;
  if (d > 12) d -= 24;
  if (d <= -12) d += 24;
  return d;
}
/** Signed index offset on the 8-state ring, in [-4, 4). */
function ringDelta(i, kf) {
  let d = (i - kf) % 8;
  if (d >= 4) d -= 8;
  if (d < -4) d += 8;
  return d;
}
function stateAt(h) {
  const x = wrapHour(h);
  return STATES.find((s) => x >= s.start && x < s.end) || STATES[0];
}
function rangeText(state) {
  return `${pad(state.start)}–${pad(state.end % 24)}`;
}

/** Math degrees: 0 east, 90 north, 180 west. Current hour sits at 180. */
function polar(deg, radius) {
  const a = (deg * Math.PI) / 180;
  return [CFG.cx + Math.cos(a) * radius, CFG.cy - Math.sin(a) * radius];
}

/* ---------- Background: mesh gradient plus the frosted disc ---------- */

function meshAt(x, y) {
  const gx = clamp((x - BG.x0) / BG.dx, 0, BG.mesh[0].length - 1.001);
  const gy = clamp((y - BG.y0) / BG.dy, 0, BG.mesh.length - 1.001);
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const out = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const top = lerp(BG.mesh[iy][ix][c], BG.mesh[iy][ix + 1][c], fx);
    const bot = lerp(BG.mesh[iy + 1][ix][c], BG.mesh[iy + 1][ix + 1][c], fx);
    out[c] = lerp(top, bot, fy);
  }
  return out;
}

function discAt(x, y) {
  const dx = x - CFG.cx;
  const dy = CFG.cy - y;
  const d = Math.hypot(dx, dy);
  let theta = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (theta < 0) theta += 360;
  theta = clamp(theta, 90, 270);
  const ti = clamp((theta - DISC.from) / DISC.step, 0, DISC.col.length - 1.001);
  const t0 = Math.floor(ti);
  const tf = ti - t0;
  const D = DISC.d;
  let di = 0;
  while (di < D.length - 2 && d > D[di + 1]) di++;
  const df = clamp((d - D[di]) / (D[di + 1] - D[di]), 0, 1);
  const pick = (row) => row[di].map((v, c) => lerp(v, row[di + 1][c], df));
  const a = pick(DISC.col[t0]);
  const b = pick(DISC.col[t0 + 1]);
  return a.map((v, c) => lerp(v, b[c], tf));
}

function paintSky() {
  const W = 270;
  const H = 480;
  skyCanvas.width = W;
  skyCanvas.height = H;
  const g = skyCanvas.getContext("2d");
  const img = g.createImageData(W, H);
  const k = 1080 / W;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) * k;
      const y = (j + 0.5) * k;
      const r = Math.hypot(x - CFG.cx, y - CFG.cy);
      const out = meshAt(x, y);
      const w = 1 - smooth((r - (CFG.r - 3)) / 12);
      let col = out;
      if (w > 0) {
        const inside = discAt(x, y);
        col = out.map((v, c) => lerp(v, inside[c], w));
      }
      const p = (j * W + i) * 4;
      img.data[p] = col[0];
      img.data[p + 1] = col[1];
      img.data[p + 2] = col[2];
      img.data[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
paintSky();

function gaussAt(b, x, y) {
  const c = Math.cos(b.rot);
  const s = Math.sin(b.rot);
  const u = ((x - b.x) * c + (y - b.y) * s) / b.sx;
  const v = (-(x - b.x) * s + (y - b.y) * c) / b.sy;
  return Math.exp(-0.5 * Math.pow(u * u + v * v, b.q / 2));
}
function bloomAt(b, x, y) {
  const r = Math.hypot(x - CFG.cx, y - CFG.cy);
  if (r <= CFG.r) return 0;
  let theta = (Math.atan2(CFG.cy - y, x - CFG.cx) * 180) / Math.PI;
  if (theta < 0) theta += 360;
  const d = ((((theta - b.deg) % 360) + 540) % 360) - 180;
  return Math.exp(-0.5 * (d / b.spread) ** 2) * Math.exp(-(r - CFG.r) / b.reach);
}
function paintLight(canvas, blobs, bloom) {
  const W = 270;
  const H = 480;
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const img = g.createImageData(W, H);
  const k = 1080 / W;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) * k;
      const y = (j + 0.5) * k;
      const r = Math.hypot(x - CFG.cx, y - CFG.cy);
      const outside = smooth((r - (CFG.r - 3)) / 12);
      let R = 0;
      let G = 0;
      let B = 0;
      if (outside > 0) {
        for (const b of blobs) {
          const a = gaussAt(b, x, y);
          R += a * b.rgb[0];
          G += a * b.rgb[1];
          B += a * b.rgb[2];
        }
        if (bloom) {
          const a = bloomAt(bloom, x, y);
          R += a * bloom.rgb[0];
          G += a * bloom.rgb[1];
          B += a * bloom.rgb[2];
        }
      }
      const p = (j * W + i) * 4;
      img.data[p] = clamp(R * outside, 0, 255);
      img.data[p + 1] = clamp(G * outside, 0, 255);
      img.data[p + 2] = clamp(B * outside, 0, 255);
      img.data[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
paintLight(document.getElementById("shaft"), LAYERS.shaft, null);
paintLight(document.getElementById("fog"), LAYERS.fog, LAYERS.bloom);

/* Authored edges: a warm shaft hugging the ring with a crisp lower edge, and a cloud-bank edge in the lower-left fog. */
const EDGES = {
  hug: { rgb: [22, 5, 1], reach: 40, rise0: -3, rise1: 6.5, fall0: 10, fall1: 31 },
  sat: { rgb: [212, 100, 84], alpha: 0.24, reach: 70, rise0: -0.5, rise1: 6.5, fall0: 10.5, fall1: 26 },
  volume: { y0: 1150, y1: 1720, x1: 700, sx: 120, sy: 45, alpha: 0.05, light: [255, 226, 214], dark: [26, 36, 60] },
  mottle: { y0: 1180, y1: 1620, sx: 120, sy: 30, amp: 2.4 },
  streaks: [
    { x: 375, y: 1436, x2: 531, y2: 1373, amp: 4, below: 6, above: 45 },
    { x: 234, y: 1334, x2: 390, y2: 1256, amp: 3, below: 8, above: 50 },
    { x: 469, y: 1272, x2: 578, y2: 1209, amp: 3.5, below: 6, above: 40 },
    { x: 94, y: 1490, x2: 281, y2: 1436, amp: 2.5, below: 9, above: 55 },
    { x: 359, y: 1569, x2: 516, y2: 1514, amp: 2.5, below: 8, above: 55 },
  ],
};
function hash2(i, j) {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function vnoise(x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = smooth(x - i);
  const fy = smooth(y - j);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), fx), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), fx), fy);
}

function paintEdges(canvas) {
  const W = 540;
  const H = 960;
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const img = g.createImageData(W, H);
  const k = 1080 / W;
  const hug = EDGES.hug;
  const lines = EDGES.streaks.map((st) => {
    const len = Math.hypot(st.x2 - st.x, st.y2 - st.y);
    return { ...st, len, ux: (st.x2 - st.x) / len, uy: (st.y2 - st.y) / len };
  });
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) * k;
      const y = (j + 0.5) * k;
      const r = Math.hypot(x - CFG.cx, y - CFG.cy);
      const outside = smooth((r - (CFG.r - 3)) / 12);
      let R = 0;
      let G = 0;
      let B = 0;
      if (outside > 0) {
        let theta = (Math.atan2(CFG.cy - y, x - CFG.cx) * 180) / Math.PI;
        if (theta < 0) theta += 360;
        const phi = theta - 180;
        if (Math.abs(phi) < 45) {
          const along = smooth((phi - hug.rise0) / (hug.rise1 - hug.rise0)) * (1 - smooth((phi - hug.fall0) / (hug.fall1 - hug.fall0)));
          const w = along * Math.exp(-(r - CFG.r) / hug.reach);
          R += w * hug.rgb[0];
          G += w * hug.rgb[1];
          B += w * hug.rgb[2];
        }
        for (const st of lines) {
          const dx = x - st.x;
          const dy = y - st.y;
          const u = dx * st.ux + dy * st.uy;
          if (u < -10 || u > st.len + 10) continue;
          const t = -dx * st.uy + dy * st.ux;
          const side = st.ux > 0 ? t : -t;
          const across = side > 0 ? 1 - smooth(side / st.below) : Math.exp(side / st.above);
          const ends = smooth(u / 45) * smooth((st.len - u) / 45);
          const broken = smooth((vnoise(x / 48 + st.x * 0.01, y / 34) - 0.3) / 0.4);
          const w = across * ends * st.amp * (0.25 + 0.75 * broken);
          R += w;
          G += w * 0.55;
          B += w * 0.55;
        }
      }
      if (outside > 0 && EDGES.mottle) {
        const m = EDGES.mottle;
        const band = smooth((y - m.y0) / 90) * (1 - smooth((y - m.y1) / 120)) * Math.exp(-Math.max(0, x - 360) / 120);
        const xr = x * 0.94 + y * 0.34;
        const yr = -x * 0.34 + y * 0.94;
        const n = vnoise(xr / m.sx + 3.1, yr / m.sy + 1.7) * 0.65 + vnoise(xr / (m.sx * 0.45) + 9.2, yr / (m.sy * 0.45) + 4.4) * 0.35;
        const w = band * m.amp * smooth((n - 0.42) / 0.36);
        R += w;
        G += w * 0.55;
        B += w * 0.55;
      }
      const p = (j * W + i) * 4;
      img.data[p] = clamp(R * outside, 0, 255);
      img.data[p + 1] = clamp(G * outside, 0, 255);
      img.data[p + 2] = clamp(B * outside, 0, 255);
      img.data[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
paintEdges(document.getElementById("edges"));

function paintTone(canvas) {
  const W = 270;
  const H = 480;
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const img = g.createImageData(W, H);
  const k = 1080 / W;
  const sat = EDGES.sat;
  const vol = EDGES.volume;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) * k;
      const y = (j + 0.5) * k;
      const r = Math.hypot(x - CFG.cx, y - CFG.cy);
      let a = 0;
      if (r > CFG.r) {
        let theta = (Math.atan2(CFG.cy - y, x - CFG.cx) * 180) / Math.PI;
        if (theta < 0) theta += 360;
        const phi = theta - 180;
        if (Math.abs(phi) < 45) {
          const along = smooth((phi - sat.rise0) / (sat.rise1 - sat.rise0)) * (1 - smooth((phi - sat.fall0) / (sat.fall1 - sat.fall0)));
          a = sat.alpha * along * Math.exp(-(r - CFG.r) / sat.reach) * smooth((r - (CFG.r - 3)) / 12);
        }
      }
      let col = sat.rgb;
      if (a < 0.002 && vol && r > CFG.r + 10) {
        const band = smooth((y - vol.y0) / 160) * (1 - smooth((y - vol.y1) / 160)) * smooth((vol.x1 - x) / 140);
        const xr = x * 0.82 - y * 0.57;
        const yr = x * 0.57 + y * 0.82;
        const n = (vnoise(xr / vol.sx + 5.3, yr / vol.sy + 2.1) * 0.5 + vnoise(xr / (vol.sx * 0.5) + 1.7, yr / (vol.sy * 0.5) + 8.8) * 0.3 + vnoise(xr / (vol.sx * 0.23) + 3.9, yr / (vol.sy * 0.23) + 6.2) * 0.2 - 0.5) * 1.7;
        const v = clamp(n, -1, 1);
        col = v > 0 ? vol.light : vol.dark;
        a = Math.abs(v) * vol.alpha * band;
      }
      const p = (j * W + i) * 4;
      img.data[p] = col[0];
      img.data[p + 1] = col[1];
      img.data[p + 2] = col[2];
      img.data[p + 3] = Math.round(clamp(a, 0, 1) * 255);
    }
  }
  g.putImageData(img, 0, 0);
}
paintTone(document.getElementById("tone"));

/* ---------- SVG scaffolding ---------- */

const NS = "http://www.w3.org/2000/svg";
function setAttr(el, name, value) {
  const bag = el.__a || (el.__a = Object.create(null));
  if (bag[name] === value) return;
  bag[name] = value;
  Element.prototype.setAttribute.call(el, name, value);
}
Element.prototype.setAttr = function (name, value) {
  setAttr(this, name, value);
};
function svgEl(name, attrs) {
  const el = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs || {})) setAttr(el, k, String(v));
  return el;
}
function blurFilter(id, std) {
  const f = svgEl("filter", { id, x: "-30%", y: "-30%", width: "160%", height: "160%" });
  f.append(svgEl("feGaussianBlur", { stdDeviation: String(std) }));
  return f;
}
function wideBlur(id, std) {
  const f = svgEl("filter", { id, filterUnits: "userSpaceOnUse", x: 0, y: 0, width: 1080, height: 1920 });
  f.append(svgEl("feGaussianBlur", { stdDeviation: String(std) }));
  return f;
}

const defs = svgEl("defs");
defs.append(
  blurFilter("glowRim", 5.5),
  blurFilter("rimWide", 20),
  blurFilter("lip", 2.2),
  blurFilter("lipSoft", 3.4),
  blurFilter("seamBlur", 3),
  blurFilter("halo", 6),
  blurFilter("ringOuter", 5),
  blurFilter("kiss", 2.4),
  blurFilter("glowRing", 14),
  blurFilter("hairline", 0.9),
  blurFilter("seam", 2.1),
  wideBlur("tickSoft", 0.55),
  blurFilter("tickGlow", 2.2),
);
const ringClip = svgEl("clipPath", { id: "ringClip" });
ringClip.append(svgEl("circle", { cx: CFG.cx, cy: CFG.cy, r: CFG.r }));
defs.append(ringClip);

const haloClip = svgEl("clipPath", { id: "haloClip" });
haloClip.append(svgEl("circle", { cx: CFG.cx, cy: CFG.cy, r: CFG.haloR }));
const haloMask = svgEl("mask", { id: "haloMask", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 1080, height: 1920 });
const haloFade = svgEl("radialGradient", { id: "haloFade", gradientUnits: "userSpaceOnUse", cx: CFG.cx, cy: CFG.cy, r: 360 });
[[0, "black"], [0.33, "black"], [0.42, "white"], [0.93, "white"], [0.975, "black"], [1, "black"]].forEach(([o, c]) => haloFade.append(svgEl("stop", { offset: o, "stop-color": c })));
defs.append(haloFade);
haloMask.append(svgEl("rect", { x: 0, y: 0, width: 1080, height: 1920, fill: "url(#haloFade)" }));
defs.append(haloClip, haloMask);
const spillLayer = svgEl("g", { "clip-path": "url(#ringClip)" });
const seamLayer = svgEl("g", { "clip-path": "url(#ringClip)" });
const haloLayer = svgEl("g", { "clip-path": "url(#haloClip)" });
const haloMasked = svgEl("g", { mask: "url(#haloMask)" });
haloLayer.append(haloMasked);
const cellLayer = svgEl("g");
const ringLayer = svgEl("g");
const tickLayer = svgEl("g", { filter: "url(#tickSoft)" });
const labelLayer = svgEl("g");
dial.append(defs, spillLayer, haloLayer, seamLayer, cellLayer, ringLayer, tickLayer, labelLayer);

const ringGlowWrap = svgEl("g", { "clip-path": "url(#ringClip)" });
const ringGlow = svgEl("g", { filter: "url(#glowRing)" });
const outsideClip = svgEl("clipPath", { id: "outsideClip" });
outsideClip.append(
  svgEl("path", {
    "clip-rule": "evenodd",
    d: `M0 0H1080V1920H0Z M${CFG.cx - CFG.r} ${CFG.cy} a${CFG.r} ${CFG.r} 0 1 0 ${2 * CFG.r} 0 a${CFG.r} ${CFG.r} 0 1 0 ${-2 * CFG.r} 0Z`,
  }),
);
defs.append(outsideClip);
const ringOuterWrap = svgEl("g", { "clip-path": "url(#outsideClip)" });
const ringOuter = svgEl("g", { filter: "url(#ringOuter)" });
ringOuterWrap.append(ringOuter);
ringGlowWrap.append(ringGlow);
const ringLine = svgEl("g", { filter: "url(#hairline)" });
const RING_FADE = [1, 0.97, 0.83, 0.68, 0.53, 0.4, 0.35, 0.29, 0.25, 0.22, 0.2];
function ringAlpha(devDeg) {
  const t = clamp(Math.abs(devDeg) / 10, 0, RING_FADE.length - 1.001);
  const i = Math.floor(t);
  return lerp(RING_FADE[i], RING_FADE[i + 1], t - i);
}
for (let a = 76; a < 284; a += 2) {
  const [x1, y1] = polar(a, CFG.r);
  const [x2, y2] = polar(a + 2.06, CFG.r);
  const fade = ringAlpha(a + 1.2 - 180);
  const [gx1, gy1] = polar(a, CFG.r - 12);
  const [gx2, gy2] = polar(a + 2.06, CFG.r - 12);
  ringLine.append(
    svgEl("path", {
      d: `M${x1.toFixed(2)} ${y1.toFixed(2)} A${CFG.r} ${CFG.r} 0 0 0 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      fill: "none",
      stroke: "white",
      "stroke-width": 3.6,
      opacity: (0.88 * fade).toFixed(3),
    }),
  );
  const [ox1, oy1] = polar(a, CFG.r + CFG.ringOuterOffset);
  const [ox2, oy2] = polar(a + 2.06, CFG.r + CFG.ringOuterOffset);
  ringOuter.append(
    svgEl("path", {
      d: `M${ox1.toFixed(2)} ${oy1.toFixed(2)} A${CFG.r + CFG.ringOuterOffset} ${CFG.r + CFG.ringOuterOffset} 0 0 0 ${ox2.toFixed(2)} ${oy2.toFixed(2)}`,
      fill: "none",
      stroke: "rgb(255,228,214)",
      "stroke-width": CFG.ringOuterWidth,
      opacity: (CFG.ringOuterGain * fade).toFixed(3),
    }),
  );
  ringGlow.append(
    svgEl("path", {
      d: `M${gx1.toFixed(2)} ${gy1.toFixed(2)} A${CFG.r - 12} ${CFG.r - 12} 0 0 0 ${gx2.toFixed(2)} ${gy2.toFixed(2)}`,
      fill: "none",
      stroke: "rgb(255,236,230)",
      "stroke-width": 44,
      opacity: (0.09 * fade).toFixed(3),
    }),
  );
}
ringLayer.append(ringGlowWrap, ringOuterWrap, ringLine);

const TICK = {
  hour: { len: 35, w: 3.6, base: 1.0 },
  half: { len: 20, w: 2.6, base: 0.66 },
  quarter: { len: 13, w: 2.1, base: 0.48 },
};
const tickEls = [];
for (let i = 0; i < 96; i++) {
  const kind = i % 4 === 0 ? "hour" : i % 4 === 2 ? "half" : "quarter";
  const el = svgEl("line", {
    stroke: "white",
    "stroke-linecap": "round",
    "stroke-width": TICK[kind].w,
  });
  tickLayer.append(el);
  tickEls.push({ el, kind });
}

const labelEls = [];
for (let h = 0; h < 24; h++) {
  const el = svgEl("text", {
    fill: "white",
    "font-family": "Outfit, sans-serif",
    "font-size": "35",
    "letter-spacing": "0.035em",
    style: "font-variant-numeric: tabular-nums",
    "text-anchor": "middle",
    "dominant-baseline": "central",
  });
  el.textContent = `${pad(h)}:00`;
  labelLayer.append(el);
  labelEls.push(el);
}

/* ---------- Cells ---------- */

const SIDE = (CFG.sideDeg * Math.PI) / 180;
const TAN_HALF = Math.tan(SIDE);
const COS_HALF = Math.cos(SIDE);

function cellBeziers(thetaDeg, dOut, bulgeOut = CFG.bulgeOut, grow = [0, 0], growM = [0, 0], rs = [1, 1, 1, 1]) {
  const th = (thetaDeg * Math.PI) / 180;
  const ux = Math.cos(th);
  const uy = -Math.sin(th);
  const vx = Math.sin(th);
  const vy = Math.cos(th);
  const half = (d) => d * TAN_HALF - CFG.gap / COS_HALF;
  const P = (d, t) => [CFG.cx + d * ux + t * vx, CFG.cy + d * uy + t * vy];
  const dIn = CFG.dIn;
  const wIn = half(dIn);
  const wOut = half(dOut);
  const corners = [P(dIn, -wIn - growM[0]), P(dOut, -wOut - growM[1]), P(dOut, wOut + grow[1]), P(dIn, wIn + grow[0])];
  const sk = CFG.radiusSkew;
  const radius = [
    CFG.filletIn * (1 + sk) * rs[0],
    CFG.filletOut * (1 + sk) * rs[1],
    CFG.filletOut * (1 - sk) * CFG.upperOutScale * rs[2],
    CFG.filletIn * (1 - sk) * rs[3],
  ];
  const cen = [
    corners.reduce((s, p) => s + p[0], 0) / 4,
    corners.reduce((s, p) => s + p[1], 0) / 4,
  ];
  const A = [];
  const B = [];
  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    const prev = corners[(i + 3) % 4];
    const next = corners[(i + 1) % 4];
    const toPrev = [prev[0] - c[0], prev[1] - c[1]];
    const toNext = [next[0] - c[0], next[1] - c[1]];
    const lp = Math.hypot(...toPrev);
    const ln = Math.hypot(...toNext);
    const f = radius[i];
    A.push([c[0] + (toPrev[0] / lp) * f, c[1] + (toPrev[1] / lp) * f]);
    B.push([c[0] + (toNext[0] / ln) * f, c[1] + (toNext[1] / ln) * f]);
  }
  const sq = CFG.bulgeSkew;
  const bulge = [
    [CFG.bulgeSide * (1 - sq), CFG.bulgeSide * (1 - sq)],
    [bulgeOut * (1 + sq), bulgeOut * (1 - sq)],
    [CFG.bulgeSide * (1 + sq), CFG.bulgeSide * (1 + sq)],
    [CFG.bulgeIn, CFG.bulgeIn],
  ];
  const edges = [];
  for (let e = 0; e < 4; e++) {
    const from = B[e];
    const to = A[(e + 1) % 4];
    const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    let nx = mid[0] - cen[0];
    let ny = mid[1] - cen[1];
    const nl = Math.hypot(nx, ny);
    nx /= nl;
    ny /= nl;
    const along = [(to[0] - from[0]) / 3, (to[1] - from[1]) / 3];
    const [b1, b2] = bulge[e].map((v) => v * 1.33);
    edges.push({
      from,
      to,
      c1: [from[0] + along[0] + nx * b1, from[1] + along[1] + ny * b1],
      c2: [to[0] - along[0] + nx * b2, to[1] - along[1] + ny * b2],
    });
  }
  const unit = (p, q) => {
    const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    return [(p[0] - q[0]) / l, (p[1] - q[1]) / l];
  };
  const segs = [];
  for (let e = 0; e < 4; e++) {
    const ed = edges[e];
    const next = (e + 1) % 4;
    const corner = corners[next];
    const nb = B[next];
    const tIn = unit(ed.to, ed.c2);
    const tOut = unit(edges[next].from, edges[next].c1);
    const kc = next === 0 || next === 3 ? CFG.cornerKIn : next === 2 ? CFG.cornerKUpperOut : CFG.cornerK;
    const lIn = Math.hypot(corner[0] - ed.to[0], corner[1] - ed.to[1]) * kc;
    const lOut = Math.hypot(corner[0] - nb[0], corner[1] - nb[1]) * kc;
    const k1 = [ed.to[0] + tIn[0] * lIn, ed.to[1] + tIn[1] * lIn];
    const k2 = [nb[0] + tOut[0] * lOut, nb[1] + tOut[1] * lOut];
    segs.push([ed.from, ed.c1, ed.c2, ed.to]);
    segs.push([ed.to, k1, k2, nb]);
  }
  return segs;
}

function cellPath(thetaDeg, dOut, bulgeOut = CFG.bulgeOut, grow = [0, 0], growM = [0, 0], rs = [1, 1, 1, 1]) {
  const fmt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const segs = cellBeziers(thetaDeg, dOut, bulgeOut, grow, growM, rs);
  let d = `M${fmt(segs[0][0])}`;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    d += ` C${fmt(s[1])} ${fmt(s[2])} ${fmt(s[3])}`;
  }
  return `${d}Z`;
}

/** Glass tint by screen angle of the cell axis: peach on top, milky below. */
const GLASS = [
  { th: 90, rgb: [255, 150, 128], a: 0.39, rim: 0.26, edge: 0.12 },
  { th: 112.5, rgb: [255, 150, 128], a: 0.31, rim: 0.26, edge: 0.12 },
  { th: 135, rgb: [255, 150, 128], a: 0.33, rim: 0.3, edge: 0.14 },
  { th: 157.5, rgb: [255, 185, 165], a: 0.35, rim: 0.5, edge: 0.25 },
  { th: 180, rgb: [252, 207, 195], a: 0.38, rim: 0.55, edge: 0.28 },
  { th: 202.5, rgb: [255, 184, 172], a: 0.31, rim: 0.46, edge: 0.25 },
  { th: 225, rgb: [236, 176, 186], a: 0.13, rim: 0.34, edge: 0.22 },
  { th: 247.5, rgb: [236, 176, 186], a: 0.08, rim: 0.32, edge: 0.21 },
  { th: 270, rgb: [236, 176, 186], a: 0.11, rim: 0.3, edge: 0.20 },
];
function glassAt(th) {
  const t = clamp(th, 90, 270);
  let i = 0;
  while (i < GLASS.length - 2 && t > GLASS[i + 1].th) i++;
  const a = GLASS[i];
  const b = GLASS[i + 1];
  const f = clamp((t - a.th) / (b.th - a.th), 0, 1);
  return {
    rgb: a.rgb.map((v, c) => lerp(v, b.rgb[c], f)),
    a: lerp(a.a, b.a, f),
    rim: lerp(a.rim, b.rim, f),
    edge: lerp(a.edge, b.edge, f),
  };
}

function radialGradient(id, stops) {
  const g = svgEl("radialGradient", { id, gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: 100 });
  stops.forEach(([o, c, a]) => g.append(svgEl("stop", { offset: o, "stop-color": c, "stop-opacity": a })));
  defs.append(g);
  return g;
}

const cells = STATES.map((state, i) => {
  const clip = svgEl("clipPath", { id: `cellClip${i}` });
  const clipPath = svgEl("path");
  clip.append(clipPath);
  defs.append(clip);

  const soft = svgEl("filter", { id: `cellSoft${i}`, x: "-10%", y: "-10%", width: "120%", height: "120%" });
  const softBlur = svgEl("feGaussianBlur", { stdDeviation: "0" });
  soft.append(softBlur);
  defs.append(soft);

  const coreGrad = radialGradient(`cellCore${i}`, [
    [0, "rgb(255,198,172)", 0.5],
    [0.6, "rgb(255,196,170)", 0.42],
    [1, "rgb(255,190,166)", 0],
  ]);
  const spillGrad = radialGradient(`cellSpill${i}`, [
    [0, "rgb(255,186,160)", 0.3],
    [0.5, "rgb(255,176,152)", 0.13],
    [1, "rgb(255,170,148)", 0],
  ]);
  const shadeGrad = svgEl("linearGradient", { id: `cellShade${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  [[0, 0], [0.5, 0], [1, 1]].forEach(([o, a]) => shadeGrad.append(svgEl("stop", { offset: o, "stop-color": "rgb(70,24,24)", "stop-opacity": a })));
  defs.append(shadeGrad);
  const coolGrad = svgEl("linearGradient", { id: `cellCool${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  [[0, 0, "200,224,244"], [0.12, 0.08, "200,224,244"], [0.42, 0.48, "200,224,244"], [0.7, 0.56, "206,216,234"], [1, 0.64, "212,214,232"]].forEach(([o, a, c]) => coolGrad.append(svgEl("stop", { offset: o, "stop-color": `rgb(${c})`, "stop-opacity": a })));
  defs.append(coolGrad);
  const hubGrad = svgEl("linearGradient", { id: `cellHub${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  const hubStops = [[0, 0.5], [0.45, 0.18], [1, 0]].map(([o, a]) => hubGrad.appendChild(svgEl("stop", { offset: o, "stop-color": "rgb(255,232,224)", "stop-opacity": a })));
  defs.append(hubGrad);
  const coolHubGrad = svgEl("linearGradient", { id: `cellCoolHub${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  [[0, 0.42], [0.5, 0.16], [1, 0]].forEach(([o, a]) => coolHubGrad.append(svgEl("stop", { offset: o, "stop-color": "rgb(196,226,248)", "stop-opacity": a })));
  defs.append(coolHubGrad);
  const halo = svgEl("path", { fill: "none", stroke: "rgb(255,228,220)", "stroke-width": 44, "stroke-linejoin": "round", filter: "url(#halo)" });
  haloMasked.append(halo);
  const maskCell = svgEl("path", { fill: "black" });
  haloMask.append(maskCell);
  const kissGrad = svgEl("linearGradient", { id: `cellKiss${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  [[0, 0], [1, 1]].forEach(([o, a]) => kissGrad.append(svgEl("stop", { offset: o, "stop-color": "rgb(244,234,234)", "stop-opacity": a })));
  defs.append(kissGrad);
  const spill = svgEl("circle", { fill: `url(#cellSpill${i})`, r: 100 });
  spillLayer.append(spill);

  const g = svgEl("g", { filter: `url(#cellSoft${i})` });
  const fill = svgEl("path");
  const coreWrap = svgEl("g", { "clip-path": `url(#cellClip${i})` });
  const core = svgEl("circle", { fill: `url(#cellCore${i})` });
  coreWrap.append(core);
  const shade = svgEl("path", { fill: `url(#cellShade${i})` });
  coreWrap.append(shade);
  const cool = svgEl("path", { fill: `url(#cellCool${i})` });
  coreWrap.append(cool);
  const hub = svgEl("path", { fill: `url(#cellHub${i})` });
  coreWrap.append(hub);
  const coolHub = svgEl("path", { fill: `url(#cellCoolHub${i})` });
  coreWrap.append(coolHub);
  const sheenGrad = svgEl("linearGradient", { id: `cellSheen${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  CFG.sheenBands.forEach(([o, a, c]) => sheenGrad.append(svgEl("stop", { offset: o, "stop-color": c, "stop-opacity": a })));
  defs.append(sheenGrad);
  const sheen = svgEl("path", { fill: `url(#cellSheen${i})` });
  coreWrap.append(sheen);
  const liftGrad = svgEl("radialGradient", { id: `cellLift${i}`, gradientUnits: "userSpaceOnUse", cx: 0, cy: 0, r: CFG.liftR });
  [[0, 1], [0.55, 0.5], [1, 0]].forEach(([o, a]) => liftGrad.append(svgEl("stop", { offset: o, "stop-color": "rgb(238,234,238)", "stop-opacity": a })));
  defs.append(liftGrad);
  const lift = svgEl("circle", { r: CFG.liftR, fill: `url(#cellLift${i})` });
  coreWrap.append(lift);
  const glowWrap = svgEl("g", { "clip-path": `url(#cellClip${i})` });
  const rimAx = svgEl("linearGradient", { id: `cellRimAx${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  const rimStops = [];
  CFG.rimAxis.forEach(([o, a]) => rimStops.push(rimAx.appendChild(svgEl("stop", { offset: o, "stop-color": "rgb(250,237,242)", "stop-opacity": a }))));
  defs.append(rimAx);
  const glow = svgEl("path", {
    fill: "none",
    stroke: `url(#cellRimAx${i})`,
    "stroke-width": 80,
    "stroke-linejoin": "round",
    filter: "url(#rimWide)",
  });
  const lip = svgEl("path", {
    fill: "none",
    stroke: "rgb(255,238,232)",
    "stroke-width": 14,
    "stroke-linejoin": "round",
    filter: "url(#lip)",
  });
  const kiss = svgEl("path", { fill: "none", stroke: `url(#cellKiss${i})`, "stroke-width": 22, "stroke-linejoin": "round", filter: "url(#kiss)" });
  glowWrap.append(glow, lip, kiss);
  const edge = svgEl("path", {
    fill: "none",
    stroke: "white",
    "stroke-width": 2.6,
    "stroke-linejoin": "round",
    filter: "url(#seam)",
  });
  g.append(fill, coreWrap, glowWrap, edge);
  const seamGrad = svgEl("linearGradient", { id: `cellSeam${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 1, y2: 0 });
  CFG.seamStops.forEach(([o, a]) => seamGrad.append(svgEl("stop", { offset: o, "stop-color": "rgb(244,176,160)", "stop-opacity": a })));
  defs.append(seamGrad);
  const seam = svgEl("path", { fill: "none", stroke: `url(#cellSeam${i})`, "stroke-width": CFG.seamWidth, filter: "url(#seamBlur)" });
  seamLayer.append(seam);
  cellLayer.append(g);

  const mark = document.createElement("div");
  mark.className = "mark";
  mark.innerHTML = `${ICONS[state.id]}<div class="name">${state.name}</div>`;
  marksEl.append(mark);
  return { i, lift, liftGrad, hubStops, seam, seamGrad, state, g, fill, glow, rimAx, rimStops, lip, sheen, sheenGrad, kiss, kissGrad, halo, maskCell, edge, clipPath, mark, softBlur, core, coreGrad, spill, spillGrad, shade, shadeGrad, cool, coolGrad, hub, hubGrad, coolHub, coolHubGrad };
});

/* ---------- Per-frame ---------- */

function labelAlpha(dh) {
  const d = Math.abs(dh);
  const stops = [1, 0.58, 0.42, 0.3, 0.24, 0.17, 0.12, 0.08];
  const i = Math.min(Math.floor(d), stops.length - 2);
  return lerp(stops[i], stops[i + 1], Math.min(d - i, 1));
}
function tickFade(dh) {
  const d = Math.abs(dh);
  const stops = [1, 0.91, 0.69, 0.52, 0.39, 0.27, 0.2, 0.13, 0.1];
  const i = Math.min(Math.floor(d), stops.length - 2);
  return lerp(stops[i], stops[i + 1], Math.min(d - i, 1));
}

function hubLight(cell, u, d, s) {
  cell.hubGrad.setAttr("x1", (CFG.cx + u[0] * CFG.dIn).toFixed(1));
  cell.hubGrad.setAttr("y1", (CFG.cy + u[1] * CFG.dIn).toFixed(1));
  cell.hubGrad.setAttr("x2", (CFG.cx + u[0] * 300).toFixed(1));
  cell.hubGrad.setAttr("y2", (CFG.cy + u[1] * 300).toFixed(1));
  cell.hub.setAttr("d", d);
  const mid = 4 * s * (1 - s);
  const prof = u[0] < 0 && u[1] > 0 ? CFG.hubMidLower : CFG.hubMidUpper;
  cell.hubStops.forEach((st, k) => {
    st.setAttr("offset", prof.stops[k][0]);
    st.setAttr("stop-opacity", lerp(CFG.hubStopsBase[k][1], prof.stops[k][1], mid).toFixed(3));
  });
  cell.hub.setAttr("opacity", (CFG.hubGain * s + prof.gain * mid).toFixed(3));
}

/** Continuous index on the 8-state ring: integer when a state is fully active. */
function kfAt(cur) {
  const t = cur + 0.5 - CFG.turnShift;
  const j = Math.round(t / 3);
  return j - 1 + smooth((t - 3 * j + 0.5) / 1);
}

let dialGL = null;
let bgBaked = null;
const wantGL = (!frozen || params.get("renderer") === "gl") && params.get("renderer") !== "svg" && typeof window.createDialGL === "function";
if (wantGL) {
  const glCanvas = document.createElement("canvas");
  glCanvas.className = "dial";
  glCanvas.id = "dialCanvas";
  glCanvas.setAttribute("aria-hidden", "true");
  dialGL = window.createDialGL(glCanvas, {
    CFG,
    GLASS,
    RING_FADE,
    TICK,
    TAN_HALF,
    COS_HALF,
    glassAt,
    ringAlpha,
    hourDelta,
    ringDelta,
    polar,
    smooth,
    lerp,
    clamp,
    kfAt,
    labelAlpha,
    tickFade,
    pad,
    cellBeziers,
  });
  if (dialGL) {
    document.body.classList.add("is-gl");
    const bgSources = {
      sky: skyCanvas,
      fog: document.getElementById("fog"),
      shaft: document.getElementById("shaft"),
      edges: document.getElementById("edges"),
      tone: document.getElementById("tone"),
    };
    const grainEl = stage.querySelector(".grain");
    bgBaked = document.createElement("canvas");
    bgBaked.className = "bg-baked";
    bgBaked.id = "bgBaked";
    bgBaked.setAttribute("aria-hidden", "true");
    grainEl.insertAdjacentElement("afterend", bgBaked);
    dial.insertAdjacentElement("afterend", glCanvas);
    dial.style.display = "none";
    for (const el of [bgSources.sky, bgSources.fog, bgSources.shaft, bgSources.edges, bgSources.tone, grainEl]) {
      el.style.display = "none";
    }

    const grainImg = new Image();
    const bakeBg = () => {
      dialGL.bakeBackground(bgBaked, bgSources, grainImg);
      renderedHour = NaN;
      if (Number.isFinite(hour)) render(hour);
    };
    dialGL.bakeBackground(bgBaked, bgSources, null);
    grainImg.onload = bakeBg;
    grainImg.src = "grain.png";

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        dialGL.rebuildLabelAtlas();
        renderedHour = NaN;
        render(hour);
      });
    }
    glCanvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    glCanvas.addEventListener("webglcontextrestored", () => {
      renderedHour = NaN;
      dialGL.invalidateGlass();
      dialGL.rebuildLabelAtlas();
      bakeBg();
    });
  }
}

let renderedHour = NaN;
let renderedShown = -1;
let renderedMarksKf = NaN;
function render(current) {
  if (current === renderedHour) return;
  renderedHour = current;
  const cur = wrapHour(current);
  const shown = Math.floor(cur + 0.5) % 24;
  if (shown !== renderedShown) {
    renderedShown = shown;
    const state = stateAt(shown);
    sub.textContent = `${pad(shown)}:00 · ${state.name} · ${rangeText(state)}`;
  }

  const kf = kfAt(cur);

  if (dialGL) {
    dialGL.renderFrame(cur, kf);
    if (kf !== renderedMarksKf) {
      renderedMarksKf = kf;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const rd = ringDelta(i, kf);
        const s = smooth(1 - Math.abs(rd));
        const far = clamp(2 - Math.abs(rd), 0, 1);
        if (far <= 0.001) {
          if (cell.mark.__vis !== false) {
            cell.mark.__vis = false;
            cell.mark.style.visibility = "hidden";
          }
          continue;
        }
        if (cell.mark.__vis !== true) {
          cell.mark.__vis = true;
          cell.mark.style.visibility = "visible";
        }
        const th = 180 - rd * 45;
        const [mx, my] = polar(th, CFG.markD);
        cell.mark.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0) translate(-50%, -50%)`;
        cell.mark.style.opacity = (far * lerp(0.78, 1, s)).toFixed(3);
        cell.mark.classList.toggle("is-active", s > 0.6);
      }
    }
    return;
  }

  for (let i = 0; i < 96; i++) {
    const { el, kind } = tickEls[i];
    const dh = hourDelta(i / 4, cur);
    const deg = 180 - dh * 15;
    const t = TICK[kind];
    const [x1, y1] = polar(deg, CFG.r);
    const [x2, y2] = polar(deg, CFG.r + t.len);
    el.setAttr("x1", x1.toFixed(2));
    el.setAttr("y1", y1.toFixed(2));
    el.setAttr("x2", x2.toFixed(2));
    el.setAttr("y2", y2.toFixed(2));
    el.setAttr("opacity", (t.base * tickFade(dh)).toFixed(3));
  }

  labelEls.forEach((el, h) => {
    const dh = hourDelta(h, cur);
    const deg = 180 - dh * 15;
    const [x, y] = polar(deg, CFG.labelR);
    let rot = dh * 15;
    if (rot > 90) rot -= 180;
    if (rot < -90) rot += 180;
    el.setAttr("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)})`);
    el.setAttr("opacity", labelAlpha(dh).toFixed(3));
    const near = clamp(1 - Math.abs(dh) / 0.6, 0, 1);
    el.setAttr("font-size", (35 + 5 * smooth(near)).toFixed(2));
    el.setAttr("font-weight", near > 0.5 ? "500" : "400");
  });

  const order = cells
    .map((cell, i) => {
      const rd = ringDelta(i, kf);
      return { cell, i, rd, s: smooth(1 - Math.abs(rd)) };
    })
    .sort((a, b) => Math.abs(b.rd) - Math.abs(a.rd));

  order.forEach(({ cell, rd, s }) => {
    const th = 180 - rd * 45;
    const dOut = lerp(CFG.dOut + (th < 180 ? CFG.dOutUpperFar : 0), CFG.dOutActive, s);
    const gk = th > 180 ? 1 - s : 0;
    const uk = th < 180 ? 1 - s : 0;
    const nearActive = clamp((th - 112.5) / 22.5, 0, 1);
    const grow = [CFG.growLowerIn * gk + CFG.growUpperIn * uk, CFG.growLowerOut * gk + CFG.growActiveOut * s + CFG.growUpperOut * uk];
    const d = cellPath(th, dOut, lerp(th < 180 ? CFG.bulgeOutUpper : CFG.bulgeOutFar, CFG.bulgeOutActive, s), grow, [CFG.growUpperMIn * uk * nearActive, CFG.growUpperMOut * uk * nearActive], [1, lerp(1, CFG.upperLowerOutRadius, uk), 1, 1]);
    cell.clipPath.setAttr("d", d);
    cell.fill.setAttr("d", d);
    cell.glow.setAttr("d", d);
    cell.lip.setAttr("d", d);
    cell.halo.setAttr("d", d);
    cell.maskCell.setAttr("d", d);
    cell.kiss.setAttr("d", d);
    cell.edge.setAttr("d", d);
    const gl = glassAt(th);
    cell.fill.setAttr("fill", `rgb(${gl.rgb.map((v) => v.toFixed(0)).join(",")})`);
    cell.fill.setAttr("fill-opacity", gl.a.toFixed(3));

    const dist = Math.abs(rd);
    const upper = th < 180 ? 1 : 0.45;
    const melt = 1 - 0.45 * upper * clamp(dist - 1, 0, 1);
    cell.softBlur.setAttr("stdDeviation", (0.25 + 0.7 * upper * clamp(dist, 0, 2)).toFixed(2));
    const rimFar = th > 180 ? CFG.rimFarLower : CFG.rimFarUpper;
    cell.glow.setAttr("opacity", (lerp(rimFar, CFG.rimWide, s) * melt).toFixed(3));
    cell.glow.setAttr("stroke-width", (2 * lerp(th < 180 ? CFG.rimReachUpper : CFG.rimReachFar, CFG.rimReach, s)).toFixed(1));
    const lipFar = th > 180 ? CFG.lipLower : CFG.lipFar;
    const lowerLip = th > 180 && s < 0.5;
    cell.lip.setAttr("stroke", lowerLip ? "rgb(238,247,255)" : "rgb(252,242,246)");
    cell.lip.setAttr("stroke-width", lowerLip ? "10" : "14");
    cell.lip.setAttr("filter", lowerLip ? "url(#lipSoft)" : "url(#lip)");
    cell.rimStops.forEach((st) => st.setAttr("stop-color", th < 180 ? `rgb(255,${Math.round(lerp(CFG.rimUpperG, 237, s))},${Math.round(lerp(CFG.rimUpperB, 242, s))})` : s < 0.5 ? "rgb(232,243,252)" : "rgb(250,237,242)"));
    cell.rimStops.forEach((st, k) => st.setAttr("stop-opacity", lerp(CFG.rimAxisUpper[k][1], CFG.rimAxis[k][1], th > 180 ? 1 : s).toFixed(3)));
    const sa = ((th - 22.5) * Math.PI) / 180;
    const sm0x = CFG.cx + Math.cos(sa) * CFG.seamR0;
    const sm0y = CFG.cy - Math.sin(sa) * CFG.seamR0;
    const sm1x = CFG.cx + Math.cos(sa) * CFG.seamR1;
    const sm1y = CFG.cy - Math.sin(sa) * CFG.seamR1;
    cell.seam.setAttr("d", `M${sm0x.toFixed(1)} ${sm0y.toFixed(1)}L${sm1x.toFixed(1)} ${sm1y.toFixed(1)}`);
    cell.seamGrad.setAttr("x1", sm0x.toFixed(1));
    cell.seamGrad.setAttr("y1", sm0y.toFixed(1));
    cell.seamGrad.setAttr("x2", sm1x.toFixed(1));
    cell.seamGrad.setAttr("y2", sm1y.toFixed(1));
    cell.seam.setAttr("opacity", (th < 180 ? CFG.seamGain * (1 - s) * melt : 0).toFixed(3));
    const ua = [Math.cos((th * Math.PI) / 180), -Math.sin((th * Math.PI) / 180)];
    cell.rimAx.setAttr("x1", (CFG.cx + ua[0] * CFG.dIn).toFixed(1));
    cell.rimAx.setAttr("y1", (CFG.cy + ua[1] * CFG.dIn).toFixed(1));
    cell.rimAx.setAttr("x2", (CFG.cx + ua[0] * (dOut + 4)).toFixed(1));
    cell.rimAx.setAttr("y2", (CFG.cy + ua[1] * (dOut + 4)).toFixed(1));
    cell.lip.setAttr("opacity", (lerp(lipFar, CFG.lipActive, s) * melt).toFixed(3));
    const crisp = th > 180 ? CFG.edgeFarLower * clamp((th - 230) / 17.5, 0, 1) * (1 - s) : 0;
    cell.edge.setAttr("stroke", th > 180 && s < 0.5 ? "rgb(226,243,252)" : "white");
    cell.edge.setAttr("opacity", Math.max(gl.edge * (th > 180 ? 0.6 : 0.55) * melt, crisp).toFixed(3));

    const u = [Math.cos((th * Math.PI) / 180), -Math.sin((th * Math.PI) / 180)];
    const [cx0, cy0] = [CFG.cx + u[0] * 270, CFG.cy + u[1] * 270];
    cell.coreGrad.setAttr("cx", cx0.toFixed(1));
    cell.coreGrad.setAttr("cy", cy0.toFixed(1));
    cell.coreGrad.setAttr("r", "235");
    cell.core.setAttr("cx", cx0.toFixed(1));
    cell.core.setAttr("cy", cy0.toFixed(1));
    cell.core.setAttr("r", "235");
    cell.core.setAttr("opacity", (CFG.coreGain * s).toFixed(3));

    // Upper neighbours of the active cell darken toward the contact edge, as in the source frames.
    const thr = (th * Math.PI) / 180;
    const vv = [Math.sin(thr), Math.cos(thr)];
    const dmid = (CFG.dIn + dOut) / 2;
    const half = dmid * TAN_HALF - CFG.gap / COS_HALF;
    const mx0 = CFG.cx + u[0] * dmid;
    const my0 = CFG.cy + u[1] * dmid;
    cell.shadeGrad.setAttr("x1", (mx0 - vv[0] * half * 0.1).toFixed(1));
    cell.shadeGrad.setAttr("y1", (my0 - vv[1] * half * 0.1).toFixed(1));
    cell.shadeGrad.setAttr("x2", (mx0 - vv[0] * half * 1.05).toFixed(1));
    cell.shadeGrad.setAttr("y2", (my0 - vv[1] * half * 1.05).toFixed(1));
    cell.shade.setAttr("d", d);
    const shadeK = th < 180 ? clamp(1.25 - Math.abs(rd - 1) * 1.6, 0, 1) : 0;
    cell.shade.setAttr("opacity", (CFG.shadeGain * shadeK).toFixed(3));

    cell.coolGrad.setAttr("x1", (mx0 + vv[0] * half * 0.1).toFixed(1));
    cell.coolGrad.setAttr("y1", (my0 + vv[1] * half * 0.1).toFixed(1));
    cell.coolGrad.setAttr("x2", (mx0 + vv[0] * half * 1.05).toFixed(1));
    cell.coolGrad.setAttr("y2", (my0 + vv[1] * half * 1.05).toFixed(1));
    cell.cool.setAttr("d", d);
    const coolK = th > 180 ? clamp(1.25 - Math.abs(rd + 1) * 1.6, 0, 1) : 0;
    cell.cool.setAttr("opacity", (CFG.coolGain * coolK).toFixed(3));

    hubLight(cell, u, d, s);
    cell.sheenGrad.setAttr("x1", (mx0 - vv[0] * half).toFixed(1));
    cell.sheenGrad.setAttr("y1", (my0 - vv[1] * half).toFixed(1));
    cell.sheenGrad.setAttr("x2", (mx0 + vv[0] * half).toFixed(1));
    cell.sheenGrad.setAttr("y2", (my0 + vv[1] * half).toFixed(1));
    {
      const sg = th > 180 ? 1 : -1;
      const lcx = CFG.cx + u[0] * CFG.liftD + vv[0] * CFG.liftT * sg;
      const lcy = CFG.cy + u[1] * CFG.liftD + vv[1] * CFG.liftT * sg;
      cell.lift.setAttr("cx", lcx.toFixed(1));
      cell.lift.setAttr("cy", lcy.toFixed(1));
      cell.liftGrad.setAttr("cx", lcx.toFixed(1));
      cell.liftGrad.setAttr("cy", lcy.toFixed(1));
      cell.lift.setAttr("opacity", (CFG.liftGain * 4 * s * (1 - s)).toFixed(3));
    }
    cell.sheen.setAttr("d", d);
    cell.sheen.setAttr("opacity", (CFG.sheenGain * s).toFixed(3));
    cell.coolHubGrad.setAttr("x1", (CFG.cx + u[0] * CFG.dIn).toFixed(1));
    cell.coolHubGrad.setAttr("y1", (CFG.cy + u[1] * CFG.dIn).toFixed(1));
    cell.coolHubGrad.setAttr("x2", (CFG.cx + u[0] * 250).toFixed(1));
    cell.coolHubGrad.setAttr("y2", (CFG.cy + u[1] * 250).toFixed(1));
    cell.coolHub.setAttr("d", d);
    cell.coolHub.setAttr("opacity", (CFG.coolHubGain * coolK).toFixed(3));
    cell.kissGrad.setAttr("x1", (mx0 + vv[0] * half * 0.62).toFixed(1));
    cell.kissGrad.setAttr("y1", (my0 + vv[1] * half * 0.62).toFixed(1));
    cell.kissGrad.setAttr("x2", (mx0 + vv[0] * half * 1.0).toFixed(1));
    cell.kissGrad.setAttr("y2", (my0 + vv[1] * half * 1.0).toFixed(1));
    cell.kiss.setAttr("opacity", (CFG.kissGain * coolK).toFixed(3));
    cell.halo.setAttr("opacity", (CFG.haloGain * s).toFixed(3));

    const [sx0, sy0] = [CFG.cx + u[0] * 262, CFG.cy + u[1] * 262];
    cell.spillGrad.setAttr("cx", sx0.toFixed(1));
    cell.spillGrad.setAttr("cy", sy0.toFixed(1));
    cell.spillGrad.setAttr("r", "330");
    cell.spill.setAttr("cx", sx0.toFixed(1));
    cell.spill.setAttr("cy", sy0.toFixed(1));
    cell.spill.setAttr("r", "330");
    cell.spill.setAttr("opacity", (CFG.spillGain * s).toFixed(3));

    const [mx, my] = polar(th, CFG.markD);
    cell.mark.style.left = `${mx.toFixed(1)}px`;
    cell.mark.style.top = `${my.toFixed(1)}px`;
    const far = clamp(2 - Math.abs(rd), 0, 1);
    cell.mark.style.opacity = (far * lerp(0.78, 1, s)).toFixed(3);
    cell.mark.classList.toggle("is-active", s > 0.6);
  });
}

/* ---------- Product model ----------
 * One value drives everything: `hour`. Visuals, sound and captions all read it.
 *   mode  intro    waiting for Begin, wheel at midnight
 *         wind     the day turns from midnight to now ("today so far")
 *         live     the wheel rests on the current local hour and steps forward
 *                  at each real hour boundary (the wheel reads whole hours)
 *         preview  the day plays forward on its own, looping
 *         explore  the person holds the wheel; it rests on whole hours
 * Every way of moving (drag, wheel, keys, tap a cell, Now, Preview) goes through
 * the same motion state, so ticks and chimes fire from the wheel itself and
 * behave the same whatever caused the move.
 */

const COPY = {
  en: {
    title: "A day, in eight states.",
    lede: "Each state lasts three hours. The glass wheel turns to show where you are in the day, and every state has its own sound.",
    how: [
      ["TURN", "Drag up or down to move through time."],
      ["JUMP", "Tap a cell to go straight to that state."],
      ["LISTEN", "A tick at every hour, a glass note at every new state."],
    ],
    begin: "Begin",
    fine: "Sound is on by default. You can mute it any time.",
    modes: { intro: "", wind: "Today so far", live: "Live", preview: "Preview", explore: "Exploring" },
    preview: "Preview the day",
    pause: "Pause",
    now: "Now",
    soundOn: "Sound on",
    soundOff: "Sound off",
    soundNA: "Sound unavailable",
    coach: "Drag to turn time",
    hint: "Drag to turn · tap a cell to jump · Space previews the day",
    captions: {
      sleep: "Deep night. Body and mind reset.",
      rest: "Before dawn. Light sleep, quiet recovery.",
      breathe: "Morning begins. Slow down, take a breath.",
      focus: "Deep work. Attention at its sharpest.",
      energy: "Afternoon lift. Keep your energy moving.",
      stress: "Pressure builds. Notice it before it peaks.",
      burnout: "Running on empty. Time to step back.",
      calm: "Evening wind-down. Let the day settle.",
    },
  },
  zh: {
    title: "一天，八种状态。",
    lede: "每种状态持续三小时。玻璃时轮转到哪里，就是你在一天中的位置，每种状态都有自己的声音。",
    how: [
      ["转动", "上下拖动，穿过这一天的时间。"],
      ["跳转", "点按一个格子，直达那个状态。"],
      ["聆听", "每过一小时一声轻响，进入新状态时一声玻璃音。"],
    ],
    begin: "开始",
    fine: "声音默认开启，可随时静音。",
    modes: { intro: "", wind: "今天至此", live: "实时", preview: "预览中", explore: "浏览中" },
    preview: "预览这一天",
    pause: "暂停",
    now: "此刻",
    soundOn: "声音开",
    soundOff: "声音关",
    soundNA: "声音不可用",
    coach: "拖动以转动时间",
    hint: "拖动转动 · 点按格子跳转 · 空格预览一天",
    captions: {
      sleep: "深夜。身心在此刻重置。",
      rest: "黎明前。浅眠，静静恢复。",
      breathe: "清晨开始。放慢节奏，深呼吸。",
      focus: "深度工作。注意力最集中的时段。",
      energy: "午后。让精力继续流动。",
      stress: "压力上升。在它到顶之前留意它。",
      burnout: "电量见底。是时候抽身了。",
      calm: "夜晚收束。让这一天沉淀下来。",
    },
  },
};
const lang = params.get("lang") === "zh" || (params.get("lang") !== "en" && /^zh/i.test(navigator.language || "")) ? "zh" : "en";
const T = COPY[lang];

function markReady() {
  render(hour);
  document.body.dataset.ready = "1";
}

const HOUR_PX = (2 * Math.PI * CFG.r) / 24;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

function stageScale() {
  return viewScale;
}

if (frozen) {
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(markReady);
  } else {
    markReady();
  }
} else {
  const $ = (id) => document.getElementById(id);
  const el = {
    mode: $("mode"),
    caption: $("caption"),
    coach: $("coach"),
    coachText: $("coachText"),
    btnPlay: $("btnPlay"),
    lblPlay: $("lblPlay"),
    btnNow: $("btnNow"),
    lblNow: $("lblNow"),
    btnSound: $("btnSound"),
    lblSound: $("lblSound"),
    intro: $("intro"),
    btnBegin: $("btnBegin"),
    live: $("live"),
    hint: $("hint"),
  };
  const audio = window.RhythmAudio;
  const SOUND_KEY = "rhythm.sound";

  const nowParam = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(params.get("now") || "");
  const realHour = () => {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  };
  const skew = nowParam ? Number(nowParam[1]) + Number(nowParam[2]) / 60 + Number(nowParam[3] || 0) / 3600 - realHour() : 0;
  const localHour = () => wrapHour(realHour() + skew);
  const liveHour = () => Math.floor(localHour());

  let mode = "intro";
  let begun = false;
  let glide = null;
  let drag = null;
  let wheelTimer = 0;
  let coachTimer = 0;
  let coachShown = false;
  let lastWhole = Math.floor(hour + 0.5) % 24;
  let lastState = stateAt(lastWhole);
  let captionState = null;

  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  $("introTitle").textContent = T.title;
  $("introLede").textContent = T.lede;
  $("introHow").innerHTML = T.how.map(([k, v]) => `<li><b>${k}</b><span>${v}</span></li>`).join("");
  el.btnBegin.textContent = T.begin;
  $("introFine").textContent = T.fine;
  el.coachText.textContent = T.coach;
  el.hint.textContent = T.hint;

  function clock(h) {
    const total = Math.floor(wrapHour(h) * 60 + 1e-6);
    return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
  }

  function announce(text) {
    el.live.textContent = text;
  }

  function setCaption(state) {
    if (captionState === state) return;
    const first = captionState === null;
    captionState = state;
    const write = () => {
      el.caption.textContent = T.captions[state.id];
      el.caption.classList.remove("is-swap");
    };
    if (first || reduced) {
      write();
    } else {
      el.caption.classList.add("is-swap");
      setTimeout(write, 130);
    }
  }

  function syncLabels() {
    el.mode.textContent = T.modes[mode];
    el.lblPlay.textContent = mode === "preview" ? T.pause : T.preview;
    el.btnPlay.setAttr("aria-label", el.lblPlay.textContent);
    el.lblNow.textContent = `${T.now} ${clock(localHour())}`;
    el.btnNow.classList.toggle("is-on", mode === "live");
    el.btnNow.setAttr("aria-pressed", mode === "live" ? "true" : "false");
    const on = audio.started && !audio.muted;
    el.lblSound.textContent = audio.started || !begun ? (on ? T.soundOn : T.soundOff) : T.soundNA;
    el.btnSound.setAttr("aria-pressed", on ? "true" : "false");
  }

  function setMode(next) {
    mode = next;
    document.body.dataset.mode = next;
    syncLabels();
  }

  function glideBy(delta, opts = {}) {
    if (reduced || Math.abs(delta) < 0.001) {
      hour = wrapHour(hour + delta);
      glide = null;
      if (opts.done) opts.done();
      return;
    }
    glide = {
      from: hour,
      delta,
      t0: performance.now(),
      dur: opts.dur ?? clamp(0.55 + Math.abs(delta) * 0.16, 0.6, 2.4),
      ease: opts.ease || easeInOut,
      done: opts.done,
    };
  }
  function glideTo(target, opts = {}) {
    const delta = opts.forward ? wrapHour(target - hour) : hourDelta(target, hour);
    glideBy(delta, opts);
  }
  function settle() {
    glideBy(Math.round(hour) - hour, { dur: 0.3, ease: easeOut });
  }

  function showCoach() {
    if (coachShown) return;
    coachShown = true;
    el.coach.classList.add("is-show");
    coachTimer = setTimeout(hideCoach, 9000);
  }
  function hideCoach() {
    clearTimeout(coachTimer);
    coachShown = true;
    el.coach.classList.remove("is-show");
  }

  function takeControl() {
    glide = null;
    if (mode !== "explore") setMode("explore");
    hideCoach();
  }

  function togglePreview() {
    if (!begun) return;
    audio.press();
    if (mode === "preview") {
      setMode("explore");
      settle();
    } else {
      glide = null;
      hideCoach();
      setMode("preview");
    }
  }

  function goNow() {
    if (!begun) return;
    audio.press();
    hideCoach();
    if (mode === "live" && !glide) return;
    setMode("explore");
    glideTo(liveHour(), { done: () => setMode("live") });
  }

  function toggleSound() {
    if (!audio.started) return;
    audio.setMuted(!audio.muted);
    try {
      localStorage.setItem(SOUND_KEY, audio.muted ? "off" : "on");
    } catch {}
    if (!audio.muted) audio.press();
    syncLabels();
    announce(audio.muted ? T.soundOff : T.soundOn);
  }

  async function begin() {
    if (begun) return;
    begun = true;
    el.intro.classList.add("is-gone");
    frame.focus({ preventScroll: true });
    const ok = await audio.start();
    if (ok) {
      let stored = null;
      try {
        stored = localStorage.getItem(SOUND_KEY);
      } catch {}
      audio.setMuted(stored === "off");
    } else {
      el.btnSound.disabled = true;
    }
    const target = liveHour();
    const arrive = () => {
      setMode("live");
      showCoach();
    };
    if (reduced || target === 0) {
      hour = target;
      arrive();
    } else {
      setMode("wind");
      glideTo(target, { forward: true, dur: clamp(1.8 + target * 0.05, 2.0, 3.0), done: arrive });
    }
    syncLabels();
  }

  function cellAt(e) {
    const r = frame.getBoundingClientRect();
    const k = r.width / 1080;
    const x = (e.clientX - r.left) / k - CFG.cx;
    const y = (e.clientY - r.top) / k - CFG.cy;
    const dist = Math.hypot(x, y);
    if (dist < CFG.dIn - 8 || dist > CFG.dOutActive + 20) return null;
    const th = ((Math.atan2(-y, x) * 180) / Math.PI + 360) % 360;
    const kf = kfAt(hour);
    let rd = (180 - th) / 45;
    rd = ((((rd + 4) % 8) + 8) % 8) - 4;
    const idx = (((Math.round(kf + rd) % 8) + 8) % 8);
    return { idx, active: Math.abs(ringDelta(idx, kf)) < 0.5 };
  }

  function tapCell(cell) {
    if (cell.active) {
      audio.chime(cell.idx, 0.9);
      el.caption.classList.add("is-swap");
      setTimeout(() => el.caption.classList.remove("is-swap"), 160);
      return;
    }
    takeControl();
    glideTo(cell.idx * 3 + 1, { dur: clamp(0.8 + Math.abs(ringDelta(cell.idx, kfAt(hour))) * 0.28, 0.9, 1.9) });
  }

  frame.addEventListener("pointerdown", (e) => {
    if (!begun || e.target.closest("[data-ui]") || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag = { id: e.pointerId, y0: e.clientY, hour0: hour, active: false, samples: [] };
    frame.setPointerCapture(e.pointerId);
  });
  frame.addEventListener("pointermove", (e) => {
    if (!drag) {
      if (e.pointerType === "mouse" && begun) {
        const over = !e.target.closest("[data-ui]") && cellAt(e);
        frame.style.cursor = over && !over.active ? "pointer" : "";
      }
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (!drag.active) {
      if (Math.abs(e.clientY - drag.y0) < 6) return;
      drag.active = true;
      drag.y0 = e.clientY;
      takeControl();
      drag.hour0 = hour;
      frame.classList.add("is-drag");
    }
    const h = drag.hour0 + (e.clientY - drag.y0) / (HOUR_PX * stageScale());
    hour = wrapHour(h);
    drag.samples.push({ t: performance.now(), h });
    if (drag.samples.length > 8) drag.samples.shift();
  });
  function release(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    frame.classList.remove("is-drag");
    if (!d.active) {
      if (!cancelled) {
        const cell = cellAt(e);
        if (cell) tapCell(cell);
      }
      return;
    }
    const now = performance.now();
    const recent = d.samples.filter((s) => now - s.t < 110);
    let v = 0;
    if (recent.length >= 2) {
      const a = recent[0];
      const b = recent[recent.length - 1];
      v = ((b.h - a.h) / Math.max(1, b.t - a.t)) * 1000;
    }
    const reach = clamp(v * 0.28, -9, 9);
    const delta = Math.round(hour + reach) - hour;
    glideBy(delta, { dur: clamp(0.3 + Math.abs(delta) * 0.1, 0.3, 1.4), ease: easeOut });
  }
  frame.addEventListener("pointerup", (e) => release(e, false));
  frame.addEventListener("pointercancel", (e) => release(e, true));
  frame.addEventListener("pointerleave", () => {
    if (!drag) frame.style.cursor = "";
  });

  frame.addEventListener(
    "wheel",
    (e) => {
      if (!begun || e.target.closest("[data-ui]")) return;
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= 400;
      takeControl();
      hour = wrapHour(hour + dy / (HOUR_PX * stageScale()));
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(settle, 140);
    },
    { passive: false }
  );

  function nudge(n) {
    takeControl();
    const base = glide ? Math.round(glide.from + glide.delta) : Math.round(hour);
    glideBy(base + n - hour, { dur: 0.22 + 0.05 * Math.abs(n), ease: easeOut });
  }
  window.addEventListener("keydown", (e) => {
    if (!begun || e.metaKey || e.ctrlKey || e.altKey) return;
    const onControl = e.target.closest && e.target.closest("button");
    switch (e.code) {
      case "Space":
        if (onControl) return;
        e.preventDefault();
        togglePreview();
        break;
      case "ArrowDown":
      case "ArrowRight":
        e.preventDefault();
        nudge(e.shiftKey ? 3 : 1);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        e.preventDefault();
        nudge(e.shiftKey ? -3 : -1);
        break;
      case "Home":
      case "KeyN":
        if (onControl && e.code === "KeyN") return;
        e.preventDefault();
        goNow();
        break;
      case "KeyM":
        toggleSound();
        break;
    }
  });

  el.btnBegin.addEventListener("click", begin);
  el.btnPlay.addEventListener("click", togglePreview);
  el.btnNow.addEventListener("click", goNow);
  el.btnSound.addEventListener("click", toggleSound);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.suspend();
    else audio.resume();
  });

  function step(dt, nowMs) {
    if (drag && drag.active) return;
    if (glide) {
      const t = clamp((nowMs - glide.t0) / (glide.dur * 1000), 0, 1);
      hour = wrapHour(glide.from + glide.delta * glide.ease(t));
      if (t >= 1) {
        const done = glide.done;
        glide = null;
        if (done) done();
      }
      return;
    }
    if (mode === "preview") hour = wrapHour(hour + dt * CFG.hoursPerSecond);
    else if (mode === "live") {
      const target = liveHour();
      if (Math.abs(hourDelta(target, hour)) > 0.001) glideTo(target, { dur: 0.9 });
      else hour = target;
    }
  }

  function track(dt, prev) {
    const whole = Math.floor(wrapHour(hour) + 0.5) % 24;
    if (whole === lastWhole) return;
    lastWhole = whole;
    const speed = Math.abs(hourDelta(hour, prev)) / Math.max(dt, 1 / 120);
    const strength = clamp(speed / 6, 0.25, 1);
    const state = stateAt(whole);
    if (state !== lastState) {
      lastState = state;
      audio.chime(STATES.indexOf(state), strength);
      setCaption(state);
      announce(`${state.name}, ${rangeText(state)}`);
    } else if (mode !== "live") {
      audio.tick(strength);
    }
    frame.setAttr("aria-valuenow", String(whole));
    frame.setAttr("aria-valuetext", `${pad(whole)}:00, ${state.name}`);
  }

  let last = performance.now();
  let clockStamp = 0;
  function frameLoop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const prev = hour;
    step(dt, now);
    render(hour);
    track(dt, prev);
    audio.setBlend(kfAt(hour));
    if (now - clockStamp > 1000) {
      clockStamp = now;
      el.lblNow.textContent = `${T.now} ${clock(localHour())}`;
    }
    requestAnimationFrame(frameLoop);
  }

  setCaption(lastState);
  syncLabels();
  markReady();
  el.btnBegin.focus({ preventScroll: true });
  requestAnimationFrame(frameLoop);

  window.__rhythm = {
    get hour() {
      return hour;
    },
    get mode() {
      return mode;
    },
    audio,
    begin,
    localHour,
  };
}
