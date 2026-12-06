# Daily Rhythm: look pass after the 20:54 review

Baseline: commit `b14709b` (the 20:54 look pass, identical to the attached zip). Same repo, branch, interaction and audio code. **This is not a 1:1 match.** What is still short is listed below. Nothing here is declared accepted.

## What was kept

- CFG geometry as accepted: `cx 1062.5, cy 959.7, r 512.4, labelR 610, dIn 124, dOut 366, dOutActive 381.5, sideDeg 21.9, gap 4.5, filletIn 28, filletOut 76`. None of these numbers changed. The cells still stop at r about 381 and the ring is at 512, so about 110 to 130 px of open glass remains between them.
- The main 15:00 comparison is `?hour=14.533`. `?hour=15` is kept only as an on-the-hour control and is not judged against the source frame. The 08:00 source is about 8:05, so its numbers are only indicative.
- Sleep (00 to 03) never faces the camera in the clip. Its name is inferred.
- The 「暂停」 control in the source frames is the player UI and is not part of this page.

## What changed versus b14709b

The review measurements were checked against the source stills before changing anything. Two of the review points held up exactly: the source rim peaks at the outer edge (about r 382, L about 226), and the lower cell at 18:00 along 202.5 degrees was far too dark (about dL -30). My previous claim that the rim peaks 19 px inside the edge was wrong and is removed. Samples below are ours minus source, 10:00 frame unless noted; the 08 and 18 frames agree with them within a few levels.

### 1. Silhouettes, lower-cell form and colour, lower rims

- I measured the cell outlines (steepest luminance edge along rays from the cell centre, same method on source and recreation; `outline.py` is a scratch tool and not part of the site). That showed two things the eye had missed. The active cell's outer edge sat about 6 px too far out (r about 390 against about 384), and the lower cells were about 8 to 10 px too small on the side facing the active cell, so the gap between Focus and Breathe was wider than in the source.
- Fix, using new parameters only (the accepted geometry list is untouched): the outer bulge is now state-dependent, `bulgeOutActive 3.5` for the active cell and `bulgeOutFar 17` for the rest, interpolated by how active the cell is. Lower cells also grow on the side facing the active cell, `growLowerIn 2` at the hub end and `growLowerOut 11` at the outer end, so that edge now diverges slightly toward the hub instead of running parallel. The inner (hub-end) corners use a tighter tangent factor, `cornerKIn 0.38` (the outer corners keep `cornerK 0.5`). I tried 0.2 and it faceted the corner, so it stays at 0.38. `radiusSkew` went from 0.14 to 0.04 because the old value made the upper-outer corner stick out 7 to 10 px past the source.
- Outline residuals after this: active cell on axis within about 1 px (was 6), lower cell on its outer side within about 5 to 7 px (was 10 to 12). A local residual remains at the active cell's upper-outer corner (about +6 px) and its top-outer edge (about -6 px).
- The source lower cells are the same slot shapes on every frame, so I did not add per-cell random irregularity; the silhouette is still a parametrised rounded trapezoid and still the weakest item.
- Lower-cell colour. The body at 08 (Rest) is unchanged and still close ((198,208,219) against (199,208,220) at 225 degrees). The active-facing half of the lower cell was warm grey where the source is cool: at 10:00, 213 degrees, r 180 it was (211,199,207) against (204,214,223), and it is now (207,211,224). That came from a stronger cool overlay on that side (`coolGain`, stops reshaped) plus a new hub-end cool layer (`coolHubGain 1`). At 18:00 along 202.5 degrees the lower cell was dL -30 and is now within about 6 to 8 (brighter, purple-white).
- A thin milky highlight now runs along the lower cell's active-facing edge (`kissGain 0.45`), matching the bright thin line the source shows on the 202.5 degree gap.
- Lower rims. A cool-white lip (`lipLower 0.3`, 14 px stroke, 2.2 px blur) replaces the whitish stroke, so the edge reads as a milky glass edge; the far-lower Focus cell at 14:32 now has a definite border instead of dissolving into the disc. Far-cell blur and fade are unchanged.

### 2. Active cell as volume light

- The rim is rebuilt as a wide milky highlight that starts inside the cell instead of a stroke at the outline. It is a 80 px stroke (`rimReach 40`) clipped to the cell and blurred 20 px, in `rgb(255,232,230)` at `rimWide 0.75`, plus a thin 14 px lip at `lipActive 0.2`. There is no directional gradient any more; the source ramp is the same on all sides (I checked the top side edge, which matches to within 1 or 2 levels at every sample).
- Along 180 degrees on 08, 10 and 18 the source peaks at the outer edge, about (248,220,216) at r 380. This build is (251,221,217) at r 380. The climb starts in the interior: at r 340 it is (237,193,184) against (233,186,178), and at r 360 (246,209,203) against (240,206,200). The peak is no longer white (it was (252,244,240) at r 384) and sits at the edge, not past it. The falloff past the edge is much faster now because the cell edge moved in: at r 390 the previous build was L 217 against about 170, and this build is about L 164 (slightly under the source's 169 to 171).
- The rim does not spill into the ring band. Its clip is the cell, and the new peach halo is cut by a radial mask at r 372.
- Interior. The pale core stays off (`coreGain 0`); the interior is within about (+3,0,-4) at r 275. The darker rose middle with brighter edges is now a smooth ramp rather than a flat fill with a hard inner frame. The new halo (`haloGain 0.4`) adds the soft peach glow in the open gaps between the active cell and its neighbours and the hub; it is masked so it never shows through other cells, so the upper neighbour's contact-edge darkening is intact (`shadeGain 0.42`, (780,805) is within about 2 levels of the source; I had to cut `rimFarUpper` from 0.16 to 0.05 because the wide rim on the upper cells had lifted that point by about 9 levels).
- `hubGain` was cut from 0.9 to 0.15 because the wide rim already lights the hub end. The hub end (r 140 to 180) is still about 8 to 11 levels bright.

### 3. Shaft and fog

- The measured finding that changed the work: in the source the first 15 to 20 px outside the ring are about 20 levels brighter in G and B than my layers, all the way around, decaying by r about 532. That is the light hugging the ring, and my previous hug term only added red. I added a soft milky outer ring glow (`ringOuterGain 0.26`, 16 px stroke at r + 5, 5 px blur, clipped to outside the ring so the inside is unchanged, fading with distance from the current hour like the ring line). At (540,975) and (540,990) on 10:00 and 18:00 this build is now within about 5 levels of the source, against about 20 under before.
- Shaft hug rebuilt (`EDGES.hug` in `app.js`): it rises slowly from the tick line (smooth from -3 to +6 degrees) and falls over a much longer, smoother span (9 to 31 degrees below the tick) instead of the old 9.5 degree / 4 degree drop. The visible peak therefore sits at 6 to 9 degrees below the tick, which is y about 1013 to 1040 at the ring, 60 to 70 px below it. There is no streak on the tick. A small normal-blend saturation layer (`EDGES.sat`, `#tone` canvas, alpha 0.09) pulls G and B down a few levels around the peak. At (527,1017) the source is (201..202,128,121) on 10 and 18 and this build is (198,128,123); on 08 the source is (200,126,119) and this build (198,128,123). So it is within 3 levels in R, G and B, but I do not claim it reaches the (202,125,119) the review quoted.
- Fog. The single bank edge is gone. It is replaced by five short, fainter, broken streaks (`EDGES.streaks`), each with a crisp lower side and a soft upper side, at different slopes and strengths (about +2.5 to +4 in R). I placed them from a high-pass view of the source fog. Together with the fitted gaussians (kept as the base) they read as a few faint overlapping layers rather than one straight line.
- The fitted gaussian layers, the mesh and the disc table are unchanged from b14709b, and the streak positions and the ring glow were placed from the same four frames, so closeness there is partly by construction.

## Measured against the source

Mean absolute difference per pixel, 0 to 255, full-resolution frames, b14709b then this build. "Shaft" is x 150 to 500, y 880 to 1180 outside the ring; "fog" is x 100 to 700, y 1250 to 1550 outside the ring; "cells" is r 124 to 380 inside the ring. The 15:00 frame uses `?hour=14.533`.

| Frame | Full | Shaft | Fog | Cells |
| --- | --- | --- | --- | --- |
| 08:00 (source about 8:05) | 3.99 to 3.74 | 4.84 to 4.75 | 2.60 to 2.66 | 8.62 to 7.41 |
| 10:00 | 3.84 to 3.51 | 3.24 to 3.19 | 2.73 to 2.45 | 8.65 to 7.23 |
| 15:00 at 14.533 | 3.50 to 3.30 | 2.93 to 2.88 | 2.14 to 2.02 | 8.96 to 8.33 |
| 18:00 | 3.65 to 3.33 | 2.95 to 2.92 | 2.37 to 2.15 | 8.57 to 7.20 |

These numbers are small moves and should be read as such. The background figures are by construction (mesh, layers, disc and now the ring glow and streaks were fitted or placed against the same four frames), so they are not an independent test. The cell figures improved by 0.6 to 1.4. The point checks above are more informative than the averages, because the main changes are narrow features (rim ramp, ring glow, edge position).

## Still short of the source (not a 1:1 match)

- Cell silhouettes. Better matched in size and edge position, but still a parametrised rounded trapezoid. The active cell's upper-outer corner is about 6 px too far out and the top edge near it about 6 px too short; the hub-end corners are rounder than the source's, which has a straighter end edge with tighter corners (a tighter tangent factor faceted the curve, so I stopped). The source lower cells are pointier at the lower outer corner.
- Active cell. The rim ramp matches along the axis and the top side, but it is a hand-set blur model. The hub end is about 8 to 11 levels too bright. The interior shows no internal glass texture beyond the smooth ramp; I did not add any because I found no repeatable texture in the source stills.
- Lower cells. Body colour matches along the axis and on the active-facing side, but about +6 in B at r 340 near the outer corner on 10:00 and 18:00, and the far-lower Focus cell at 14:32 is still a few levels lighter than the source. Their edges are crisper, but the milky edge along the far side is a single uniform lip, not the source's varying edge.
- Shaft. Peak position and colour are within about 3 levels at the sampled points, but the review's quoted peak colour (202,125,119) is not matched exactly, and the lower falloff is a hand-set smoothstep.
- Fog. Five authored streaks stand in for what is a patchy, JPEG-blocky structure in the source. They are placed by eye from a high-pass image; their individual positions are not exact.
- Ticks, current-hour label, icons, HUD letterforms, the turn timing and the grain were not touched this pass and are as before. Sleep is inferred. Background is static across hours; hours other than 08, 10, 14:32 and 18 are untested.

## CFG

```js
const CFG = {
  cx: 1062.5, cy: 959.7, r: 512.4, labelR: 610,
  dIn: 124, dOut: 366, dOutActive: 381.5,
  sideDeg: 21.9, gap: 4.5,
  filletIn: 28, filletOut: 76,
  bulgeSide: 4, bulgeOut: 9, bulgeIn: 2,
  cornerK: 0.5, bulgeSkew: 0.45,
  radiusSkew: 0.04,        // was 0.14
  coreGain: 0,             // unchanged
  hubGain: 0.15,           // was 0.9
  spillGain: 0.15, shadeGain: 0.42,
  coolGain: 1,
  markD: 268, turnShift: 0.03,
  hoursPerSecond: 1 / 1.85,
  // new this pass
  bulgeOutActive: 3.5, bulgeOutFar: 17,
  growLowerIn: 2, growLowerOut: 11,
  cornerKIn: 0.38,
  rimWide: 0.75, rimReach: 40, rimReachFar: 24,
  rimFarUpper: 0.05, rimFarLower: 0.12,
  lipActive: 0.2, lipFar: 0.05, lipLower: 0.3,
  coolHubGain: 1, kissGain: 0.45,
  haloGain: 0.4, haloR: 372,
  ringOuterGain: 0.26, ringOuterOffset: 5, ringOuterWidth: 16,
};
```

`EDGES` in `app.js` also changed: `hug` now has `rise0, rise1, fall0, fall1` (`rgb [22,5,1]`, reach 40), there is a new `sat` entry for the `#tone` canvas, and `bank` is replaced by a `streaks` array of five lines. Removed: `rimActive`, `rimWiden`, and the `hug.top/bottom/feather/tail` fields. The accepted geometry list is unchanged. `bulgeOut` is now only the fallback default of `cellPath`; the render uses `bulgeOutActive` and `bulgeOutFar`.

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
