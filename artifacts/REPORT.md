# Daily Rhythm: look pass after the 19:30 rejection

Baseline: the 19:30 tree (commit `c53a66d`, identical to the attached zip). Same repo, branch, interaction and audio code. The geometry and the 14:32 alignment were accepted and are unchanged. This is not a 1:1 match; the remaining gaps are listed below.

## What was kept

- CFG geometry as accepted: `cx 1062.5, cy 959.7, r 512.4, labelR 610, dIn 124, dOut 366, dOutActive 381.5, sideDeg 21.9, gap 4.5, filletIn 28, filletOut 76`. None of these numbers changed. The cells still stop at r about 381 and the ring is at 512, so about 130 px of open glass remains between them.
- The main 15:00 comparison is `?hour=14.533`. `?hour=15` is kept only as an on-the-hour control and is not judged against the source frame. The 08:00 source is about 8:05, so its numbers are only indicative.
- Sleep (00 to 03) never faces the camera in the clip. Its name is inferred.
- The 「暂停」 control in the source frames is the player UI and is not part of this page.

## What changed versus 19:30

### 1. Cell silhouettes and edges

- Corners are now cubic curves whose tangents follow the (slightly bulged) edges, so there are no kinks. The 19:30 shapes used quadratic corners, which are pointier than a circular fillet.
- New shape parameters (CFG block below): `cornerK 0.5` rounds the corners further than the quadratic did; `bulgeOut 9` and `bulgeSkew 0.45` push the outer-edge bulge toward one side; `radiusSkew 0.14` makes the corner radii unequal (larger on the lower outer corner, smaller on the upper one, as in the Focus and Stress cells). The listed fillet values are untouched; the extra roundness comes from these new parameters.
- The crisp hairline outline is gone. The edge is now a 2.6 px stroke blurred by 2.1 px at low opacity, so it reads as a soft seam inside the glass. The inner rim glow is narrower (30 px stroke, blur 7) and weaker on the upper cells.
- Far cells melt: each cell group gets a blur that grows with its distance from the active cell (0.25 px at the active cell, about 1.65 px at two steps on the upper side), and their rim and seam fade. The lower, milky-blue cells keep a visible light rim and blur less, because in the source frames they stay readable by their rim.

### 2. Active cell as volume light

- Inside the active cell there is now a radial milky-peach core (cream peach, centred toward the outer side of the cell and fading toward the hub), clipped to the cell. It scales with how active the cell is, so it hands over smoothly during the turn.
- Behind the cells there is a soft peach spill (a 330 px radial gradient, clipped to the ring) that lifts the hub and the gaps while the cell is active. I turned both down after a first pass (core 0.62, spill 0.8) turned the lower neighbour pink-white instead of milky blue and put the cell centre about 20 levels above the source.
- Rim glow on the active cell is stronger than on the others.
- It stays warm peach: the core colour is (255,222,204) at a peak alpha of 0.62 times `coreGain 0.26`, not the 17:51 orange and not the 18:39 white. Measured along the axis of the active cell on the 10:00 frame, the source is (217,163,154) at the centre and (225,169,159) a little further out; this build is (226,175,164) and (231,183,172). That is about 9 to 12 levels brighter than the source in the core, deliberately, and still clearly peach (R minus B stays near 60).
- One thing I did not follow literally. The source frames show the upper neighbour (Energy at 10:00) getting darker toward its contact edge with the active cell: (138,81,76) at x 780, y 805 against (180,114,105) in the 19:30 build. Brightening that neighbour would move away from the source. Instead I added a contact shade on the upper neighbours (a gradient toward the edge that faces the active cell, `shadeGain 0.5`). It now measures (135,76,70) there, and the active cell reads as luminous partly by contrast. The gaps and the hub are the parts that pick up the light.

### 3. Left shaft and lower-left fog as their own layers

- Two new canvas layers sit above the sky and below the dial: `#shaft` (the peach shaft) and `#fog` (the lower-left fog plus a bloom that hugs the ring). They are blended additively (`mix-blend-mode: plus-lighter`) and are masked off inside the ring, where the disc takes over.
- Parameters live in `bg.js` as `LAYERS`: three anisotropic gaussian components for the shaft, two for the fog, and one angular bloom that decays outward from the ring. I fitted them (non-negative least squares with a coarse base, then bounded nonlinear refinement of the blob geometry) to the four source frames outside the ring, with ticks, numerals and the HUD masked out.
- The sampled mesh in `bg.js` was regenerated after the layers were subtracted, so it now only carries the broad blue-to-brown atmosphere and no longer carries the shaft or fog. Mesh plus layers reproduces the median of the four frames outside the ring to about 1.3 levels (mean absolute, left strip).
- What the fit says about the shaft, which differs from the brief in one detail: in the source the peach peaks just below the tick line (about 50 to 70 px below y = 960, at 9:30 to 9:00 on the 10:00 frame), then fades leftward over about 250 px with a softer upper edge and a firmer lower edge. It does not peak exactly on the tick. I kept the measured placement. I tried adding an authored narrow streak exactly on the tick, saw it did not match the frames, and removed it.
- The fog has a lit horizontal bank below the ring and a haze lower left; the bloom adds the milky glow around the ring at 215 degrees.
- I also corrected the disc table (`DISC`) against the frames in two places: the outer bins (395 to 500 px from the centre), where the band inside the ring had been 6 to 14 levels too bright and is now within about 1 to 3, and the bins under the non-active cell axes (150 to 350 px), by the median error at the cell bodies. The active axis (180 degrees) was deliberately not corrected, so the brighter core is not cancelled. These corrections are fitted to the same frames, so the match they produce is by construction.

### Items 4 and 5

- Not worked on. Ticks and the current hour were already close. Icons are unchanged.
- Small free change: the ring's inner glow was cut to about half strength, because it was part of the over-bright band above.

## Measured against the source

Mean absolute difference per pixel, 0 to 255, over full-resolution frames, 19:30 baseline then this build. "Shaft" is x 150 to 500, y 880 to 1180; "fog" is x 100 to 700, y 1250 to 1550 outside the ring; "cells" is r 124 to 380 inside the ring. The 15:00 frame uses `?hour=14.533`.

| Frame | Full | Left sky | Shaft | Fog | Cells |
| --- | --- | --- | --- | --- | --- |
| 08:00 (source about 8:05) | 4.82 to 4.12 | 2.10 to 1.90 | 6.30 to 4.84 | 2.36 to 2.61 | 12.62 to 9.81 |
| 10:00 | 4.73 to 3.89 | 2.29 to 2.12 | 3.99 to 3.21 | 2.70 to 2.28 | 12.62 to 9.84 |
| 15:00 at 14.533 | 4.20 to 3.53 | 1.80 to 1.59 | 4.33 to 2.91 | 2.04 to 1.92 | 11.03 to 9.34 |
| 18:00 | 4.51 to 3.72 | 1.97 to 1.79 | 3.99 to 2.95 | 2.31 to 2.01 | 12.48 to 9.75 |

Read these with care. The mesh, the layers and the disc are all fitted to the same four source frames, so the background figures (left sky, shaft, fog) are by construction and are not an independent test. The cells are still the largest error, because their interior texture and rim detail are not reproduced. Part of the drop in the cell figure comes from the disc-table correction described above, so it is not evidence that the silhouettes improved. I did not run an independent silhouette-distance measurement this pass; the silhouette changes were judged by eye against the crops.

## Still short of the source

- Cell silhouettes. Rounder and now asymmetric, but still hand-tuned rounded trapezoids. The asymmetry direction was read off the 10:00 and 14:32 crops and is not a fit. The source outlines are a little more irregular.
- Active cell interior. The source is a peach interior with a pale rim and a flatter centre. Mine has a brighter core, which is what was asked for, and it is about 10 levels paler in the middle than the source.
- Lower cells. The source Focus cell at 14:32 is bluer and more distinct against a purple-grey disc. Mine is pale against a paler disc, so it reads as less defined. At 10:00 the lower neighbour is about 8 to 10 levels less blue in G and B than the source.
- Rims. The source rim is brighter and slightly crisper on the active cell and the lower cells than mine; the softening may have gone a little too far there. The difference maps show a thin brighter outline in the source.
- Shaft and fog. Close in value, but gaussian components cannot reproduce the sharper lower edge of the source shaft or the cloud-bank edge of the fog. Both are static; the source shows the same background in all four frames, so nothing was observed to move.
- Icons. Wind, leaf, eye and pulse are earlier drawings. Sleep is not visible in the clip and its name is inferred.
- Background. Static across hours; hours other than 08, 10, 14:32 and 18 are untested.
- HUD text letterforms, the eased-turn timing (inferred from one frame), and the light grain are as before.
- Ring line. The source line is slightly brighter and crisper than mine.

## CFG

```js
const CFG = {
  cx: 1062.5, cy: 959.7, r: 512.4, labelR: 610,
  dIn: 124, dOut: 366, dOutActive: 381.5,
  sideDeg: 21.9, gap: 4.5,
  filletIn: 28, filletOut: 76,
  bulgeSide: 4, bulgeOut: 9, bulgeIn: 2,
  cornerK: 0.5, bulgeSkew: 0.45, radiusSkew: 0.14,
  coreGain: 0.26, spillGain: 0.3, shadeGain: 0.5,
  markD: 268, turnShift: 0.03,
  hoursPerSecond: 1 / 1.85,
};
```

`bulgeOut` went from 7 to 9. `cornerK`, `bulgeSkew`, `radiusSkew`, `coreGain`, `spillGain` and `shadeGain` are new. Nothing in the accepted list changed.

## How to preview

From this folder:

```bash
python3 -m http.server 4173
```

Stills:

- http://127.0.0.1:4173/?hour=8&still=1
- http://127.0.0.1:4173/?hour=10&still=1
- http://127.0.0.1:4173/?hour=14.533&still=1 (the 15:00 reference was captured at about 14:32)
- http://127.0.0.1:4173/?hour=18&still=1
- http://127.0.0.1:4173/?hour=15&still=1 (on-the-hour control only)

Motion: open http://127.0.0.1:4173 with no query. About one hour every 1.85 seconds. First click starts the sound, the next click pauses, drag or scroll scrubs, arrow keys nudge, Space toggles. None of that changed. I loaded the motion page headless and found no script errors; I did not retest scrubbing by hand this pass.

## Files

- `artifacts/08-side.jpg`, `10-side.jpg`, `15-side.jpg`, `18-side.jpg`: source left, recreation right. `15-side.jpg` uses `?hour=14.533`; `15-side-hour15.jpg` is the plain `?hour=15` control.
- `artifacts/08-ours.jpg` to `18-ours.jpg`: recreation frames at 1080 x 1920.
- `artifacts/daily-rhythm.zip`: the site (`index.html`, `styles.css`, `app.js`, `bg.js`, `README.md`, `grain.png`, `audio/`, `fonts/`).
- The same sheets, plus 11:00, are under `comparisons/`.
