# Daily Rhythm: look pass after the 20:28 review

Baseline: commit `9fa4bbb` (the 20:28 look pass, identical to the attached zip). Same repo, branch, interaction and audio code. **This is not a 1:1 match.** The remaining gaps are listed below. Nothing here is declared accepted.

## What was kept

- CFG geometry as accepted: `cx 1062.5, cy 959.7, r 512.4, labelR 610, dIn 124, dOut 366, dOutActive 381.5, sideDeg 21.9, gap 4.5, filletIn 28, filletOut 76`. None of these numbers changed. The cells still stop at r about 381 and the ring is at 512, so about 110 to 130 px of open glass remains between them.
- The main 15:00 comparison is `?hour=14.533`. `?hour=15` is kept only as an on-the-hour control and is not judged against the source frame. The 08:00 source is about 8:05, so its numbers are only indicative.
- Sleep (00 to 03) never faces the camera in the clip. Its name is inferred.
- The 「暂停」 control in the source frames is the player UI and is not part of this page.

## What changed versus 9fa4bbb

All sample numbers below are (R,G,B) of this build minus the source, read on the 10:00 frame unless noted. Treat the point samples as spot checks, not a fit quality.

### 1. Cell silhouettes, lower-cell colour and rims

- Rims are now directional rather than a uniform stroke. Each cell's rim glow is painted with a gradient along the cell axis: bright at the outer end (milky white, `rgb(255,246,242)`), dimmer along the sides, brighter again toward the hub end. A first attempt at a uniform stronger rim turned the active cell into a thick white outline, which I rejected. The rim stroke is wider on the active cell (`rimWiden`) and blurred 5.5 px (was a softer, narrower one at 9fa4bbb). Active rim at r 368 on 08, 10, 18 now reads (245,213,205) against the source (241 to 242, 212, 207 to 208), within about (+4,+1,-2). At 9fa4bbb it was (238,190,180), so the stroke is no longer a darker peach.
- Lower cells get a new `cool` overlay (cool milky blue, `rgb(200,224,244)`) that grows toward the far edge of the cell and fades with distance from the active cell, so the cell below the active one reads bluer without dissolving into the field. At 213.75 degrees r 280 the 10:00 frame is now (-4,-3,-2) from the source (it was (-14,-19,..) at the start of this pass). The far-cell blur and fade are unchanged.
- Silhouettes: geometry and corner parameters are untouched. I judged the asymmetry by eye only and did not change it this pass, so the cells are still hand-tuned rounded trapezoids. This item is the least improved.

### 2. Active cell as volume light

- The pale radial core is gone (`coreGain 0.26` to `0`). Instead the active fill is a slightly deeper milky peach (`rgb(252,207,195)` at alpha 0.38, was a paler `rgb(255,222,212)` at 0.39), a new `hub` light brightens the hub-side end of the cell, and the spill is reduced (`spillGain 0.3` to `0.15`). The centre of the active cell on 10:00 is now (+5,+2,-2) from the source, against about (+9,+12,+10) before. It is flatter and more even, with brighter ends, which is how the source profile reads. It is not a white heart and not a solid orange slab.
- The upper neighbour is not brightened. Its contact-edge darkening is kept, and I eased the gain slightly (`shadeGain 0.5` to `0.42`) because it had gone darker than the source: at (780,805) it was (135,76,70) in the previous pass against the source (138,81,76), and it is now (138,78,71).

### 3. Shaft and fog edges and volume

- The fitted gaussians remain the base. On top of them there is a new small canvas `#edges` (540 x 960, 1.2 px blur, additive), authored separately, with two parts (`EDGES` in `app.js`).
- Shaft hug: a warm term that decays outward from the ring (reach 38 px) and is limited in angle. Above the tick line its upper side tails off softly; its lower side holds to about 9.5 degrees below the tick line (about 85 px at the ring) and then drops over about 4 degrees. This is not a streak on the tick. The measured peak location is unchanged: outside the ring about 60 to 70 px below the current-hour tick. At (527,1017) the source is (201,128,121) and this build is (200,130,126), against (187,127,125) before.
- Fog bank edge: a thin cool band in the lower-left fog, with a soft upper side and a crisp lower side that follows the lower edge visible in the source (through about (250,1378), (350,1393), (450,1420)). It fades out toward the left. The amplitude is small (about +4 in R, +2 in G and B) so it only adds the step. It does read as a visible line in the recreation, which the source also shows, but the source line is fainter and more broken.
- Both edge treatments were placed using the same four frames as the fitted layers, so the closeness at those points is partly by construction.

## Measured against the source

Mean absolute difference per pixel, 0 to 255, full-resolution frames, 9fa4bbb then this build. "Shaft" is x 150 to 500, y 880 to 1180 outside the ring; "fog" is x 100 to 700, y 1250 to 1550 outside the ring; "cells" is r 124 to 380 inside the ring. The 15:00 frame uses `?hour=14.533`. I did not recompute the "left sky" column.

| Frame | Full | Shaft | Fog | Cells |
| --- | --- | --- | --- | --- |
| 08:00 (source about 8:05) | 4.12 to 3.99 | 4.84 to 4.84 | 2.61 to 2.60 | 9.81 to 8.62 |
| 10:00 | 3.89 to 3.84 | 3.21 to 3.24 | 2.28 to 2.73 | 9.84 to 8.65 |
| 15:00 at 14.533 | 3.53 to 3.50 | 2.91 to 2.93 | 1.92 to 2.14 | 9.34 to 8.96 |
| 18:00 | 3.72 to 3.65 | 2.95 to 2.95 | 2.01 to 2.37 | 9.75 to 8.57 |

Read these with care. The shaft and fog numbers did not improve and the fog numbers got a little worse (0.2 to 0.4): the bank edge adds a step that the mean-absolute metric penalises wherever the source edge is fainter or sits a few pixels elsewhere. I kept it because the missing edge was a named look gap, not a metric gap. The cells improved by about 0.4 to 1.2 levels, mostly from the active interior and rims. Background figures are by construction (mesh, layers and disc are fitted to the same frames).

Point checks (ours minus source, 10:00 frame): active rim (+3,+1,-2); active centre (+5,+2,-2); hub end (+3,+1,-3); lower cell at 213.75 degrees (-4,-3,-2); lower cell at 225 degrees (+2,+2,+2); lower rim (-2,-1,-1). On the 14:32 frame the lower Focus cell at 247.5 degrees r 280 is still (+4,+7,+6) too light.

## Still short of the source (not a 1:1 match)

- Cell silhouettes. Still hand-tuned rounded trapezoids; the asymmetry is by eye. The source outlines are more irregular. Not improved this pass.
- Lower cells. Closer in body colour at the cell next to the active one, but the Focus cell at 14:32 and the farther lower cells are still a few levels too light and not as distinct from the disc as in the source. The upper-left and lower rim edges of the lower cells are softer than the source.
- Active cell. The rim is directional and luminous, but its profile is hand-set; the source rim peaks about 19 px inside the outer edge, mine peaks at the edge. The source interior has more internal texture.
- Shaft. Peak colour and position are close at the sampled point, but the source lower edge is a longer, smoother falloff than my 4 degree drop, and the shaft is still not as saturated just above the tick.
- Fog. The bank edge is a single authored band. The source shows several faint bands and a broken edge.
- Ticks, current-hour label, icons, HUD letterforms, the turn timing and the grain were not touched this pass and are as before. Sleep is inferred. Background is static across hours; hours other than 08, 10, 14:32 and 18 are untested.

## CFG

```js
const CFG = {
  cx: 1062.5, cy: 959.7, r: 512.4, labelR: 610,
  dIn: 124, dOut: 366, dOutActive: 381.5,
  sideDeg: 21.9, gap: 4.5,
  filletIn: 28, filletOut: 76,
  bulgeSide: 4, bulgeOut: 9, bulgeIn: 2,
  cornerK: 0.5, bulgeSkew: 0.45, radiusSkew: 0.14,
  coreGain: 0,            // was 0.26
  hubGain: 0.9,           // new
  rimActive: 1.9,         // new
  rimWiden: 18,           // new
  coolGain: 1,            // new
  spillGain: 0.15,        // was 0.3
  shadeGain: 0.42,        // was 0.5
  markD: 268, turnShift: 0.03,
  hoursPerSecond: 1 / 1.85,
};
```

New this pass: `hubGain`, `rimActive`, `rimWiden`, `coolGain`, and the `EDGES` block in `app.js` (`hug`: rgb, reach, top, bottom, feather, tail; `bank`: rgb, x0, y0, slope, curve, rise, edge, fadeFrom, fadeTo). Also changed values: `coreGain`, `spillGain`, `shadeGain`, and the active entry in the glass tint table (180 degrees). The accepted geometry list is unchanged.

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
