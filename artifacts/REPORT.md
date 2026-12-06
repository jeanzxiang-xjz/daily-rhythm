# Daily Rhythm: visual pass after the 18:49 rejection

Started from the 18:49 tree (HEAD `0e4400b`). Same repo, same branch, same interaction and audio code. This is not a 1:1 match; the remaining gaps are listed below.

## The main finding: the 18:49 geometry did not match the source frames

Before touching colour I measured the source stills instead of tuning against the old build. The 18:49 baseline (`cx 1143, cy 1016, r 618, petalOut 617, petalIn 148`) is wrong in ways no amount of glass work could fix.

| | Source (measured) | 18:49 build |
| --- | --- | --- |
| Ring centre | (1062.5, 959.7) | (1143, 1016) |
| Ring radius | 512.4 (circle fit on both the 10:00 and 15:00 frames, max residual 1.5 px) | 618 |
| Current-hour tick | y = 960 (the ring centre height) | y = 1016 |
| Cells | eight rounded trapezoids, radial span about 124 to 366 (active about 381) | wedges filling the ring out to 617 |
| Gap between ring and cells | about 130 px of open glass | none |
| Current numeral | solid white, about 38 px digits, centred on r = 610 | 46 px, peach, glowing |
| Other numerals | tangential: rotation = 15 degrees x hours from now, same radius | damped rotation |
| Ticks | hour 35 px, half-hour 20 px, quarter 13 px | 15 px / 7 px |

This contradicts the earlier direction that the cells should reach the ring. I changed the geometry anyway because the measurements are unambiguous, and I am saying so here rather than burying it. The 18:49 geometry is still in git history at `0e4400b`.

Two other things the frames show:

- The 15:00 reference is not at 15:00. Its hour ticks sit at 173 and 188 degrees, so it was captured at about 14:32. The HUD and the state follow the rounded hour (14.5 flips to Stress). The 10:00 and 18:00 frames are exactly on the tick. The 08:00 frame is about 8:05.
- At 14:32 the cell wheel is exactly half a step between settled positions. The source keeps the active cell at 180 degrees at rest and turns the wheel in an eased move around each state change.

## What changed

- Ring, ticks, numerals and cells are refitted to the measurements above. See the CFG block.
- The big callout is gone. The source has no separate big hour; the current numeral is the dial label, scaled up and set in white.
- Numeral alpha, tick alpha and ring alpha follow curves measured from the frames (for example, hour-tick alpha 1.0, 0.91, 0.69, 0.52, 0.39, 0.27 at 0 to 5 hours away; ring alpha falls from 0.72 at the tick to 0.2 at the top and bottom).
- The cells are no longer clipped divs with per-cell gradients. They are SVG shapes with a translucent tint chosen by screen angle (peach on top, near white-peach when active, nearly clear milky blue below), a soft inner rim glow and a faint hairline. The disc under them is a radial colour field, so there is only one sheet of glass and no step at the seams.
- Cell state follows the rounded hour, and the wheel turns in an eased one-hour window around each state change. At rest the active cell sits on the 180 degree line, as in the frames.
- Icons are thinner (2 px strokes). Calm and Burnout were redrawn closer to the source. Far cells (two or more steps away) hide their labels, as in the frames.

Items from the review:

1. Seams and Focus. Cells now have real gaps like the source, and the colour field under them is continuous. At 14:32 the lower Focus cell measures (198,216,227) against (196,214,225) in the source: milky, not a darker blue block. Cell hairlines are much weaker than before (opacity 0.12 to 0.28 on the upper and active cells, about 0.2 on the lower ones).
2. Active light. The active cell is a near-white peach tint over a peach disc with a soft inner rim; it brightens its neighbours through the shared disc. There is no separate flat glow layer any more.
3. Left light and fog. The source has a wide, soft peach band to the left of the tick and a milky lilac fog below it, not a halo on the numeral. Both come from the background field now.
4. Numerals. Measured, the current numeral in the source is solid white and crisp, not peach or melted. I matched that and fixed the label curve; they no longer pop at 0.55 hours.
5. Icons. Thinner and softer. They are still line icons, because the source icons are line icons.

## Measured against the source (14:32 frame, median-filtered, text removed)

| Sample | Source | Recreation |
| --- | --- | --- |
| Stress cell (157.5 deg, 268 px out) | 198,129,120 | 194,134,125 |
| Energy cell (202.5 deg) | 209,184,188 | 210,184,183 |
| Focus cell (247.5 deg) | 196,214,225 | 198,216,227 |
| Burnout cell (112.5 deg) | 161,94,84 | 162,97,90 |
| Hub | 217,173,171 | 219,174,173 |
| Left shaft (440,1100) | 177,127,130 | 173,128,131 |
| Lower-left fog (440,1300) | 119,125,151 | 125,128,152 |
| Upper atmosphere (380,500) | 84,62,65 | 83,62,65 |
| Corner (30,1800) | 26,51,81 | 26,53,83 |

Mean absolute difference per channel over a 6 px box downsample, 0 to 255: full frame 3.7 to 4.3, left sky about 2, ring and numerals about 7, cells about 10, HUD text about 10.

Read these numbers with care. The background field and the disc under the cells are sampled from the same reference frames, so the match in those regions is by construction, not an independent test. The independent checks are the ring fit, the tick and label geometry, and the cell outlines, which I fitted to edge maps.

## Still short of the source

- Cell silhouettes. They are rounded trapezoids built from quadratic fillets. The source cells are a little rounder and not perfectly symmetric (the upper Energy and Calm cells have a blobbier outer corner). My edge-map fit was not stable enough to claim a better match.
- Rim light. The source rim is a soft pink-white glow that is strongest on the lower edges of the upper cells. Mine is a uniform blurred stroke, slightly whiter on the upper cells at full resolution.
- Icons. Wind, leaf, eye and pulse are the earlier drawings with thinner strokes. The source glyphs differ in detail. Sleep is not visible in the clip and its name is inferred.
- Background. It is a mesh gradient (10 x 17 nodes) sampled from the frames, plus a per-angle colour table for the disc. It does not change with the hour, because the four frames show the same background. Anything outside those hours is untested.
- HUD text. Same position and size; the source has slightly different letterforms and spacing.
- Motion. The one-hour eased turn is my reading of one in-between frame (14:32). The true timing curve is not observable from stills.
- Grain. The source is smoother; I kept a very light grain.
- The 「暂停」 / 「自动播放」 control in the source frames is the Xiaohongshu player. It is not part of this page.

## CFG

```js
const CFG = {
  cx: 1062.5, cy: 959.7, r: 512.4, labelR: 610,
  dIn: 124, dOut: 366, dOutActive: 381.5,
  sideDeg: 21.9, gap: 4.5,
  filletIn: 28, filletOut: 76,
  bulgeSide: 4, bulgeOut: 7, bulgeIn: 2,
  markD: 268, turnShift: 0.03,
  hoursPerSecond: 1 / 1.85,
};
```

## How to preview

From this folder:

```bash
python3 -m http.server 4173
```

Stills:

- http://127.0.0.1:4173/?hour=8&still=1
- http://127.0.0.1:4173/?hour=10&still=1
- http://127.0.0.1:4173/?hour=15&still=1
- http://127.0.0.1:4173/?hour=18&still=1
- http://127.0.0.1:4173/?hour=14.533&still=1 is the like-for-like frame for the 15:00 reference (the wheel was at 14:32 when it was captured).

Motion: open http://127.0.0.1:4173 with no query. The wheel advances about one hour every 1.85 seconds and loops. The first click or tap starts the ambient loop. The next click pauses the wheel. Drag or scroll scrubs. Arrow keys nudge the hour. Space toggles play. None of that changed.

## Files

- `artifacts/08-side.jpg`, `10-side.jpg`, `15-side.jpg`, `18-side.jpg`: source on the left, this recreation on the right. `15-side.jpg` uses `?hour=14.533`; `15-side-hour15.jpg` uses the plain `?hour=15`.
- `artifacts/08-ours.jpg` to `18-ours.jpg`: recreation frames at 1080 x 1920.
- `artifacts/daily-rhythm.zip`: the site (`index.html`, `styles.css`, `app.js`, `bg.js`, `README.md`, `grain.png`, `audio/`, `fonts/`).
- The same sheets, plus 11:00, are under `comparisons/`.
