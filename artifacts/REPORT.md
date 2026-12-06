# Daily Rhythm — visual pass after the 17:51 rejection

Started from the rejected tree: ring `r` 618, `petalOut` 617, `petalIn` 228, `halfOuter` 22.8, `halfInner` 23.0, fillet 44. Not a rewrite. Not a 1:1 match.

## What changed

The cells were separate clipped panes. Each one had its own backdrop blur and its own orange or blue fill, so the seam was a hard color step and the hub was a dark star of sky. That is what this pass changed.

- `petalIn` went from 228 to 186, so the opening in the middle is smaller. A blurred glass disc sits under every cell, and a soft hub fill covers the center. The dark star is frost now.
- Per-cell backdrop blur is off. The blur lives on that shared disc, so the wheel is one sheet with tints on top instead of eight frosted tiles.
- The active fill is no longer a solid orange. It is a milky peach light, unclipped, so it crosses the active edge and tints the neighbors. The body of the cell stays translucent over the shared glass.
- Edge strokes stay hairlines. The hard white ring stroke is thinner, and a blurred ring sits under it.
- Lower-left fog is thicker than the rejected frame, and the peach volume to the left of the ring is denser. Dial labels near the callout are softer than full white. Labels on the lower arc lose opacity as they enter the fog. `labelR` moved from 640 to 634. The big hour has a glow so it sits in the light.
- Icon strokes went from 2.35 back to 1.85, with a slight blur, so they sit lower in the glass.

Outer arc, slot closure, and fillet are the same idea as the rejected build: `petalOut` 617, `halfOuter` 22.8, `halfInner` 23.0, fillet 44.

## Still short of the source

- The seams are lit hairlines, and you can still see the cells. In the source the color swims across the boundary and the line is finer. A wedge of the hub is still more open than the source opening.
- The active light is milkier than the orange slab and still brighter and whiter than the source. The source glow looks like light inside the glass, with more peach in the body and a softer falloff.
- The lower-left milk is thicker than the rejected frame and still lighter and smoother than the source. The left peach is denser and less shaped than the source shaft.
- Near labels melt more than they did, and lower labels fade, but the curve still does not match the source. The big hour is softer and still crisper than the source numerals.
- Icons are softer and still read as line icons.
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
