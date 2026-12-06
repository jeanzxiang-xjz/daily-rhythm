# Daily Rhythm — visual pass after the 17:32 rejection

Started from the rejected tree (`petalOut` 613, `petalIn` 228, `halfOuter` 22.15, `halfInner` 18.8). Not a rewrite. This is not a claim that the page matches the source.

## What changed

- The outer arc now sits on the tick ring. `petalOut` went from 613 to 617 (the ring is at 618), closing the ~5px radial gap.
- The inner opening was the 7.4° left by `halfInner` 18.8 inside a 45° slot. `halfInner` is 23.0 and `halfOuter` is 22.8, so the sides meet. Measured along the shared edge, the inner separation is about 6px, the outer edge is about 0–1px off the neighbor, and the middle of the seam overlaps slightly so the frost can join. The corner radius stays 44px, so the cells are still shields rather than pie slices.
- The 9–14px seam stroke is gone. The edge is a hairline (about 0.3–1.1px) with a small blur. A blurred fill and an unclipped peach sheet sit across the active cell so the highlight is not only inside the clip.
- Cell fill is more translucent, and every cell samples one peach gradient centered on the active petal.
- Lower-left fog was pulled back from a bright veil. The extreme corner is close to the source blue; the milk under the wheel is still lighter than the stills.
- Dial type went from 19px / weight 500 to 22px / weight 650, and the falloff is longer, so far labels stay up instead of vanishing a few hours from the callout.
- Icon strokes went from 1.7 to 2.35, with a softer glow instead of a hard white halo.

## Still short of the source

- The cells still read as separate pieces. The source is one sheet of frosted glass: the peach bloom crosses the active edge and tints the neighbors, and the seam is a lit hairline. Here the inner gap is a few pixels, the color change at the boundary is still a step, and the highlight inside the active cell is flatter.
- The left peach volume is present and the corner blue is close, but the milk under the wheel is thinner and more even than the source, and the shaft of light from the active cell is less dimensional.
- Far tick labels last longer than in the rejected build and the letters are heavier, but they still thin out before the source does, and they are not as tight to the ring.
- Icons are heavier than the rejected line weight and still read more as strokes than marks sunk into the glass.
- Sleep (00–03) never turns to face the camera in the clip. The label is inferred.

The 「暂停」 / 「自动播放」 control in the source frames is the Xiaohongshu player. It is not part of this page.

## How to preview

From this folder:

```bash
python3 -m http.server 4173
```

Stills, frozen after fonts load:

- http://127.0.0.1:4173/?hour=8&still=1
- http://127.0.0.1:4173/?hour=10&still=1
- http://127.0.0.1:4173/?hour=15&still=1
- http://127.0.0.1:4173/?hour=18&still=1

Motion: open http://127.0.0.1:4173 with no query. The wheel advances on its own, about one hour every 1.85 seconds, and loops. The first click or tap starts the ambient loop (`audio/day.mp3`); the next click pauses the wheel. Drag vertically or scroll to scrub. Arrow keys nudge the hour. Space toggles play.

## Files

- `artifacts/08-side.jpg`, `10-side.jpg`, `15-side.jpg`, `18-side.jpg` — source on the left, this recreation on the right
- `artifacts/08-ours.jpg` … `18-ours.jpg` — the recreation frames at 1080×1920
- `artifacts/daily-rhythm.zip` — the site (html, css, js, font, grain, audio, readme)
- The same stills are also under `comparisons/`
