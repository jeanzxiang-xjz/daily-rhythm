# Daily Rhythm: look pass after the 21:32 review

Baseline: commit `c1a3536` (the 21:32 pass). Same repo, branch, interaction and audio code. **This is still not a 1:1 match and nothing here is declared accepted.** Not merged, not force-pushed, not published, nothing deleted.

## What was kept

- Accepted CFG geometry, unchanged: `cx 1062.5, cy 959.7, r 512.4, labelR 610, dIn 124, dOut 366, dOutActive 381.5, sideDeg 21.9, gap 4.5, filletIn 28, filletOut 76`.
- The main 15:00 comparison is `?hour=14.533&still=1`. `?hour=15` is a control only.
- Shaft peak stays outside the ring, 60 to 70 px below the tick, with no authored streak on the tick. `coreGain` stays 0. 08 Rest body colour and the 10 Breathe hub-side cool fix are kept. The rim direction is kept: the peak is at the outer edge (r about 382), not inside it. The upper neighbour's contact-edge darkening is kept.
- Ticks, labels, icons, HUD and timing are untouched. Sleep stays inferred. The XHS 「暂停」 control is not part of this page.

## What changed versus c1a3536

### 1. Silhouettes

- Active upper-outer corner: it now has its own parameters (`growActiveOut 5`, `upperOutScale 1.0`, `cornerKUpperOut 0.36`). Outline residual (steepest luminance edge along rays from the cell centre, same method on source and build) at 10 and 18: phi 126 to 132 is -3 to -2 px, phi 138 is +2, phi 144 to 150 is +7. At c1a3536 the corner was about +6 to +10 over and the top-outer edge about -6 under. I tried larger and smaller corner radii (scale 1.15 and 1.3, grow 4 to 8): they trade the top edge against the corner and none removed the +7 at phi 144 to 150, so that residual remains. The source corner is placed about 6 degrees nearer the top than mine, which a rounded trapezoid cannot fully follow without changing accepted geometry.
- Hub-end corners: `cornerKIn` 0.38 to 0.5 (squarer, less chamfer). 0.55 changed the outline by 1 to 2 px only; the hub end still sits about 5 px inside the source on the lower arc (phi 258 to 354) and that offset is dIn, which I did not touch. I do not claim the hub-end corners now match.
- Lower cells: the active-facing tint is now milky lavender instead of cool cyan (cool gradient end stops `rgb(206,216,234)` and `rgb(212,214,232)`). Stress at 18 along 202.5 degrees: source L about 218 to 222 and (219,218,225); reviewer standard r 320 about L 214. Build now r 200 to 320 is L 215 to 214 (reviewer's measure: build was 232 at r 320, now 214; against my own sampling of the source I am 4 to 8 levels under). The bright even edge is gone: `kissGain` 0.45 to 0.25.
- Lower rim belt: `lipLower` 0.3 to 0.08 with a softer, thinner stroke (10 px, 3.4 px blur, own filter) and `rimFarLower` 0.12 to 0.06. At 10:00 along 213.75 degrees, r 340 to 388 the build is dL +3 to +7 (it was +22 at r 372 from my own sampling); along 225 degrees it is within -2 to +1 at r 340 to 382. The Focus cell at 14:32 border is therefore softer, not clearer: I could not make its border visible without reintroducing the uniform belt on 08 and 10, so that is still short.
- Energy at 14:32: the half-active transition tint (`GLASS` at 202.5) is deeper peach, `rgb(255,206,198)` at 0.27 (was `255,222,212` at 0.245). Interior blocks (17 x 17 px means, ours minus source): top-left (+6,+1,+6), core (-7,-10,-12), mid-right (+2,+2,0), low-right (+2,+7,+2); mid-left is still too pale (0,+11,+15). The reviewer's +37 L at 195.5 degrees, r 260 is not reproduced locally: along that ray at r 200 to 340 my build is within -3 to +3 L except exactly r 260, where the sample falls on the leaf icon of the Energy label (icons are out of scope). That is the only place I see a large positive, and I am reporting it rather than claiming I fixed a +37 I could not see.
- Calm: the halo mask white range now runs to about r 335 (black at about 350, `haloR 356`), and the upper-cell rim gets an outer-end boost through a separate axial ramp (`rimAxisUpper`, `rimFarUpper` 0.05 to 0.12). Along 135 degrees at 18:00 r 160 to 240 is within -5 to 0 L. Along 157.5 degrees (the gap between the active cell and the upper cell) the build is still 7 to 21 L under at r 280 to 300 and +7 to +17 over near the hub along 146 degrees; the contact-edge darkening width does not match, and I left it.

### 2. Active cell rim

- The rim now has an axial alpha ramp (`rimAxis`: hub end 0.6, mid 0.95, outer 1) and a milkier colour `rgb(250,237,242)` with the lip `rgb(252,242,246)`. `rimWide` 0.75 to 0.68, `rimReach` 40 to 34, `lipActive` 0.2 to 0.32, `hubGain` 0.15 to 0.
- Along 180 degrees at 10:00 (ours minus source L): r 160 +1 (was +10), r 340 +1 (was about +6), r 350 0, r 370 -3, r 380 -2 (build (246,219,219) against (247,221,216)). The outer edge is less peach than before: blue is now at or slightly above the source, so P is about 27 against the source's 29 to 32, a little too milky rather than too peach. r 390 is L 164 against 171. Contact darkening point (780,805) is within +3.
- Interior glass volume: a faint two-band sheen inside the active cell (`sheenBands`, `sheenGain 1`, alpha at most 0.1). It is small; I could not identify a repeatable texture in the source stills, so treat it as an approximation.

### 3. Shaft and fog

- Shaft peak: the hug window moved lower (`hug` rise 7.5, fall 11 degrees) and the saturation layer window moved with it and is stronger (`sat` alpha 0.09 to 0.17, rgb `212,100,84`). Chroma maximum on columns x 510, 520, 530, 540 at 10:00 (y, chroma): source (1027,75) (1025,79) (1035,80) (1033,75); build (1026,75) (1026,78) (1022,80) (1039,80). At c1a3536 the x 530 maximum was y about 1015 and chroma 72 to 73; it is now 55 to 63 px below the tick at that column and 6 to 10 px higher than the source there, so the peak is slightly high at x 530 and at x 540 it is 6 px low. Peak (527,1017): build (198,126,120) against (201,128,121), within 3 levels.
- Tick ring: `ringOuterGain` 0.26 to 0.2 and the colour is peachier (`255,228,214`). Along 190 and 200 degrees at r 512 to 540 the build is now within -5 to +1 L of the source (not brighter). Along 170 degrees near the ring it is +6 at r 512.
- Fog: the streaks are now broken by value noise (their amplitude modulated 0.25 to 1), and a faint mottled volume field (`EDGES.mottle`, amplitude 2.4, elongated and rotated) is added in the lower-left. They are fainter and more broken than before, but still authored; they do not reproduce the source's actual JPEG-mottled volume.

## Measured against the source

Mean absolute difference per pixel, full-resolution frames, c1a3536 then this build. Regions as before: shaft x 150 to 500, y 880 to 1180 outside the ring; fog x 100 to 700, y 1250 to 1550 outside the ring; cells r 124 to 380.

| Frame | Full | Shaft | Fog | Cells |
| --- | --- | --- | --- | --- |
| 08:00 (source about 8:05) | 3.74 to 3.76 | 4.75 to 4.80 | 2.66 to 2.67 | 7.41 to 7.39 |
| 10:00 | 3.51 to 3.56 | 3.19 to 3.25 | 2.45 to 2.57 | 7.23 to 7.29 |
| 15:00 at 14.533 | 3.30 to 3.30 | 2.88 to 2.96 | 2.02 to 2.08 | 8.33 to 7.94 |
| 18:00 | 3.33 to 3.38 | 2.92 to 2.99 | 2.15 to 2.25 | 7.20 to 7.24 |

The averages did not move meaningfully; some got marginally worse (the fog and shaft numbers rise a little because the added mottle and the stronger saturation layer add structure the source's blurry average does not have). The changes were aimed at narrow features, which the point checks above cover better than a mean. The background mesh, gaussian layers, disc table, ring glow, hug and streak positions are fitted or placed from the same four frames, so closeness there is partly by construction and not an independent test.

## Still short of the source (not a 1:1 match)

- Silhouettes remain the largest gap: still a parametrised rounded trapezoid. The upper-outer corner is +7 px at phi 144 to 150 and -3 at 126; the hub end sits about 5 px inside the source and its corners are still a little rounder; the lower cells' lower-outer corners are not as pointed.
- 14:32 Energy mid-left is 11 to 15 levels too pale, and the core is 7 to 12 too dark; Focus at 14:32 has a softer border than the source and its interior is +4..+7 in G/B.
- Lower cells near the outer corner along 213.75 degrees are still +4 to +7 L at r 350 to 376 and +4 to +9 in B at r 280.
- The gap between the active cell and its upper neighbour (157.5 degrees) is still too dark at r 280 to 300 and slightly too bright near the hub on 146 degrees.
- The outer rim edge is a little under in R and P; r 390 is 7 L low.
- Shaft chroma now matches within 0 to 5 at the sampled columns, but the peak y wanders 6 to 13 px against the source across x 530 to 540. The source lower shaft (480,1130) and (400,1160) is still +7 to +9 in R.
- Fog is authored mottle and streaks, not the source's volume.
- Sleep is inferred. Background is static across hours; hours other than 08, 10, 14:32 and 18 are untested.

## CFG

```js
const CFG = {
  cx: 1062.5, cy: 959.7, r: 512.4, labelR: 610,
  dIn: 124, dOut: 366, dOutActive: 381.5,
  sideDeg: 21.9, gap: 4.5, filletIn: 28, filletOut: 76,
  bulgeSide: 4, bulgeIn: 2, bulgeOutActive: 3.5, bulgeOutFar: 17,
  growLowerIn: 2, growLowerOut: 11,
  cornerK: 0.5, bulgeSkew: 0.45, radiusSkew: 0.04,
  coreGain: 0,
  // new or changed this pass
  cornerKIn: 0.5,          // was 0.38
  growActiveOut: 5, upperOutScale: 1.0, cornerKUpperOut: 0.36,   // new
  hubGain: 0,              // was 0.15
  rimWide: 0.68,           // was 0.75
  rimReach: 34,            // was 40
  rimAxis: [[0, 0.6], [0.45, 0.95], [1, 1]],                      // new
  rimAxisUpper: [[0, 0.1], [0.5, 0.3], [1, 1]],                   // new
  rimFarUpper: 0.12,       // was 0.05
  rimFarLower: 0.06,       // was 0.12
  lipActive: 0.32,         // was 0.2
  lipLower: 0.08,          // was 0.3
  kissGain: 0.25,          // was 0.45
  sheenGain: 1, sheenBands: [...],                                // new
  haloR: 356,              // was 372 (mask range extended to about r 335)
  ringOuterGain: 0.2,      // was 0.26
  // unchanged
  lipFar: 0.05, coolGain: 1, coolHubGain: 1,
  haloGain: 0.4, ringOuterOffset: 5, ringOuterWidth: 16,
  spillGain: 0.15, shadeGain: 0.42,
  markD: 268, turnShift: 0.03, hoursPerSecond: 1 / 1.85,
};
```

`EDGES`: `hug` rise0/rise1/fall0/fall1 is now -1.5/7.5/11/31; `sat` alpha 0.17, rgb `212,100,84`, window 0.5/7.5/11.5/27; new `mottle: { y0: 1180, y1: 1620, sx: 120, sy: 30, amp: 2.4 }`; streaks unchanged in position and modulated by noise. The `GLASS` entry at 202.5 is `[255,206,198]`, alpha 0.27. The cool gradient has per-stop colours (the last two are `206,216,234` and `212,214,232`).

## How to preview

From this folder:

```bash
python3 -m http.server 4173
```

- http://127.0.0.1:4173/?hour=8&still=1
- http://127.0.0.1:4173/?hour=10&still=1
- http://127.0.0.1:4173/?hour=14.533&still=1 (the 15:00 reference was captured at about 14:32)
- http://127.0.0.1:4173/?hour=18&still=1
- http://127.0.0.1:4173/?hour=15&still=1 (on-the-hour control only)

Motion: open http://127.0.0.1:4173 with no query. I loaded the motion page headless and checked for script errors; I did not retest scrubbing by hand.

## Files

- `artifacts/08-side.jpg`, `10-side.jpg`, `15-side.jpg`, `18-side.jpg`: source left, recreation right. `15-side.jpg` uses `?hour=14.533`; `15-side-hour15.jpg` is the plain `?hour=15` control.
- `artifacts/08-ours.jpg` to `18-ours.jpg`: recreation frames at 1080 x 1920.
- `artifacts/daily-rhythm.zip`: the site (`index.html`, `styles.css`, `app.js`, `bg.js`, `README.md`, `grain.png`, `audio/`, `fonts/`).
- The same sheets, plus 11:00, are under `comparisons/`.
