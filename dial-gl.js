/* WebGL2 hardware-accelerated renderer for Daily Rhythm.
   Renders the exact glass cells (with separable Gaussian blurs), static ring,
   soft ticks, Outfit numeral atlas, and pre-baked static background at full
   1080x1920 stage resolution so interactive dragging and transitions stay
   fluid on mobile Safari without weakening any visual detail. */

(function () {
  "use strict";

  const STAGE_W = 1080;
  const STAGE_H = 1920;

  // Tight bounding box covering ringClip, haloClip, seamLayer, and all visible cells.
  const GLASS_X = 536;
  const GLASS_Y = 440;
  const GLASS_W = 544;
  const GLASS_H = 1040;

  // Tight bounding box covering static ringGlow / ringOuter / ringLine.
  const RING_X = 504;
  const RING_Y = 396;
  const RING_W = 576;
  const RING_H = 1128;

  // Reusable per-cell FBO size (largest cell ~340px + 38px padding on each side).
  const CELL_SZ = 416;
  const STROKE_SZ = CELL_SZ >> 1; // 1/2 scale (208x208) for lip/kiss/edge (sigma 2.1..3.4)
  const GLOW_SZ = 128;            // 1/4 scale of 512px box for rimWide (sigma 20 -> 5.0)
  const GLOW_BOX = 512;
  const HALO_W = GLASS_W >> 1;
  const HALO_H = GLASS_H >> 1;

  const VS_QUAD = `#version 300 es
  in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  const VS_STAGE_RECT = `#version 300 es
  in vec2 aPos;
  uniform vec4 uRect; // x, y, w, h in target pixel coords (top-left origin)
  uniform vec2 uTarget;
  out vec2 vUv;
  void main() {
    vec2 uv = aPos * 0.5 + 0.5;
    vUv = vec2(uv.x, 1.0 - uv.y);
    vec2 px = uRect.xy + uv * uRect.zw;
    vec2 ndc = vec2(px.x / uTarget.x * 2.0 - 1.0, 1.0 - px.y / uTarget.y * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
  }`;

  const FS_BLIT = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uTex;
  uniform float uAlpha;
  out vec4 oCol;
  void main() {
    oCol = texture(uTex, vUv) * uAlpha;
  }`;

  const FS_TINT_BLIT = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uTex;
  uniform sampler2D uMask;
  uniform int uUseMask;
  uniform vec3 uColor;
  uniform float uAlpha;
  out vec4 oCol;
  void main() {
    float a = texture(uTex, vUv).a * uAlpha;
    if (uUseMask != 0) a *= texture(uMask, vUv).a;
    oCol = vec4(uColor * a, a);
  }`;

  const FS_MASKED_BLIT = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uTex;
  uniform sampler2D uMask;
  uniform float uAlpha;
  uniform vec4 uUvRect;
  out vec4 oCol;
  void main() {
    float m = texture(uMask, vUv).a;
    vec2 suv = uUvRect.xy + vUv * uUvRect.zw;
    oCol = texture(uTex, suv) * (uAlpha * m);
  }`;

  // Separable Gaussian blur using bilinear tap pairing (up to 16 half-taps = radius 31).
  const FS_BLUR = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uDir;      // (1/w, 0) or (0, 1/h)
  uniform int uCount;     // number of paired taps (1..16)
  uniform float uOff[16];
  uniform float uWgt[16];
  uniform int uClampEdge;
  out vec4 oCol;
  vec4 sampleTex(vec2 uv) {
    if (uClampEdge == 0 && (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0)) {
      return vec4(0.0);
    }
    return texture(uTex, clamp(uv, 0.0, 1.0));
  }
  void main() {
    vec4 acc = sampleTex(vUv) * uWgt[0];
    for (int i = 1; i < 16; i++) {
      if (i >= uCount) break;
      vec2 d = uDir * uOff[i];
      acc += (sampleTex(vUv + d) + sampleTex(vUv - d)) * uWgt[i];
    }
    oCol = acc;
  }`;

  // Simple triangle fan fill in FBO pixel coords (origin uOrigin, scale uScale).
  const VS_FAN = `#version 300 es
  in vec2 aStage;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  void main() {
    vec2 local = aStage - uOrigin;
    vec2 ndc = vec2(local.x / uSize.x * 2.0 - 1.0, 1.0 - local.y / uSize.y * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
  }`;

  const FS_SOLID_WHITE = `#version 300 es
  precision highp float;
  out vec4 oCol;
  void main() {
    oCol = vec4(1.0);
  }`;

  // Instanced capsule stroke (draws exact anti-aliased round-cap segments with gl.MAX).
  const VS_CAPSULE = `#version 300 es
  in vec2 aCorner; // (-1..1, -1..1)
  in vec4 aSeg;    // (ax, ay, bx, by) in stage coords
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform float uHalfW;
  uniform float uPad;
  out vec2 vStage;
  flat out vec4 vSeg;
  void main() {
    vec2 a = aSeg.xy;
    vec2 b = aSeg.zw;
    vec2 d = b - a;
    float len = max(length(d), 1e-5);
    vec2 dir = d / len;
    vec2 nrm = vec2(-dir.y, dir.x);
    float r = uHalfW + uPad;
    vec2 p = mix(a, b, aCorner.x * 0.5 + 0.5)
           + dir * (aCorner.x * r)
           + nrm * (aCorner.y * r);
    vStage = p;
    vSeg = aSeg;
    vec2 local = p - uOrigin;
    vec2 ndc = vec2(local.x / uSize.x * 2.0 - 1.0, 1.0 - local.y / uSize.y * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
  }`;

  const FS_CAPSULE = `#version 300 es
  precision highp float;
  in vec2 vStage;
  flat in vec4 vSeg;
  uniform float uHalfW;
  uniform float uAa; // ~1.0 stage px per FBO texel
  out vec4 oCol;
  void main() {
    vec2 pa = vStage - vSeg.xy;
    vec2 ba = vSeg.zw - vSeg.xy;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    float dist = length(pa - ba * h);
    float cov = clamp((uHalfW - dist) / uAa + 0.5, 0.0, 1.0);
    oCol = vec4(cov);
  }`;

  // Apply a 2- or 3-stop linear gradient to a stroke coverage mask (premultiplied RGBA).
  const FS_APPLY_LIN_GRAD = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uMask;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform vec2 uP0;
  uniform vec2 uP1;
  uniform vec3 uColor;
  uniform int uStopCount; // 2, 3, or 4
  uniform float uStopOff[4];
  uniform float uStopA[4];
  uniform float uOpacity;
  out vec4 oCol;
  void main() {
    float cov = texture(uMask, vUv).a;
    if (cov <= 0.0001) { oCol = vec4(0.0); return; }
    vec2 p = uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize;
    vec2 d = uP1 - uP0;
    float t = clamp(dot(p - uP0, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
    float a = uStopA[0];
    for (int i = 0; i < 3; i++) {
      if (i + 1 >= uStopCount) break;
      if (t >= uStopOff[i] && t <= uStopOff[i + 1]) {
        float f = (t - uStopOff[i]) / max(uStopOff[i + 1] - uStopOff[i], 1e-6);
        a = mix(uStopA[i], uStopA[i + 1], f);
        break;
      }
      if (t > uStopOff[i + 1]) a = uStopA[i + 1];
    }
    float outA = cov * a * uOpacity;
    oCol = vec4(uColor * outA, outA);
  }`;

  // Single-pass cell interior shader: fill + shade + cool + hub + coolHub + sheen + lift!
  const FS_CELL_BODY = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uMask;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform vec4 uFill;        // rgb, alpha
  uniform vec4 uShadePts;    // x1,y1,x2,y2
  uniform float uShadeOp;
  uniform vec4 uCoolPts;     // x1,y1,x2,y2
  uniform float uCoolOp;
  uniform vec4 uHubPts;      // x1,y1,x2,y2
  uniform vec3 uHubOff;      // 3 stop offsets
  uniform vec3 uHubA;        // 3 stop opacities
  uniform float uHubOp;
  uniform vec4 uCoolHubPts;  // x1,y1,x2,y2
  uniform float uCoolHubOp;
  uniform vec4 uSheenPts;    // x1,y1,x2,y2
  uniform float uSheenOp;
  uniform vec3 uLift;        // cx, cy, r
  uniform float uLiftOp;
  out vec4 oCol;

  float linT(vec2 p, vec4 pts) {
    vec2 d = pts.zw - pts.xy;
    return clamp(dot(p - pts.xy, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
  }

  vec4 over(vec4 dst, vec3 srcRgb, float srcA) {
    vec4 s = vec4(srcRgb * srcA, srcA);
    return s + dst * (1.0 - srcA);
  }

  void main() {
    float m = texture(uMask, vUv).a;
    if (m <= 0.0001) { oCol = vec4(0.0); return; }
    vec2 p = uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize;

    // 1. Base glass fill
    vec4 acc = vec4(uFill.rgb * uFill.a, uFill.a);

    // 2. Shade (upper neighbour darkening)
    if (uShadeOp > 0.0005) {
      float t = linT(p, uShadePts);
      float a = t <= 0.5 ? 0.0 : (t - 0.5) * 2.0;
      acc = over(acc, vec3(70.0, 24.0, 24.0) / 255.0, a * uShadeOp);
    }

    // 3. Cool (lower neighbour cool wash)
    if (uCoolOp > 0.0005) {
      float t = linT(p, uCoolPts);
      vec3 c0 = vec3(200.0, 224.0, 244.0) / 255.0;
      vec3 c1 = vec3(206.0, 216.0, 234.0) / 255.0;
      vec3 c2 = vec3(212.0, 214.0, 232.0) / 255.0;
      vec3 col;
      float a;
      if (t < 0.12) {
        float f = t / 0.12;
        col = c0; a = mix(0.0, 0.08, f);
      } else if (t < 0.42) {
        float f = (t - 0.12) / 0.30;
        col = c0; a = mix(0.08, 0.48, f);
      } else if (t < 0.70) {
        float f = (t - 0.42) / 0.28;
        col = mix(c0, c1, f); a = mix(0.48, 0.56, f);
      } else {
        float f = (t - 0.70) / 0.30;
        col = mix(c1, c2, f); a = mix(0.56, 0.64, f);
      }
      acc = over(acc, col, a * uCoolOp);
    }

    // 4. Hub light (transition half-active highlight)
    if (uHubOp > 0.0005) {
      float t = linT(p, uHubPts);
      float a;
      if (t <= uHubOff.x) {
        a = uHubA.x;
      } else if (t <= uHubOff.y) {
        a = mix(uHubA.x, uHubA.y, (t - uHubOff.x) / max(uHubOff.y - uHubOff.x, 1e-6));
      } else {
        a = mix(uHubA.y, uHubA.z, (t - uHubOff.y) / max(uHubOff.z - uHubOff.y, 1e-6));
      }
      acc = over(acc, vec3(255.0, 232.0, 224.0) / 255.0, a * uHubOp);
    }

    // 5. Cool hub
    if (uCoolHubOp > 0.0005) {
      float t = linT(p, uCoolHubPts);
      float a = t < 0.5 ? mix(0.42, 0.16, t / 0.5) : mix(0.16, 0.0, (t - 0.5) / 0.5);
      acc = over(acc, vec3(196.0, 226.0, 248.0) / 255.0, a * uCoolHubOp);
    }

    // 6. Sheen bands (active cell)
    if (uSheenOp > 0.0005) {
      float t = linT(p, uSheenPts);
      vec3 cw = vec3(255.0, 244.0, 240.0) / 255.0;
      vec3 cd = vec3(150.0, 70.0, 66.0) / 255.0;
      vec3 col = cw;
      float a = 0.0;
      if (t >= 0.20 && t < 0.32) {
        col = cw; a = mix(0.0, 0.10, (t - 0.20) / 0.12);
      } else if (t >= 0.32 && t < 0.44) {
        col = cw; a = mix(0.10, 0.0, (t - 0.32) / 0.12);
      } else if (t >= 0.44 && t < 0.60) {
        float f = (t - 0.44) / 0.16;
        col = mix(cw, cd, f); a = mix(0.0, 0.07, f);
      } else if (t >= 0.60 && t < 0.74) {
        col = cd; a = mix(0.07, 0.0, (t - 0.60) / 0.14);
      }
      if (a > 0.0001) acc = over(acc, col, a * uSheenOp);
    }

    // 7. Milky lift (transition half-active radial highlight)
    if (uLiftOp > 0.0005) {
      float t = clamp(length(p - uLift.xy) / uLift.z, 0.0, 1.0);
      float a = t < 0.55 ? mix(1.0, 0.5, t / 0.55) : mix(0.5, 0.0, (t - 0.55) / 0.45);
      acc = over(acc, vec3(238.0, 234.0, 238.0) / 255.0, a * uLiftOp);
    }

    oCol = acc * m;
  }`;

  // Spill radial gradient clipped to ringClip.
  const FS_SPILL = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform vec2 uCenter; // ring center
  uniform float uRingR;
  uniform vec2 uSpillPos;
  uniform float uSpillR;
  uniform float uAlpha;
  out vec4 oCol;
  void main() {
    vec2 p = uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize;
    float rd = length(p - uCenter);
    float clip = clamp(uRingR - rd + 0.5, 0.0, 1.0);
    if (clip <= 0.0) { oCol = vec4(0.0); return; }
    float t = clamp(length(p - uSpillPos) / uSpillR, 0.0, 1.0);
    vec3 c0 = vec3(255.0, 186.0, 160.0) / 255.0;
    vec3 c1 = vec3(255.0, 176.0, 152.0) / 255.0;
    vec3 c2 = vec3(255.0, 170.0, 148.0) / 255.0;
    vec3 col = t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, (t - 0.5) * 2.0);
    float a = t < 0.5 ? mix(0.30, 0.13, t * 2.0) : mix(0.13, 0.0, (t - 0.5) * 2.0);
    float outA = a * uAlpha * clip;
    oCol = vec4(col * outA, outA);
  }`;

  // Composite blurred halo through haloClip (r <= 356), haloFade radial mask, and (1 - allCellsMask).
  const FS_HALO_COMP = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uHalo;
  uniform sampler2D uAllCells;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform vec2 uCenter;
  uniform float uHaloR;
  uniform float uAlpha;
  out vec4 oCol;
  void main() {
    vec2 p = uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize;
    float rd = length(p - uCenter);
    float clip = clamp(uHaloR - rd + 0.5, 0.0, 1.0);
    if (clip <= 0.0) { oCol = vec4(0.0); return; }
    float f = rd / 360.0;
    float fade = 0.0;
    if (f >= 0.33 && f < 0.42) fade = (f - 0.33) / 0.09;
    else if (f >= 0.42 && f <= 0.93) fade = 1.0;
    else if (f > 0.93 && f < 0.975) fade = 1.0 - (f - 0.93) / 0.045;
    float hole = 1.0 - texture(uAllCells, vUv).a;
    float m = clip * fade * hole;
    if (m <= 0.0001) { oCol = vec4(0.0); return; }
    float a = texture(uHalo, vUv).a * uAlpha * m;
    vec3 col = vec3(255.0, 228.0, 220.0) / 255.0;
    oCol = vec4(col * a, a);
  }`;

  // Composite blurred seam clipped to ringClip.
  const FS_SEAM_COMP = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform vec2 uCenter;
  uniform float uRingR;
  out vec4 oCol;
  void main() {
    vec2 p = uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize;
    float clip = clamp(uRingR - length(p - uCenter) + 0.5, 0.0, 1.0);
    oCol = texture(uTex, vUv) * clip;
  }`;

  // Static ring generator (pre-blur) for ringGlow, ringOuter, or ringLine.
  const FS_RING_ARC = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform vec2 uCenter;
  uniform float uRadius;
  uniform float uHalfW;
  uniform vec3 uColor;
  uniform float uBaseAlpha;
  uniform float uFade[11];
  out vec4 oCol;
  float ringAlpha(float devDeg) {
    float t = clamp(abs(devDeg) / 10.0, 0.0, 9.999);
    int i = int(floor(t));
    return mix(uFade[i], uFade[i + 1], fract(t));
  }
  void main() {
    vec2 p = uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize;
    vec2 d = p - uCenter;
    float r = length(d);
    float covR = clamp(uHalfW - abs(r - uRadius) + 0.5, 0.0, 1.0);
    if (covR <= 0.0) { oCol = vec4(0.0); return; }
    float a = degrees(atan(-d.y, d.x));
    if (a < 0.0) a += 360.0;
    if (a < 76.0 || a > 284.06) { oCol = vec4(0.0); return; }
    float fade = ringAlpha(a - 180.0);
    float alpha = uBaseAlpha * fade * covR;
    oCol = vec4(uColor * alpha, alpha);
  }`;

  const FS_RING_CLIP = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uTex;
  uniform vec2 uOrigin;
  uniform vec2 uSize;
  uniform vec2 uCenter;
  uniform float uRingR;
  uniform int uMode; // 0: no clip, 1: inside ringClip, 2: outside outsideClip
  out vec4 oCol;
  void main() {
    vec2 p = uOrigin + vec2(vUv.x, 1.0 - vUv.y) * uSize;
    float rd = length(p - uCenter);
    float clip = 1.0;
    if (uMode == 1) clip = clamp(uRingR - rd + 0.5, 0.0, 1.0);
    else if (uMode == 2) clip = clamp(rd - uRingR + 0.5, 0.0, 1.0);
    oCol = texture(uTex, vUv) * clip;
  }`;

  // Instanced soft ticks with analytical Gaussian softness (sigma = 0.55, matching tickSoft).
  const VS_TICK = `#version 300 es
  in vec2 aCorner;
  in vec4 aSeg;    // x1, y1, x2, y2
  in vec2 aStyle;  // halfW, opacity
  out vec2 vStage;
  flat out vec4 vSeg;
  flat out vec2 vStyle;
  void main() {
    vec2 a = aSeg.xy;
    vec2 b = aSeg.zw;
    vec2 d = b - a;
    float len = max(length(d), 1e-5);
    vec2 dir = d / len;
    vec2 nrm = vec2(-dir.y, dir.x);
    float r = aStyle.x + 2.5;
    vec2 p = mix(a, b, aCorner.x * 0.5 + 0.5)
           + dir * (aCorner.x * r)
           + nrm * (aCorner.y * r);
    vStage = p;
    vSeg = aSeg;
    vStyle = aStyle;
    vec2 ndc = vec2(p.x / 1080.0 * 2.0 - 1.0, 1.0 - p.y / 1920.0 * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
  }`;

  const FS_TICK = `#version 300 es
  precision highp float;
  in vec2 vStage;
  flat in vec4 vSeg;
  flat in vec2 vStyle;
  out vec4 oCol;
  float erfApprox(float x) {
    float s = sign(x);
    float a = abs(x);
    float t = 1.0 / (1.0 + 0.3275911 * a);
    float y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
    return s * y;
  }
  void main() {
    vec2 pa = vStage - vSeg.xy;
    vec2 ba = vSeg.zw - vSeg.xy;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    float dist = length(pa - ba * h);
    // Convolution of a rounded segment of half-width r with Gaussian sigma=0.55.
    const float invS2 = 1.0 / (0.55 * 1.41421356);
    float cov = 0.5 * (erfApprox((vStyle.x - dist) * invS2) + erfApprox((vStyle.x + dist) * invS2));
    // Smooth the rounded ends with 1D radial falloff matching 2D blur of cap.
    float endDist = length(pa - ba * h) - vStyle.x;
    float capCov = 0.5 * (1.0 - erfApprox(endDist * invS2));
    float a = min(cov, capCov) * vStyle.y;
    if (a <= 0.0005) discard;
    oCol = vec4(a);
  }`;

  // Rotated label quads from pre-rendered 2x Outfit font atlas.
  const VS_LABEL = `#version 300 es
  in vec2 aPos;   // stage xy
  in vec2 aUv;
  in float aAlpha;
  out vec2 vUv;
  out float vAlpha;
  void main() {
    vUv = aUv;
    vAlpha = aAlpha;
    vec2 ndc = vec2(aPos.x / 1080.0 * 2.0 - 1.0, 1.0 - aPos.y / 1920.0 * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
  }`;

  const FS_LABEL = `#version 300 es
  precision highp float;
  in vec2 vUv;
  in float vAlpha;
  uniform sampler2D uAtlas;
  out vec4 oCol;
  void main() {
    oCol = texture(uAtlas, vUv) * vAlpha;
  }`;

  // Static background compositor (matches CSS scale(1.01) + plus-lighter + tone + overlay grain).
  const FS_BG_SCALE = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uTex;
  uniform float uScale;
  out vec4 oCol;
  void main() {
    vec2 uv = (vUv - 0.5) / uScale + 0.5;
    oCol = texture(uTex, clamp(uv, 0.0, 1.0));
  }`;

  const FS_BG_COMP = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform sampler2D uSky;
  uniform sampler2D uFog;
  uniform sampler2D uShaft;
  uniform sampler2D uEdges;
  uniform sampler2D uTone;
  uniform sampler2D uGrain;
  uniform int uHasGrain;
  out vec4 oCol;
  float ov(float b, float s) {
    return b < 0.5 ? (2.0 * b * s) : (1.0 - 2.0 * (1.0 - b) * (1.0 - s));
  }
  void main() {
    vec3 col = texture(uSky, vUv).rgb;
    col = clamp(col + texture(uFog, vUv).rgb, 0.0, 1.0);
    col = clamp(col + texture(uShaft, vUv).rgb, 0.0, 1.0);
    col = clamp(col + texture(uEdges, vUv).rgb, 0.0, 1.0);
    vec4 tone = texture(uTone, vUv);
    // tone is premultiplied after Gaussian blur
    col = tone.rgb + col * (1.0 - tone.a);
    if (uHasGrain != 0) {
      vec2 guv = fract(vec2(vUv.x * 1080.0, (1.0 - vUv.y) * 1920.0) / 220.0);
      vec3 g = texture(uGrain, guv).rgb;
      vec3 blended = vec3(ov(col.r, g.r), ov(col.g, g.g), ov(col.b, g.b));
      col = mix(col, blended, 0.03);
    }
    oCol = vec4(col, 1.0);
  }`;

  // Precompute bilinear-paired separable Gaussian kernel.
  const kernelCache = new Map();
  function gaussianKernel(sigma) {
    const key = Math.round(sigma * 100);
    if (kernelCache.has(key)) return kernelCache.get(key);
    if (sigma < 0.05) {
      const k = { count: 1, off: new Float32Array(16), wgt: new Float32Array(16) };
      k.wgt[0] = 1;
      kernelCache.set(key, k);
      return k;
    }
    const radius = Math.min(30, Math.max(1, Math.ceil(sigma * 3)));
    const raw = new Float64Array(radius + 1);
    let sum = 1;
    raw[0] = 1;
    const inv2s2 = 1 / (2 * sigma * sigma);
    for (let i = 1; i <= radius; i++) {
      const w = Math.exp(-i * i * inv2s2);
      raw[i] = w;
      sum += 2 * w;
    }
    for (let i = 0; i <= radius; i++) raw[i] /= sum;

    const off = new Float32Array(16);
    const wgt = new Float32Array(16);
    off[0] = 0;
    wgt[0] = raw[0];
    let count = 1;
    for (let i = 1; i <= radius && count < 16; i += 2) {
      const w1 = raw[i];
      const w2 = i + 1 <= radius ? raw[i + 1] : 0;
      const w = w1 + w2;
      if (w > 1e-7) {
        off[count] = (i * w1 + (i + 1) * w2) / w;
        wgt[count] = w;
        count++;
      }
    }
    const k = { count, off, wgt };
    kernelCache.set(key, k);
    return k;
  }

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const msg = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error(`Shader error: ${msg}`);
    }
    return sh;
  }

  function link(gl, vsSrc, fsSrc) {
    const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const msg = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error(`Program link error: ${msg}`);
    }
    const loc = Object.create(null);
    const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(prog, i);
      const name = info.name.replace(/\[0\]$/, "");
      loc[name] = gl.getUniformLocation(prog, name);
    }
    return { prog, loc };
  }

  function createFbo(gl, w, h, clampToEdge = true) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = clampToEdge ? gl.CLAMP_TO_EDGE : gl.REPEAT;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, w, h };
  }

  function sampleCellBeziers(beziers, steps) {
    const pts = [];
    for (let s = 0; s < beziers.length; s++) {
      const [p0, c1, c2, p3] = beziers[s];
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const u = 1 - t;
        const u2 = u * u;
        const t2 = t * t;
        const b0 = u2 * u;
        const b1 = 3 * u2 * t;
        const b2 = 3 * u * t2;
        const b3 = t2 * t;
        pts.push(
          b0 * p0[0] + b1 * c1[0] + b2 * c2[0] + b3 * p3[0],
          b0 * p0[1] + b1 * c1[1] + b2 * c2[1] + b3 * p3[1],
        );
      }
    }
    return pts;
  }

  window.createDialGL = function createDialGL(canvas, api) {
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;

    canvas.width = STAGE_W;
    canvas.height = STAGE_H;

    let P;
    try {
      P = {
        blit: link(gl, VS_STAGE_RECT, FS_BLIT),
        tintBlit: link(gl, VS_QUAD, FS_TINT_BLIT),
        maskedBlit: link(gl, VS_QUAD, FS_MASKED_BLIT),
        blur: link(gl, VS_QUAD, FS_BLUR),
        fan: link(gl, VS_FAN, FS_SOLID_WHITE),
        capsule: link(gl, VS_CAPSULE, FS_CAPSULE),
        applyLinGrad: link(gl, VS_QUAD, FS_APPLY_LIN_GRAD),
        cellBody: link(gl, VS_QUAD, FS_CELL_BODY),
        spill: link(gl, VS_QUAD, FS_SPILL),
        haloComp: link(gl, VS_QUAD, FS_HALO_COMP),
        seamComp: link(gl, VS_QUAD, FS_SEAM_COMP),
        ringArc: link(gl, VS_QUAD, FS_RING_ARC),
        ringClip: link(gl, VS_QUAD, FS_RING_CLIP),
        tick: link(gl, VS_TICK, FS_TICK),
        label: link(gl, VS_LABEL, FS_LABEL),
        bgScale: link(gl, VS_QUAD, FS_BG_SCALE),
        bgComp: link(gl, VS_QUAD, FS_BG_COMP),
      };
    } catch (err) {
      console.error("DialGL init failed:", err);
      return null;
    }

    // Shared fullscreen quad VAO
    const quadVao = gl.createVertexArray();
    gl.bindVertexArray(quadVao);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Fan VAO (8 Beziers * 14 steps = 112 boundary vertices + center + closing vertex)
    const STEPS = 14;
    const NUM_SEGS = 8 * STEPS;
    const fanData = new Float32Array((NUM_SEGS + 2) * 2);
    const fanVao = gl.createVertexArray();
    gl.bindVertexArray(fanVao);
    const fanBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, fanBuf);
    gl.bufferData(gl.ARRAY_BUFFER, fanData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Instanced capsule VAO
    const segData = new Float32Array(NUM_SEGS * 4);
    const capVao = gl.createVertexArray();
    gl.bindVertexArray(capVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const segBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
    gl.bufferData(gl.ARRAY_BUFFER, segData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    // Instanced tick VAO (up to 96 ticks)
    const tickInstData = new Float32Array(96 * 6);
    const tickVao = gl.createVertexArray();
    gl.bindVertexArray(tickVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tickBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, tickBuf);
    gl.bufferData(gl.ARRAY_BUFFER, tickInstData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16);
    gl.vertexAttribDivisor(2, 1);

    // Label quads VAO (24 labels * 6 vertices * 5 floats)
    const labelVerts = new Float32Array(24 * 6 * 5);
    const labelVao = gl.createVertexArray();
    gl.bindVertexArray(labelVao);
    const labelBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, labelBuf);
    gl.bufferData(gl.ARRAY_BUFFER, labelVerts.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);

    gl.bindVertexArray(null);

    // FBOs
    const fboGlass = createFbo(gl, GLASS_W, GLASS_H);
    const fboAllCells = createFbo(gl, GLASS_W, GLASS_H);
    const fboHaloA = createFbo(gl, HALO_W, HALO_H);
    const fboHaloB = createFbo(gl, HALO_W, HALO_H);
    const fboSeamA = createFbo(gl, HALO_W, HALO_H);
    const fboSeamB = createFbo(gl, HALO_W, HALO_H);
    const fboSeamAcc = createFbo(gl, HALO_W, HALO_H);
    const fboCellMask = createFbo(gl, CELL_SZ, CELL_SZ);
    const fboCellA = createFbo(gl, CELL_SZ, CELL_SZ);
    const fboCellB = createFbo(gl, CELL_SZ, CELL_SZ);
    const fboStrokeA = createFbo(gl, STROKE_SZ, STROKE_SZ);
    const fboStrokeB = createFbo(gl, STROKE_SZ, STROKE_SZ);
    const fboGlowA = createFbo(gl, GLOW_SZ, GLOW_SZ);
    const fboGlowB = createFbo(gl, GLOW_SZ, GLOW_SZ);
    const fboRing = createFbo(gl, RING_W, RING_H);

    function setBlendOver() {
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    function setBlendMax() {
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.blendFunc(gl.ONE, gl.ONE);
    }

    function setBlendNone() {
      gl.disable(gl.BLEND);
    }

    function clearFbo(fbo) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fbo);
      gl.viewport(0, 0, fbo.w, fbo.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }

    function runBlur(src, tmp, dst, sigma, clampEdge = 0) {
      const k = gaussianKernel(sigma);
      gl.useProgram(P.blur.prog);
      gl.bindVertexArray(quadVao);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(P.blur.loc.uTex, 0);
      gl.uniform1i(P.blur.loc.uCount, k.count);
      gl.uniform1fv(P.blur.loc.uOff, k.off);
      gl.uniform1fv(P.blur.loc.uWgt, k.wgt);
      gl.uniform1i(P.blur.loc.uClampEdge, clampEdge);
      setBlendNone();

      // Horizontal
      gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.fbo);
      gl.viewport(0, 0, tmp.w, tmp.h);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform2f(P.blur.loc.uDir, 1 / src.w, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Vertical
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, tmp.tex);
      gl.uniform2f(P.blur.loc.uDir, 0, 1 / tmp.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function drawCapsules(fbo, segCount, originX, originY, sizeW, sizeH, halfW, aa, clearFirst = true) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fbo);
      gl.viewport(0, 0, fbo.w, fbo.h);
      if (clearFirst) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      setBlendMax();
      gl.useProgram(P.capsule.prog);
      gl.bindVertexArray(capVao);
      gl.uniform2f(P.capsule.loc.uOrigin, originX, originY);
      gl.uniform2f(P.capsule.loc.uSize, sizeW, sizeH);
      gl.uniform1f(P.capsule.loc.uHalfW, halfW);
      gl.uniform1f(P.capsule.loc.uPad, aa + 1.0);
      gl.uniform1f(P.capsule.loc.uAa, aa);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, segCount);
    }

    function drawFilledMask(fbo, originX, originY, sizeW, sizeH, clearFirst = true) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.fbo);
      gl.viewport(0, 0, fbo.w, fbo.h);
      if (clearFirst) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      // Solid interior fan + 1px anti-aliased boundary stroke with MAX blending.
      setBlendMax();
      gl.useProgram(P.fan.prog);
      gl.bindVertexArray(fanVao);
      gl.uniform2f(P.fan.loc.uOrigin, originX, originY);
      gl.uniform2f(P.fan.loc.uSize, sizeW, sizeH);
      gl.drawArrays(gl.TRIANGLE_FAN, 0, NUM_SEGS + 2);

      // Analytical 1px edge anti-aliasing along the contour
      gl.useProgram(P.capsule.prog);
      gl.bindVertexArray(capVao);
      gl.uniform2f(P.capsule.loc.uOrigin, originX, originY);
      gl.uniform2f(P.capsule.loc.uSize, sizeW, sizeH);
      gl.uniform1f(P.capsule.loc.uHalfW, 0.0);
      gl.uniform1f(P.capsule.loc.uPad, 1.5);
      gl.uniform1f(P.capsule.loc.uAa, 1.0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NUM_SEGS);
    }

    // Bake static ringLayer ONCE at startup into fboRing (RING_W x RING_H).
    function bakeStaticRing() {
      const tmpA = createFbo(gl, RING_W, RING_H);
      const tmpB = createFbo(gl, RING_W, RING_H);
      const tmpC = createFbo(gl, RING_W, RING_H);
      const fadeArr = new Float32Array(api.RING_FADE);
      clearFbo(fboRing);

      function renderRingPart(radius, halfW, rgb, baseAlpha, sigma, clipMode) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, tmpA.fbo);
        gl.viewport(0, 0, RING_W, RING_H);
        setBlendNone();
        gl.useProgram(P.ringArc.prog);
        gl.bindVertexArray(quadVao);
        gl.uniform2f(P.ringArc.loc.uOrigin, RING_X, RING_Y);
        gl.uniform2f(P.ringArc.loc.uSize, RING_W, RING_H);
        gl.uniform2f(P.ringArc.loc.uCenter, api.CFG.cx, api.CFG.cy);
        gl.uniform1f(P.ringArc.loc.uRadius, radius);
        gl.uniform1f(P.ringArc.loc.uHalfW, halfW);
        gl.uniform3f(P.ringArc.loc.uColor, rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
        gl.uniform1f(P.ringArc.loc.uBaseAlpha, baseAlpha);
        gl.uniform1fv(P.ringArc.loc.uFade, fadeArr);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        runBlur(tmpA, tmpB, tmpC, sigma, 0);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboRing.fbo);
        gl.viewport(0, 0, RING_W, RING_H);
        setBlendOver();
        gl.useProgram(P.ringClip.prog);
        gl.bindVertexArray(quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tmpC.tex);
        gl.uniform1i(P.ringClip.loc.uTex, 0);
        gl.uniform2f(P.ringClip.loc.uOrigin, RING_X, RING_Y);
        gl.uniform2f(P.ringClip.loc.uSize, RING_W, RING_H);
        gl.uniform2f(P.ringClip.loc.uCenter, api.CFG.cx, api.CFG.cy);
        gl.uniform1f(P.ringClip.loc.uRingR, api.CFG.r);
        gl.uniform1i(P.ringClip.loc.uMode, clipMode);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 1. ringGlow (r - 12, width 44, blur 14, clipped inside ringClip)
      renderRingPart(api.CFG.r - 12, 22, [255, 236, 230], 0.09, 14, 1);
      // 2. ringOuter (r + 5, width 16, blur 5, clipped outside ringClip)
      renderRingPart(api.CFG.r + api.CFG.ringOuterOffset, api.CFG.ringOuterWidth * 0.5, [255, 228, 214], api.CFG.ringOuterGain, 5, 2);
      // 3. ringLine (r, width 3.6, blur 0.9, unclipped)
      renderRingPart(api.CFG.r, 1.8, [255, 255, 255], 0.88, 0.9, 0);

      for (const f of [tmpA, tmpB, tmpC]) {
        gl.deleteFramebuffer(f.fbo);
        gl.deleteTexture(f.tex);
      }
    }
    bakeStaticRing();

    // Bake static background (sky + fog + shaft + edges + tone + grain) onto target 2D canvas.
    function bakeBackground(targetCanvas, sources, grainImg) {
      function uploadCanvas(el, premul) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, el);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        return tex;
      }

      const halfA = createFbo(gl, 540, 960);
      const halfB = createFbo(gl, 540, 960);
      const temps = [halfA, halfB];

      function blurAndScaleLayer(el, sigmaStage, premul) {
        const srcTex = uploadCanvas(el, premul);
        // Scale 1.01 into half-res (540x960) and blur at sigmaStage * 0.5.
        const out = createFbo(gl, 540, 960);
        temps.push(out);
        gl.bindFramebuffer(gl.FRAMEBUFFER, halfA.fbo);
        gl.viewport(0, 0, 540, 960);
        setBlendNone();
        gl.useProgram(P.bgScale.prog);
        gl.bindVertexArray(quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, srcTex);
        gl.uniform1i(P.bgScale.loc.uTex, 0);
        gl.uniform1f(P.bgScale.loc.uScale, 1.01);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.deleteTexture(srcTex);

        runBlur(halfA, halfB, out, sigmaStage * 0.5, 1);
        return out;
      }

      const tSky = blurAndScaleLayer(sources.sky, 2.0, false);
      const tFog = blurAndScaleLayer(sources.fog, 3.0, false);
      const tShaft = blurAndScaleLayer(sources.shaft, 3.0, false);
      const tEdges = blurAndScaleLayer(sources.edges, 1.2, false);
      const tTone = blurAndScaleLayer(sources.tone, 3.0, true);

      let grainTex = null;
      if (grainImg && grainImg.complete && grainImg.naturalWidth > 0) {
        grainTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, grainTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, grainImg);
      }

      // Render final composite to the main WebGL canvas and copy once to targetCanvas.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, STAGE_W, STAGE_H);
      setBlendNone();
      gl.useProgram(P.bgComp.prog);
      gl.bindVertexArray(quadVao);
      const binds = [
        ["uSky", tSky.tex, 0],
        ["uFog", tFog.tex, 1],
        ["uShaft", tShaft.tex, 2],
        ["uEdges", tEdges.tex, 3],
        ["uTone", tTone.tex, 4],
      ];
      for (const [name, tex, unit] of binds) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(P.bgComp.loc[name], unit);
      }
      if (grainTex) {
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, grainTex);
        gl.uniform1i(P.bgComp.loc.uGrain, 5);
        gl.uniform1i(P.bgComp.loc.uHasGrain, 1);
      } else {
        gl.uniform1i(P.bgComp.loc.uHasGrain, 0);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      targetCanvas.width = STAGE_W;
      targetCanvas.height = STAGE_H;
      const ctx2d = targetCanvas.getContext("2d", { alpha: false });
      ctx2d.drawImage(canvas, 0, 0);

      for (const f of temps) {
        gl.deleteFramebuffer(f.fbo);
        gl.deleteTexture(f.tex);
      }
      if (grainTex) gl.deleteTexture(grainTex);
    }

    // Build 2x crisp Outfit label atlas (24 hours x 2 weights: 400 and 500).
    let labelAtlasTex = null;
    const ATLAS_CELL_W = 240;
    const ATLAS_CELL_H = 100;
    const ATLAS_COLS = 6;
    const ATLAS_ROWS = 8; // 0..3 = weight 400 (24 hours), 4..7 = weight 500 (24 hours)
    const ATLAS_W = ATLAS_COLS * ATLAS_CELL_W; // 1440
    const ATLAS_H = ATLAS_ROWS * ATLAS_CELL_H; // 800
    const ATLAS_FONT_PX = 80; // rendered at 2x of max 40px font-size

    function rebuildLabelAtlas() {
      const c = document.createElement("canvas");
      c.width = ATLAS_W;
      c.height = ATLAS_H;
      const g = c.getContext("2d");
      g.clearRect(0, 0, ATLAS_W, ATLAS_H);
      g.fillStyle = "#ffffff";
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      for (let wIdx = 0; wIdx < 2; wIdx++) {
        const weight = wIdx === 0 ? "400" : "500";
        g.font = `${weight} ${ATLAS_FONT_PX}px "Outfit", "Avenir Next", "Segoe UI", sans-serif`;
        const m0 = g.measureText("0");
        const digitW = m0.width;
        const colonW = g.measureText(":").width;
        const sp = ATLAS_FONT_PX * 0.035;
        const capShift = (m0.actualBoundingBoxAscent - m0.actualBoundingBoxDescent) * 0.5;
        const slotW = [digitW, digitW, colonW, digitW, digitW];
        const totalW = slotW.reduce((a, b) => a + b, 0) + sp * 4;
        for (let h = 0; h < 24; h++) {
          const col = h % ATLAS_COLS;
          const row = wIdx * 4 + Math.floor(h / ATLAS_COLS);
          const cx = (col + 0.5) * ATLAS_CELL_W;
          const cy = (row + 0.5) * ATLAS_CELL_H + capShift;
          const text = `${api.pad(h)}:00`;
          let x = cx - totalW * 0.5;
          for (let k = 0; k < 5; k++) {
            g.fillText(text[k], x + slotW[k] * 0.5, cy);
            x += slotW[k] + sp;
          }
        }
      }
      if (!labelAtlasTex) labelAtlasTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, labelAtlasTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    rebuildLabelAtlas();

    function uploadCellGeometry(pts) {
      let cx = 0;
      let cy = 0;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < NUM_SEGS; i++) {
        const x = pts[i * 2];
        const y = pts[i * 2 + 1];
        cx += x;
        cy += y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      cx /= NUM_SEGS;
      cy /= NUM_SEGS;

      fanData[0] = cx;
      fanData[1] = cy;
      for (let i = 0; i < NUM_SEGS; i++) {
        const x0 = pts[i * 2];
        const y0 = pts[i * 2 + 1];
        const j = (i + 1) % NUM_SEGS;
        const x1 = pts[j * 2];
        const y1 = pts[j * 2 + 1];
        fanData[(i + 1) * 2] = x0;
        fanData[(i + 1) * 2 + 1] = y0;
        segData[i * 4] = x0;
        segData[i * 4 + 1] = y0;
        segData[i * 4 + 2] = x1;
        segData[i * 4 + 3] = y1;
      }
      fanData[(NUM_SEGS + 1) * 2] = pts[0];
      fanData[(NUM_SEGS + 1) * 2 + 1] = pts[1];

      gl.bindBuffer(gl.ARRAY_BUFFER, fanBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, fanData);
      gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, segData);

      return {
        ox: Math.floor((minX + maxX) * 0.5 - CELL_SZ * 0.5),
        oy: Math.floor((minY + maxY) * 0.5 - CELL_SZ * 0.5),
      };
    }

    function applyLinearGrad(maskFbo, dstFbo, ox, oy, sw, sh, p0, p1, rgb, stopOff, stopA, stopCount, opacity) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo.fbo);
      gl.viewport(0, 0, dstFbo.w, dstFbo.h);
      setBlendNone();
      gl.useProgram(P.applyLinGrad.prog);
      gl.bindVertexArray(quadVao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, maskFbo.tex);
      gl.uniform1i(P.applyLinGrad.loc.uMask, 0);
      gl.uniform2f(P.applyLinGrad.loc.uOrigin, ox, oy);
      gl.uniform2f(P.applyLinGrad.loc.uSize, sw, sh);
      gl.uniform2f(P.applyLinGrad.loc.uP0, p0[0], p0[1]);
      gl.uniform2f(P.applyLinGrad.loc.uP1, p1[0], p1[1]);
      gl.uniform3f(P.applyLinGrad.loc.uColor, rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
      gl.uniform1i(P.applyLinGrad.loc.uStopCount, stopCount);
      gl.uniform1fv(P.applyLinGrad.loc.uStopOff, stopOff);
      gl.uniform1fv(P.applyLinGrad.loc.uStopA, stopA);
      gl.uniform1f(P.applyLinGrad.loc.uOpacity, opacity);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    const stopOff4 = new Float32Array(4);
    const stopA4 = new Float32Array(4);
    const seamSegData = new Float32Array(4);

    let lastGlassFrac = NaN;

    // Render all glass layers (spill, halo, seam, cells) into fboGlass for a given kf.
    function renderGlassFbo(kf) {
      const frac = ((kf % 1) + 1) % 1;
      if (Math.abs(frac - lastGlassFrac) < 1e-5) return;
      lastGlassFrac = frac;

      const CFG = api.CFG;
      const items = [];
      for (let i = 0; i < 8; i++) {
        const rd = api.ringDelta(i, kf);
        if (Math.abs(rd) > 2.65) continue;
        const s = api.smooth(1 - Math.abs(rd));
        const th = 180 - rd * 45;
        const dOut = api.lerp(CFG.dOut + (th < 180 ? CFG.dOutUpperFar : 0), CFG.dOutActive, s);
        const gk = th > 180 ? 1 - s : 0;
        const uk = th < 180 ? 1 - s : 0;
        const nearActive = api.clamp((th - 112.5) / 22.5, 0, 1);
        const grow = [
          CFG.growLowerIn * gk + CFG.growUpperIn * uk,
          CFG.growLowerOut * gk + CFG.growActiveOut * s + CFG.growUpperOut * uk,
        ];
        const beziers = api.cellBeziers(
          th,
          dOut,
          api.lerp(th < 180 ? CFG.bulgeOutUpper : CFG.bulgeOutFar, CFG.bulgeOutActive, s),
          grow,
          [CFG.growUpperMIn * uk * nearActive, CFG.growUpperMOut * uk * nearActive],
          [1, api.lerp(1, CFG.upperLowerOutRadius, uk), 1, 1],
        );
        const pts = sampleCellBeziers(beziers, STEPS);
        items.push({ i, rd, s, th, dOut, pts });
      }
      items.sort((a, b) => Math.abs(b.rd) - Math.abs(a.rd));

      clearFbo(fboGlass);

      // 1. Spill layer (at most 2 cells with s > 0)
      for (const it of items) {
        const op = CFG.spillGain * it.s;
        if (op <= 0.0005) continue;
        const thr = (it.th * Math.PI) / 180;
        const sx = CFG.cx + Math.cos(thr) * 262;
        const sy = CFG.cy - Math.sin(thr) * 262;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fboGlass.fbo);
        gl.viewport(0, 0, GLASS_W, GLASS_H);
        setBlendOver();
        gl.useProgram(P.spill.prog);
        gl.bindVertexArray(quadVao);
        gl.uniform2f(P.spill.loc.uOrigin, GLASS_X, GLASS_Y);
        gl.uniform2f(P.spill.loc.uSize, GLASS_W, GLASS_H);
        gl.uniform2f(P.spill.loc.uCenter, CFG.cx, CFG.cy);
        gl.uniform1f(P.spill.loc.uRingR, CFG.r);
        gl.uniform2f(P.spill.loc.uSpillPos, sx, sy);
        gl.uniform1f(P.spill.loc.uSpillR, 330);
        gl.uniform1f(P.spill.loc.uAlpha, op);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 2. Build union mask of all visible cells for haloMask cutout
      clearFbo(fboAllCells);
      for (const it of items) {
        uploadCellGeometry(it.pts);
        drawFilledMask(fboAllCells, GLASS_X, GLASS_Y, GLASS_W, GLASS_H, false);
      }

      // 3. Halo layer (at most 2 cells with s > 0, half-res blur sigma=6 -> 3.0)
      for (const it of items) {
        const op = CFG.haloGain * it.s;
        if (op <= 0.0005) continue;
        uploadCellGeometry(it.pts);
        drawCapsules(fboHaloA, NUM_SEGS, GLASS_X, GLASS_Y, GLASS_W, GLASS_H, 22, 2.0, true);
        runBlur(fboHaloA, fboHaloB, fboHaloA, 3.0, 0);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboGlass.fbo);
        gl.viewport(0, 0, GLASS_W, GLASS_H);
        setBlendOver();
        gl.useProgram(P.haloComp.prog);
        gl.bindVertexArray(quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboHaloA.tex);
        gl.uniform1i(P.haloComp.loc.uHalo, 0);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, fboAllCells.tex);
        gl.uniform1i(P.haloComp.loc.uAllCells, 1);
        gl.uniform2f(P.haloComp.loc.uOrigin, GLASS_X, GLASS_Y);
        gl.uniform2f(P.haloComp.loc.uSize, GLASS_W, GLASS_H);
        gl.uniform2f(P.haloComp.loc.uCenter, CFG.cx, CFG.cy);
        gl.uniform1f(P.haloComp.loc.uHaloR, CFG.haloR);
        gl.uniform1f(P.haloComp.loc.uAlpha, op);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 4. Seam layer (upper cells th < 180): accumulate at half-res and blur once (sigma 3 -> 1.5)
      let anySeam = false;
      for (const it of items) {
        if (it.th >= 180) continue;
        const dist = Math.abs(it.rd);
        const melt = 1 - 0.45 * api.clamp(dist - 1, 0, 1);
        const op = CFG.seamGain * (1 - it.s) * melt;
        if (op <= 0.0005) continue;
        if (!anySeam) {
          clearFbo(fboSeamAcc);
          anySeam = true;
        }
        const sa = ((it.th - 22.5) * Math.PI) / 180;
        const x0 = CFG.cx + Math.cos(sa) * CFG.seamR0;
        const y0 = CFG.cy - Math.sin(sa) * CFG.seamR0;
        const x1 = CFG.cx + Math.cos(sa) * CFG.seamR1;
        const y1 = CFG.cy - Math.sin(sa) * CFG.seamR1;
        seamSegData[0] = x0;
        seamSegData[1] = y0;
        seamSegData[2] = x1;
        seamSegData[3] = y1;
        gl.bindBuffer(gl.ARRAY_BUFFER, segBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, seamSegData);
        drawCapsules(fboSeamA, 1, GLASS_X, GLASS_Y, GLASS_W, GLASS_H, CFG.seamWidth * 0.5, 2.0, true);
        stopOff4[0] = CFG.seamStops[0][0]; stopA4[0] = CFG.seamStops[0][1];
        stopOff4[1] = CFG.seamStops[1][0]; stopA4[1] = CFG.seamStops[1][1];
        stopOff4[2] = CFG.seamStops[2][0]; stopA4[2] = CFG.seamStops[2][1];
        stopOff4[3] = CFG.seamStops[3][0]; stopA4[3] = CFG.seamStops[3][1];
        applyLinearGrad(fboSeamA, fboSeamB, GLASS_X, GLASS_Y, GLASS_W, GLASS_H, [x0, y0], [x1, y1], [244, 176, 160], stopOff4, stopA4, 4, op);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboSeamAcc.fbo);
        gl.viewport(0, 0, HALO_W, HALO_H);
        setBlendOver();
        gl.useProgram(P.blit.prog);
        gl.bindVertexArray(quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboSeamB.tex);
        gl.uniform1i(P.blit.loc.uTex, 0);
        gl.uniform4f(P.blit.loc.uRect, 0, 0, HALO_W, HALO_H);
        gl.uniform2f(P.blit.loc.uTarget, HALO_W, HALO_H);
        gl.uniform1f(P.blit.loc.uAlpha, 1.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (anySeam) {
        runBlur(fboSeamAcc, fboSeamA, fboSeamB, 1.5, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fboGlass.fbo);
        gl.viewport(0, 0, GLASS_W, GLASS_H);
        setBlendOver();
        gl.useProgram(P.seamComp.prog);
        gl.bindVertexArray(quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboSeamB.tex);
        gl.uniform1i(P.seamComp.loc.uTex, 0);
        gl.uniform2f(P.seamComp.loc.uOrigin, GLASS_X, GLASS_Y);
        gl.uniform2f(P.seamComp.loc.uSize, GLASS_W, GLASS_H);
        gl.uniform2f(P.seamComp.loc.uCenter, CFG.cx, CFG.cy);
        gl.uniform1f(P.seamComp.loc.uRingR, CFG.r);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      // 5. Glass cells (back-to-front)
      for (const it of items) {
        const { rd, s, th, dOut, pts } = it;
        const { ox, oy } = uploadCellGeometry(pts);
        const glT = api.glassAt(th);
        const dist = Math.abs(rd);
        const upper = th < 180 ? 1 : 0.45;
        const melt = 1 - 0.45 * upper * api.clamp(dist - 1, 0, 1);
        const thr = (th * Math.PI) / 180;
        const ux = Math.cos(thr);
        const uy = -Math.sin(thr);
        const vx = Math.sin(thr);
        const vy = Math.cos(thr);
        const dmid = (CFG.dIn + dOut) * 0.5;
        const half = dmid * api.TAN_HALF - CFG.gap / api.COS_HALF;
        const mx0 = CFG.cx + ux * dmid;
        const my0 = CFG.cy + uy * dmid;

        // 5a. Cell clip mask (512x512)
        drawFilledMask(fboCellMask, ox, oy, CELL_SZ, CELL_SZ, true);

        // 5b. Base fill + shade + cool + hub + coolHub + sheen + lift -> fboCellA
        const shadeK = th < 180 ? api.clamp(1.25 - Math.abs(rd - 1) * 1.6, 0, 1) : 0;
        const coolK = th > 180 ? api.clamp(1.25 - Math.abs(rd + 1) * 1.6, 0, 1) : 0;
        const mid = 4 * s * (1 - s);
        const hubProf = ux < 0 && uy > 0 ? CFG.hubMidLower : CFG.hubMidUpper;
        const hubOp = CFG.hubGain * s + hubProf.gain * mid;
        const sg = th > 180 ? 1 : -1;

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboCellA.fbo);
        gl.viewport(0, 0, CELL_SZ, CELL_SZ);
        setBlendNone();
        gl.useProgram(P.cellBody.prog);
        gl.bindVertexArray(quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboCellMask.tex);
        gl.uniform1i(P.cellBody.loc.uMask, 0);
        gl.uniform2f(P.cellBody.loc.uOrigin, ox, oy);
        gl.uniform2f(P.cellBody.loc.uSize, CELL_SZ, CELL_SZ);
        gl.uniform4f(P.cellBody.loc.uFill, glT.rgb[0] / 255, glT.rgb[1] / 255, glT.rgb[2] / 255, glT.a);
        gl.uniform4f(P.cellBody.loc.uShadePts, mx0 - vx * half * 0.1, my0 - vy * half * 0.1, mx0 - vx * half * 1.05, my0 - vy * half * 1.05);
        gl.uniform1f(P.cellBody.loc.uShadeOp, CFG.shadeGain * shadeK);
        gl.uniform4f(P.cellBody.loc.uCoolPts, mx0 + vx * half * 0.1, my0 + vy * half * 0.1, mx0 + vx * half * 1.05, my0 + vy * half * 1.05);
        gl.uniform1f(P.cellBody.loc.uCoolOp, CFG.coolGain * coolK);
        gl.uniform4f(P.cellBody.loc.uHubPts, CFG.cx + ux * CFG.dIn, CFG.cy + uy * CFG.dIn, CFG.cx + ux * 300, CFG.cy + uy * 300);
        gl.uniform3f(P.cellBody.loc.uHubOff, hubProf.stops[0][0], hubProf.stops[1][0], hubProf.stops[2][0]);
        gl.uniform3f(
          P.cellBody.loc.uHubA,
          api.lerp(CFG.hubStopsBase[0][1], hubProf.stops[0][1], mid),
          api.lerp(CFG.hubStopsBase[1][1], hubProf.stops[1][1], mid),
          api.lerp(CFG.hubStopsBase[2][1], hubProf.stops[2][1], mid),
        );
        gl.uniform1f(P.cellBody.loc.uHubOp, hubOp);
        gl.uniform4f(P.cellBody.loc.uCoolHubPts, CFG.cx + ux * CFG.dIn, CFG.cy + uy * CFG.dIn, CFG.cx + ux * 250, CFG.cy + uy * 250);
        gl.uniform1f(P.cellBody.loc.uCoolHubOp, CFG.coolHubGain * coolK);
        gl.uniform4f(P.cellBody.loc.uSheenPts, mx0 - vx * half, my0 - vy * half, mx0 + vx * half, my0 + vy * half);
        gl.uniform1f(P.cellBody.loc.uSheenOp, CFG.sheenGain * s);
        gl.uniform3f(P.cellBody.loc.uLift, CFG.cx + ux * CFG.liftD + vx * CFG.liftT * sg, CFG.cy + uy * CFG.liftD + vy * CFG.liftT * sg, CFG.liftR);
        gl.uniform1f(P.cellBody.loc.uLiftOp, CFG.liftGain * mid);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // 5c. glow (rimWide, sigma=20 -> 5.0 at 1/4 res 128x128 over 512px padded box, clipped to cellMask)
        const rimFar = th > 180 ? CFG.rimFarLower : CFG.rimFarUpper;
        const glowOp = api.lerp(rimFar, CFG.rimWide, s) * melt;
        if (glowOp > 0.0005) {
          const glowPad = (GLOW_BOX - CELL_SZ) * 0.5;
          const gox = ox - glowPad;
          const goy = oy - glowPad;
          const glowHalfW = api.lerp(th < 180 ? CFG.rimReachUpper : CFG.rimReachFar, CFG.rimReach, s);
          drawCapsules(fboGlowA, NUM_SEGS, gox, goy, GLOW_BOX, GLOW_BOX, glowHalfW, 4.0, true);
          const rimRgb = th < 180
            ? [255, Math.round(api.lerp(CFG.rimUpperG, 237, s)), Math.round(api.lerp(CFG.rimUpperB, 242, s))]
            : s < 0.5
              ? [232, 243, 252]
              : [250, 237, 242];
          for (let k = 0; k < 3; k++) {
            stopOff4[k] = CFG.rimAxis[k][0];
            stopA4[k] = api.lerp(CFG.rimAxisUpper[k][1], CFG.rimAxis[k][1], th > 180 ? 1 : s);
          }
          applyLinearGrad(
            fboGlowA,
            fboGlowB,
            gox,
            goy,
            GLOW_BOX,
            GLOW_BOX,
            [CFG.cx + ux * CFG.dIn, CFG.cy + uy * CFG.dIn],
            [CFG.cx + ux * (dOut + 4), CFG.cy + uy * (dOut + 4)],
            rimRgb,
            stopOff4,
            stopA4,
            3,
            glowOp,
          );
          runBlur(fboGlowB, fboGlowA, fboGlowB, 5.0, 0);

          gl.bindFramebuffer(gl.FRAMEBUFFER, fboCellA.fbo);
          gl.viewport(0, 0, CELL_SZ, CELL_SZ);
          setBlendOver();
          gl.useProgram(P.maskedBlit.prog);
          gl.bindVertexArray(quadVao);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, fboGlowB.tex);
          gl.uniform1i(P.maskedBlit.loc.uTex, 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, fboCellMask.tex);
          gl.uniform1i(P.maskedBlit.loc.uMask, 1);
          gl.uniform1f(P.maskedBlit.loc.uAlpha, 1.0);
          // Map cell UV [0..1] into the centered CELL_SZ sub-region of GLOW_BOX.
          gl.uniform4f(P.maskedBlit.loc.uUvRect, glowPad / GLOW_BOX, glowPad / GLOW_BOX, CELL_SZ / GLOW_BOX, CELL_SZ / GLOW_BOX);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        // 5d. lip (sigma 2.2 or 3.4 -> half-res 1.1 or 1.7, clipped to cellMask)
        const lipFar = th > 180 ? CFG.lipLower : CFG.lipFar;
        const lipOp = api.lerp(lipFar, CFG.lipActive, s) * melt;
        if (lipOp > 0.0005) {
          const lowerLip = th > 180 && s < 0.5;
          drawCapsules(fboStrokeA, NUM_SEGS, ox, oy, CELL_SZ, CELL_SZ, lowerLip ? 5.0 : 7.0, 2.0, true);
          runBlur(fboStrokeA, fboStrokeB, fboStrokeA, lowerLip ? 1.7 : 1.1, 0);

          gl.bindFramebuffer(gl.FRAMEBUFFER, fboCellA.fbo);
          gl.viewport(0, 0, CELL_SZ, CELL_SZ);
          setBlendOver();
          gl.useProgram(P.tintBlit.prog);
          gl.bindVertexArray(quadVao);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, fboStrokeA.tex);
          gl.uniform1i(P.tintBlit.loc.uTex, 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, fboCellMask.tex);
          gl.uniform1i(P.tintBlit.loc.uMask, 1);
          gl.uniform1i(P.tintBlit.loc.uUseMask, 1);
          const lipRgb = lowerLip ? [238, 247, 255] : [252, 242, 246];
          gl.uniform3f(P.tintBlit.loc.uColor, lipRgb[0] / 255, lipRgb[1] / 255, lipRgb[2] / 255);
          gl.uniform1f(P.tintBlit.loc.uAlpha, lipOp);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        // 5e. kiss (sigma 2.4 -> half-res 1.2, clipped to cellMask, only when coolK > 0)
        const kissOp = CFG.kissGain * coolK;
        if (kissOp > 0.0005) {
          drawCapsules(fboStrokeA, NUM_SEGS, ox, oy, CELL_SZ, CELL_SZ, 11.0, 2.0, true);
          stopOff4[0] = 0; stopA4[0] = 0;
          stopOff4[1] = 1; stopA4[1] = 1;
          applyLinearGrad(
            fboStrokeA,
            fboStrokeB,
            ox,
            oy,
            CELL_SZ,
            CELL_SZ,
            [mx0 + vx * half * 0.62, my0 + vy * half * 0.62],
            [mx0 + vx * half * 1.0, my0 + vy * half * 1.0],
            [244, 234, 234],
            stopOff4,
            stopA4,
            2,
            kissOp,
          );
          runBlur(fboStrokeB, fboStrokeA, fboStrokeB, 1.2, 0);

          gl.bindFramebuffer(gl.FRAMEBUFFER, fboCellA.fbo);
          gl.viewport(0, 0, CELL_SZ, CELL_SZ);
          setBlendOver();
          gl.useProgram(P.maskedBlit.prog);
          gl.bindVertexArray(quadVao);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, fboStrokeB.tex);
          gl.uniform1i(P.maskedBlit.loc.uTex, 0);
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, fboCellMask.tex);
          gl.uniform1i(P.maskedBlit.loc.uMask, 1);
          gl.uniform1f(P.maskedBlit.loc.uAlpha, 1.0);
          gl.uniform4f(P.maskedBlit.loc.uUvRect, 0, 0, 1, 1);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        // 5f. edge (sigma 2.1 -> half-res 1.05, UNCLIPPED)
        const crisp = th > 180 ? CFG.edgeFarLower * api.clamp((th - 230) / 17.5, 0, 1) * (1 - s) : 0;
        const edgeOp = Math.max(glT.edge * (th > 180 ? 0.6 : 0.55) * melt, crisp);
        if (edgeOp > 0.0005) {
          drawCapsules(fboStrokeA, NUM_SEGS, ox, oy, CELL_SZ, CELL_SZ, 1.3, 2.0, true);
          runBlur(fboStrokeA, fboStrokeB, fboStrokeA, 1.05, 0);

          gl.bindFramebuffer(gl.FRAMEBUFFER, fboCellA.fbo);
          gl.viewport(0, 0, CELL_SZ, CELL_SZ);
          setBlendOver();
          gl.useProgram(P.tintBlit.prog);
          gl.bindVertexArray(quadVao);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, fboStrokeA.tex);
          gl.uniform1i(P.tintBlit.loc.uTex, 0);
          gl.uniform1i(P.tintBlit.loc.uUseMask, 0);
          const edgeRgb = th > 180 && s < 0.5 ? [226, 243, 252] : [255, 255, 255];
          gl.uniform3f(P.tintBlit.loc.uColor, edgeRgb[0] / 255, edgeRgb[1] / 255, edgeRgb[2] / 255);
          gl.uniform1f(P.tintBlit.loc.uAlpha, edgeOp);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        // 5g. cellSoft blur (0.25 .. 1.65) -> composite into fboGlass
        const softSigma = 0.25 + 0.7 * upper * api.clamp(dist, 0, 2);
        runBlur(fboCellA, fboCellB, fboCellA, softSigma, 0);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboGlass.fbo);
        gl.viewport(0, 0, GLASS_W, GLASS_H);
        setBlendOver();
        gl.useProgram(P.blit.prog);
        gl.bindVertexArray(quadVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fboCellA.tex);
        gl.uniform1i(P.blit.loc.uTex, 0);
        gl.uniform4f(P.blit.loc.uRect, ox - GLASS_X, oy - GLASS_Y, CELL_SZ, CELL_SZ);
        gl.uniform2f(P.blit.loc.uTarget, GLASS_W, GLASS_H);
        gl.uniform1f(P.blit.loc.uAlpha, 1.0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    function drawStageBlit(tex, x, y, w, h) {
      gl.useProgram(P.blit.prog);
      gl.bindVertexArray(quadVao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(P.blit.loc.uTex, 0);
      gl.uniform4f(P.blit.loc.uRect, x, y, w, h);
      gl.uniform2f(P.blit.loc.uTarget, STAGE_W, STAGE_H);
      gl.uniform1f(P.blit.loc.uAlpha, 1.0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function renderFrame(cur, kf) {
      const CFG = api.CFG;
      const TICK = api.TICK;

      // Update cached glass FBO only when frac(kf) changes!
      renderGlassFbo(kf);

      // Final screen pass (1080x1920 transparent premultiplied)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, STAGE_W, STAGE_H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      setBlendOver();

      // 1. Glass layer (spill + halo + seam + cells)
      drawStageBlit(fboGlass.tex, GLASS_X, GLASS_Y, GLASS_W, GLASS_H);

      // 2. Static ring layer
      drawStageBlit(fboRing.tex, RING_X, RING_Y, RING_W, RING_H);

      // 3. Soft ticks (1 instanced draw call)
      let tCount = 0;
      for (let i = 0; i < 96; i++) {
        const dh = api.hourDelta(i / 4, cur);
        const deg = 180 - dh * 15;
        if (deg < 60 || deg > 300) continue;
        const kind = i % 4 === 0 ? "hour" : i % 4 === 2 ? "half" : "quarter";
        const t = TICK[kind];
        const rad = (deg * Math.PI) / 180;
        const c = Math.cos(rad);
        const s = -Math.sin(rad);
        const base = tCount * 6;
        tickInstData[base] = CFG.cx + c * CFG.r;
        tickInstData[base + 1] = CFG.cy + s * CFG.r;
        tickInstData[base + 2] = CFG.cx + c * (CFG.r + t.len);
        tickInstData[base + 3] = CFG.cy + s * (CFG.r + t.len);
        tickInstData[base + 4] = t.w * 0.5;
        tickInstData[base + 5] = t.base * api.tickFade(dh);
        tCount++;
      }
      if (tCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, tickBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, tickInstData.subarray(0, tCount * 6));
        gl.useProgram(P.tick.prog);
        gl.bindVertexArray(tickVao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, tCount);
      }

      // 4. Hour labels (1 draw call from 2x Outfit atlas)
      let lVerts = 0;
      for (let h = 0; h < 24; h++) {
        const dh = api.hourDelta(h, cur);
        const deg = 180 - dh * 15;
        if (deg < 55 || deg > 305) continue;
        const alpha = api.labelAlpha(dh);
        const rad = (deg * Math.PI) / 180;
        const x = CFG.cx + Math.cos(rad) * CFG.labelR;
        const y = CFG.cy - Math.sin(rad) * CFG.labelR;
        let rot = dh * 15;
        if (rot > 90) rot -= 180;
        if (rot < -90) rot += 180;
        const rRad = (rot * Math.PI) / 180;
        const rc = Math.cos(rRad);
        const rs = Math.sin(rRad);

        const near = api.clamp(1 - Math.abs(dh) / 0.6, 0, 1);
        const fontSize = 35 + 5 * api.smooth(near);
        const wIdx = near > 0.5 ? 1 : 0;
        const scale = fontSize / ATLAS_FONT_PX;
        const hw = ATLAS_CELL_W * 0.5 * scale;
        const hh = ATLAS_CELL_H * 0.5 * scale;

        const col = h % ATLAS_COLS;
        const row = wIdx * 4 + Math.floor(h / ATLAS_COLS);
        const u0 = (col * ATLAS_CELL_W) / ATLAS_W;
        const u1 = ((col + 1) * ATLAS_CELL_W) / ATLAS_W;
        const v0 = (row * ATLAS_CELL_H) / ATLAS_H;
        const v1 = ((row + 1) * ATLAS_CELL_H) / ATLAS_H;

        // 4 corners in stage coords (rotated around (x, y))
        const x00 = x - hw * rc + hh * rs, y00 = y - hw * rs - hh * rc; // top-left (u0, v0)
        const x10 = x + hw * rc + hh * rs, y10 = y + hw * rs - hh * rc; // top-right (u1, v0)
        const x01 = x - hw * rc - hh * rs, y01 = y - hw * rs + hh * rc; // bot-left (u0, v1)
        const x11 = x + hw * rc - hh * rs, y11 = y + hw * rs + hh * rc; // bot-right (u1, v1)

        const o = lVerts * 5;
        labelVerts[o] = x00; labelVerts[o + 1] = y00; labelVerts[o + 2] = u0; labelVerts[o + 3] = v0; labelVerts[o + 4] = alpha;
        labelVerts[o + 5] = x10; labelVerts[o + 6] = y10; labelVerts[o + 7] = u1; labelVerts[o + 8] = v0; labelVerts[o + 9] = alpha;
        labelVerts[o + 10] = x01; labelVerts[o + 11] = y01; labelVerts[o + 12] = u0; labelVerts[o + 13] = v1; labelVerts[o + 14] = alpha;
        labelVerts[o + 15] = x10; labelVerts[o + 16] = y10; labelVerts[o + 17] = u1; labelVerts[o + 18] = v0; labelVerts[o + 19] = alpha;
        labelVerts[o + 20] = x11; labelVerts[o + 21] = y11; labelVerts[o + 22] = u1; labelVerts[o + 23] = v1; labelVerts[o + 24] = alpha;
        labelVerts[o + 25] = x01; labelVerts[o + 26] = y01; labelVerts[o + 27] = u0; labelVerts[o + 28] = v1; labelVerts[o + 29] = alpha;
        lVerts += 6;
      }
      if (lVerts > 0 && labelAtlasTex) {
        gl.bindBuffer(gl.ARRAY_BUFFER, labelBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, labelVerts.subarray(0, lVerts * 5));
        gl.useProgram(P.label.prog);
        gl.bindVertexArray(labelVao);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, labelAtlasTex);
        gl.uniform1i(P.label.loc.uAtlas, 0);
        gl.drawArrays(gl.TRIANGLES, 0, lVerts);
      }
    }

    return {
      renderFrame,
      bakeBackground,
      rebuildLabelAtlas,
      invalidateGlass() { lastGlassFrac = NaN; },
    };
  };
})();
