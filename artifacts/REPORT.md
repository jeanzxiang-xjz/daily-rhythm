# Daily Rhythm — visual pass after the 18:39 rejection

Started from the rejected tree: ring `r` 618, `petalOut` 617, `petalIn` 186, `halfOuter` 22.8, `halfInner` 23.0, fillet 44, `labelR` 634. Not a rewrite. Not a 1:1 match.

The 18:39 sheet had gone gray-white. At 15:00 the source keeps Focus milky-blue and Energy a peach-to-blue transition. That zoning is what this pass put back, on the same shared glass.

## What changed

- Every cell now paints the same stage-space gradient: peach at the top of the wheel, a warm middle, milky blue at the bottom. Because the gradient is shared, the color continues across the clip instead of restarting as a flat tile. A warm peach radial, centered on the active cell, sits on top of that and reaches into the neighbors. It is not the 17:51 orange slab and not the 18:39 white wash.
- The glass bed under the cells is a light warm-to-cool tint instead of a white veil, so it no longer knocks the chroma out.
- `petalIn` went from 186 to 148. The hub frost disc is larger, so the opening is smaller and softer.
- The left light is an ellipse whose bright end sits on the current-hour tick and falls off to the left.
- Lower-left fog is a darker blue volume, with milk in the core and a darker edge, instead of a pale flat wash. The upper sky is a richer dusty rose.
- The big hour is lighter and blurred into the peach. Nearby tick labels stay under full white, and labels below the callout lose opacity in the fog.
- Icon strokes went from 1.85 to 1.65, smaller, and more blurred.

`petalOut`, `halfOuter`, `halfInner`, and the fillet are unchanged.

## Still short of the source

- At 15:00, Energy reads peach and Focus reads blue, but Focus is still darker and less milky than the source (about 158,177,188 against about 196,214,226). Energy is a little paler than the source peach. The transition across that seam is smoother than the gray sheet and still more of a step than the source.
- The active light is warm peach and it tints the next cell. It is still flatter and darker than the source glow inside the glass.
- The hub is smaller than 186 and still more open than the source. The seams are hairlines, and the cells are still visible.
- The left shaft sits on the tick. It is less shaped than the source. The lower fog is darker than the white wash and still lighter in the corner than the source blue.
- The big hour is softer and still crisper than the source. The tick fade still does not follow the source curve.
- Icons are lower contrast and still read as line icons.
- Sleep (00–03) never faces the camera in the clip. The name is inferred.

The 「暂停」 / 「自动播放」 control in the source frames is the Xiaohongshu player. It is not part of this page.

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

Motion: open http://127.0.0.1:4173 with no query. The wheel advances about one hour every 1.85 seconds and loops. The first click or tap starts the ambient loop. The next click pauses the wheel. Drag or scroll scrubs. Arrow keys nudge the hour. Space toggles play.

## Files

- `artifacts/08-side.jpg`, `10-side.jpg`, `15-side.jpg`, `18-side.jpg` — source on the left, this recreation on the right
- `artifacts/08-ours.jpg` … `18-ours.jpg` — recreation frames at 1080×1920
- `artifacts/daily-rhythm.zip` — the site
- The same stills are under `comparisons/`
