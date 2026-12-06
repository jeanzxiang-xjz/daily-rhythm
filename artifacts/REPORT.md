# Daily Rhythm: look pass after the 22:05 review

Baseline: commit `25ec1cc` (the 22:05 pass). Same repo, branch, interaction and audio code. **This is still not a 1:1 match and nothing here is declared accepted.** Not merged, not force-pushed, not published, nothing deleted.

## Kept (unchanged)

- Accepted geometry: `cx 1062.5, cy 959.7, r 512.4, labelR 610, dIn 124, dOut 366, dOutActive 381.5, sideDeg 21.9, gap 4.5, filletIn 28, filletOut 76`.
- Main 15:00 comparison is `?hour=14.533&still=1`; `?hour=15` is a control only.
- `coreGain 0`, `hubGain 0` (on-the-hour hub end along 180 degrees, r=160: dL -1 on 08, 10 and 18). Rim direction and peak at the outer edge (r 380: build (246,219,219) L 225 against source (248,220,216) L 226 on 08). 08 Rest body, 10 Breathe hub side, no white lip/spill, no second chroma peak at (540,975), tick ring not brightened. 18 Stress was not brightened overall.
- Ticks, current-hour label, fade and icons were not touched. Sleep stays inferred.

## Correction to my previous report

The 22:05 change set did not list every parameter. The complete list of everything that changed from `25ec1cc` is below. For the record, `lipActive 0.2 to 0.32` and `rimFarUpper 0.05 to 0.12` were changed in the 22:05 pass itself (those two were left out of that summary); `rimFarUpper` changes again here.

## Change set versus 25ec1cc (every changed parameter)

### Silhouettes: far upper cells

I mapped dL on a grid of angle and radius for the upper cells on 08 and 10. The big negatives (-40 to -50) were thin lines along the outer edge of the upper cells, i.e. the source cell edge sits a few px further out than mine at the cell corners (the source outer edge is straighter and longer, mine bulged in the middle and fell short at the corners). Side by side, the source Focus cell was also larger toward the upper-left and its neighbour seam was a thin light line while mine showed a dark wedge.

- `dOutUpperFar` new, 9: outer-end distance of upper cells that are not active is `dOut + 9`.
- `bulgeOutUpper` new, 8: the outer bulge of upper cells (was `bulgeOutFar 17`, which still applies to lower cells).
- `growUpperIn` new 4.5 and `growUpperOut` new 9: the +w side (toward the next upper cell) of every far upper cell grows, which closes the 4.5 px gap to a thin seam.
- `growUpperMIn` new 0 and `growUpperMOut` new 11: the -w side (toward the active cell) grows at the outer end, only on the cell adjacent to the active one (weight `clamp((th-112.5)/22.5, 0, 1)`; without that weight neighbouring far cells overlapped by about 15 px and the seam went bright).
- `upperLowerOutRadius` new, 1 (no effect; I tested 0.7 and reverted it because it made the corner extend too far). `cellPath` now takes extra `growM` and `rs` arguments for the above.
- `seamGain` 1, `seamWidth` 6, `seamR0` 118, `seamR1` 215, `seamStops` `[[0,0],[0.14,0.7],[0.5,0.6],[1,0]]` all new: a soft peach seam light under the cells along each far-upper gap (`seamLayer`, blur 3). It stands in for the light the source shows leaking through the seam at the hub end.
- Not changed this time because I could not improve them: active upper-outer corner (`growActiveOut 5`, `upperOutScale 1.0`, `cornerKUpperOut 0.36` stay) and `cornerKIn 0.5`. I swept `cornerKUpperOut` 0.28 and 0.30, `upperOutScale` 1.12 and `growActiveOut` 3 and 7; mean outline error over 108 to 162 degrees stayed at 3.5 to 4.5 px with the +7 px at 144 to 150 degrees untouched.

### Rims, far cells, edges

- `rimFarUpper` 0.12 to 0.5; `rimAxisUpper` `[[0,.1],[.5,.3],[1,1]]` to `[[0,.03],[.7,.06],[.88,.4],[1,1]]` (the boost now sits only on the outer end); `rimReachUpper` new, 30 (stroke half-width of the upper far rim); `rimUpperG` 196 and `rimUpperB` 178 new (the far upper rim is peach, not milky white, and blends to the milky colour as the cell becomes active).
- Lower cells with `s < 0.5`: rim stops colour `rgb(232,243,252)` (cool); edge stroke colour `rgb(226,243,252)`; the soft edge factor for lower cells 0.95 to 0.6.
- `edgeFarLower` new, 0.95: a thin crisp cool edge on far lower cells, ramped by `clamp((th-230)/17.5, 0, 1)`, so it is zero at the 225 degree cell (Breathe at 10, Rest at 08) and about 0.87 at the 247.5 degree cell (Focus at 14:32).
- `shadeGain` 0.42 to 0.48 (the new far-upper rim had lifted the contact point (780,805) to +8; at 0.55 it went to -4, at 0.48 it is within +1).

### 14:32 half-active cells (not applied on the hour; weight `4*s*(1-s)`)

- `hubStopsBase` new, `hubMidUpper` new (gain 0.7, stops as base) and `hubMidLower` new (gain 0.3, stops `[[0.3,0.5],[0.55,0.38],[1,0]]`): a hub-end light that exists only for half-active cells. On the hour `s` is 0 or 1 so it is 0, and `hubGain` stays 0.
- `liftR` 72, `liftD` 225, `liftT` 28, `liftGain` 0.28 all new: a milky radial lift (`rgb(238,234,238)`) placed on the active-facing side of the half-active cell, for the Energy mid-left.
- `GLASS` entry at 202.5: `rgb [255,206,198] a 0.27` to `[255,184,172] a 0.31` (deeper peach).

### Shaft and fog

- `EDGES.hug`: `rise0 -1.5 to -3`, `rise1 7.5 to 6.5`, `fall0 11 to 10`.
- `EDGES.sat`: `alpha 0.17 to 0.24`, `rise0 0.5 to -0.5`, `rise1 7.5 to 6.5`, `fall0 11.5 to 10.5`, `fall1 27 to 26`.
- `EDGES.volume` new `{ y0 1150, y1 1720, x1 700, sx 120, sy 45, alpha 0.05, light [255,226,214], dark [26,36,60] }`: a signed, mean-zero mottled volume painted on the `#tone` canvas (normal blend, so it can darken as well as lighten) with three noise octaves elongated along the source's rising diagonal. `vnoise`/`hash2` already existed.
- `EDGES.mottle` and the streaks are unchanged. The gaussian layers are the unchanged base.

## Measured against the review points

Ours minus source, luminance L (and RGB where useful). All from this build's `?hour=` stills against the source stills.

### Silhouette and far cells

- Far upper outer edge, 08 along 135 degrees: r 364 -3, r 372 -4, r 380 -1, r 388 +3 (it was -7, -9, -4 on 25ec1cc). The cell now reaches the source edge. Grid on 08 and 10 for angles 125 to 140, r 340 to 390: within -4 to +7 everywhere, against -43..-54 at r 380 before.
- Still short: angles 145 and 150 at r 360 to 380 (-8 to -14 at 145, -22 to -31 at 150, the lower-outer corner of the far upper cell next to the active cell); angle 105 at r 380 (-35) and angle 110 at r 360 (-42), which are the th=90 cell's outer corner. These are thin lines (a few px of outline offset), but they are real, and the shape still reads rounder than the source's chamfered corners. On 14:32 the grid shows -45 at angle 130, r 370 (an upper cell's outer corner) and -20 at angle 170, r 360 to 370.
- 18 Calm, along 112.5 degrees (the seam between Calm and its far neighbour), r 120 to 340: -21, -13 (r 160), 0, +6, +7, +3 (reviewer's earlier: -40 at r 160, -36 at r 320). r 120 to 160 is the hub end, still 13 to 21 under.
- 18 Calm interior, along 135 degrees, r 160 to 240: 0.
- 10 Breathe, r 375 along 225: -3; along 213.75: +7 to +10 at r 370 to 375 (was +8.8 on the 22:05 pass by the reviewer's numbers); the bump is the cool contact-side tint, not the lip. Not solved.
- 14:32 Focus, along 247.5 degrees: r 376 -3, r 384 +7, r 392 +4. The border is now a visible thin cool line that separates it from the disc (zoom), not a bright band; 10 and 08 lower cells are unchanged because the crisp edge is zero at 225 degrees.
- 14:32 Stress along 150.5 degrees: r 140 +8, r 160 +1, r 180 -3, r 200 0, r 220 0 (reviewer: -16 at r 160). On the hour hubs are unchanged.
- 14:32 Energy: 188 degrees r 200 -1, r 230 0, r 260 -5 (the r 260 sample is near the leaf; the previous -8..-10 is gone); 193.5 degrees r 280 +2, r 300 -1, r 320 -1. Colour at 193.5, r 300: build (213,180,180), source (219,179,177): P 33 against 42. The peach is deeper than before but still lower than the source at this point, and the body at 203 degrees r 200 to 240 is now +7 to +9 (the lift overshoots there). I accept the review's correction that 195.5 degrees, r 260 is glass in the source and not a body-colour target. In my build that ray reads +19 L at r 260 because the leaf icon sits on it (the neighbouring 193.5 degree ray reads about +7 to +10 there); I did not move the icon.
- 18 Stress along 202.5 degrees: r 200 -8, r 240 -6, r 280 -6, r 320 -5 (it is slightly dull). I did not change this: the available lever (cool contact gradient) is also what drives 10 Breathe's +7..+10 at 213.75, and raising it brings the belt back.

### Active cell, shaft, fog

- On the hour, along 180 degrees (08): r 160 -1, r 215 -3, r 270 0, r 325 +3, r 380 -1.
- Shaft: global chroma maximum in the box x 490 to 570, y 980 to 1080 is at (534,1018) with P 83.5 on all three frames; source at 08 is (522,1024) with P 83.6 (at 10 and 18 the source maximum lies on the box edge at about x 569, y 992 to 999, a broad plateau). Previously (537,1038). At (520,1020): 08 source (198,123,116) P 81.9, build (197,124,118) P 79.3 (was (195,125,119) P 76.1); 10 source (196,126,119) P 77.3, build P 79.3; 18 source (199,125,119) P 80.6, build P 79.3. Peak point (527,1017) on 10: build (200,125,118) against source (201,128,121). The dy of the maximum is 58 px below the tick, a little above the 60 to 70 zone.
- Fog: high-pass standard deviation in x 0 to 700, y 1150 to 1750 on 10: source 2.94, build 3.11. By eye the build now has broad mottled volume plus the streaks, but the pattern is still synthetic noise; it does not follow the source's structure.

### Mean absolute difference (0 to 255)

Regions as before (shaft x 150 to 500, y 880 to 1180 outside the ring; fog x 100 to 700, y 1250 to 1550 outside the ring; cells r 124 to 380). 25ec1cc then this build.

| Frame | Full | Shaft | Fog | Cells |
| --- | --- | --- | --- | --- |
| 08:00 | 3.76 to 3.72 | 4.80 to 4.85 | 2.67 to 3.17 | 7.39 to 6.38 |
| 10:00 | 3.56 to 3.46 | 3.25 to 3.30 | 2.57 to 2.61 | 7.29 to 6.26 |
| 15:00 at 14.533 | 3.30 to 3.32 | 2.96 to 3.01 | 2.08 to 2.43 | 7.94 to 7.58 |
| 18:00 | 3.38 to 3.30 | 2.99 to 3.04 | 2.25 to 2.44 | 7.24 to 6.17 |

The cells figure fell by about 1 on 08, 10 and 18 (the bigger far cells and the closed seams), and 0.4 on 14:32. The fog figure rose, on 08 by 0.5, because the volume mottle adds structure that is not at the source's positions; a mean-difference metric punishes that even if the texture reads better. I kept it because the review asked for more volume, but it is a trade, not a win. The shaft figure rose slightly for the same reason.

## Still short of the source (not a 1:1 match)

- Silhouettes remain the largest gap. The far cells now reach the source edge, but corners are rounder than the source's chamfered ones: far upper cell lower-outer corner still short by a few px at 150 degrees (-22 to -31 L on that ray), th=90 cell outer corner short at 105 to 110 degrees, active cell's upper-outer corner still +7 px at 144 to 150 degrees, hub-end corners still rounder, hub end about 5 px inside the source.
- The hub end of the far-upper seam is 13 to 21 L under along 112.5 degrees at r 120 to 160.
- 10 Breathe and 08 Rest contact-side +7 to +10 at r 370 to 375 along 213.75 degrees.
- 18 Stress mid r 200 to 280 is 5 to 8 L under and slightly pink.
- 14:32 Energy: peach at r 280 to 320 still lower than the source (P 33 against 42), and the 203 degree body at r 200 to 240 is +7 to +9.
- The interior glass texture is still faint; I did not find a measurable texture in the source stills beyond the ramp.
- Fog volume is synthetic.
- The halo is brighter than the source at 08, 155 degrees, r 330 to 350 (+13 to +19) and darker at 18, 157.5 degrees, r 280 to 300 (about -20); the two source cells differ and I did not split them.
- The background mesh, gaussian layers, disc table, `ringOuter` glow, hug, streaks, mottle and now the volume layer and seam are fitted or placed against the same four frames, so closeness there is partly by construction and not independent verification.

## Current CFG

```js
const CFG = {
  cx: 1062.5, cy: 959.7, r: 512.4, labelR: 610,
  dIn: 124, dOut: 366, dOutActive: 381.5,
  sideDeg: 21.9, gap: 4.5, filletIn: 28, filletOut: 76,
  bulgeSide: 4, bulgeOut: 9, bulgeOutActive: 3.5, bulgeOutFar: 17,
  dOutUpperFar: 9, bulgeOutUpper: 8,
  growUpperIn: 4.5, growUpperOut: 9, growUpperMIn: 0, growUpperMOut: 11, upperLowerOutRadius: 1,
  seamGain: 1, seamWidth: 6, seamR0: 118, seamR1: 215,
  seamStops: [[0, 0], [0.14, 0.7], [0.5, 0.6], [1, 0]],
  growLowerIn: 2, growLowerOut: 11, bulgeIn: 2,
  cornerK: 0.5, cornerKIn: 0.5, bulgeSkew: 0.45, radiusSkew: 0.04,
  growActiveOut: 5, upperOutScale: 1.0, cornerKUpperOut: 0.36,
  coreGain: 0, hubGain: 0,
  rimAxis: [[0, 0.6], [0.45, 0.95], [1, 1]],
  rimAxisUpper: [[0, 0.03], [0.7, 0.06], [0.88, 0.4], [1, 1]],
  rimReachUpper: 30, rimUpperG: 196, rimUpperB: 178,
  sheenGain: 1, sheenBands: [ /* as in app.js */ ],
  liftR: 72, liftD: 225, liftT: 28, liftGain: 0.28,
  edgeFarLower: 0.95,
  hubStopsBase: [[0, 0.5], [0.45, 0.18], [1, 0]],
  hubMidUpper: { gain: 0.7, stops: [[0, 0.5], [0.45, 0.18], [1, 0]] },
  hubMidLower: { gain: 0.3, stops: [[0.3, 0.5], [0.55, 0.38], [1, 0]] },
  rimWide: 0.68, rimReach: 34, rimReachFar: 24,
  rimFarUpper: 0.5, rimFarLower: 0.06,
  lipActive: 0.32, lipFar: 0.05, lipLower: 0.08,
  coolGain: 1, coolHubGain: 1, kissGain: 0.25,
  haloGain: 0.4, haloR: 356,
  ringOuterGain: 0.2, ringOuterOffset: 5, ringOuterWidth: 16,
  spillGain: 0.15, shadeGain: 0.48,
  markD: 268, turnShift: 0.03, hoursPerSecond: 1 / 1.85,
};
```

`EDGES`: `hug` `{rgb [22,5,1], reach 40, rise0 -3, rise1 6.5, fall0 10, fall1 31}`; `sat` `{rgb [212,100,84], alpha 0.24, reach 70, rise0 -0.5, rise1 6.5, fall0 10.5, fall1 26}`; `volume` as above; `mottle {y0 1180, y1 1620, sx 120, sy 30, amp 2.4}`; streaks unchanged. `GLASS` at 202.5: `[255,184,172]`, a 0.31. The cool gradient end stops are `206,216,234` and `212,214,232` (unchanged from 25ec1cc).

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
