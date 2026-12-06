# Daily Rhythm

A visual study of the glass time-wheel from the Xiaohongshu post 《玻璃时轮：转动一天的声音》 by 界面之外. This is not an official site, product, or asset pack. The ambient track is the audio from that clip.

The bottom-right 「暂停」 / 「自动播放」 controls in the source stills belong to the Xiaohongshu player. They are not part of this page.

## Open it

No build step. From this folder:

```bash
python3 -m http.server 4173
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173).

On a phone-sized window the scene is full bleed, 9:16. On a wider screen it sits centered, with the rest of the window letterboxed.

The day advances on its own, about one hour every two seconds, and loops. Browsers usually block sound until a gesture: click or tap the scene once and the ambient loop starts. Click again to pause the wheel. Drag vertically (or scroll) to scrub. Arrow keys nudge the hour. Space toggles play.

Freeze a frame for comparison:

- [http://127.0.0.1:4173/?hour=8&still=1](http://127.0.0.1:4173/?hour=8&still=1)
- [http://127.0.0.1:4173/?hour=10&still=1](http://127.0.0.1:4173/?hour=10&still=1)
- [http://127.0.0.1:4173/?hour=11&still=1](http://127.0.0.1:4173/?hour=11&still=1)
- [http://127.0.0.1:4173/?hour=15&still=1](http://127.0.0.1:4173/?hour=15&still=1)
- [http://127.0.0.1:4173/?hour=14.533&still=1](http://127.0.0.1:4173/?hour=14.533&still=1) (the like-for-like frame for the 15:00 reference, which was captured at about 14:32)
- [http://127.0.0.1:4173/?hour=18&still=1](http://127.0.0.1:4173/?hour=18&still=1)

## What the wheel is

Eight states, three hours each, reading clockwise as the day moves forward. The current hour stays pinned to the left edge of the dial.

| Hours | State | Mark |
| --- | --- | --- |
| 00–03 | Sleep | moon |
| 03–06 | Rest | cloud |
| 06–09 | Breathe | wind |
| 09–12 | Focus | eye |
| 12–15 | Energy | leaf |
| 15–18 | Stress | pulse |
| 18–21 | Burnout | pill |
| 21–00 | Calm | seated figure |

Sleep is the one name that never turns to face the camera in the source clip. The petal is there, on the night side of Rest, but its label is not readable in the stills. The other seven names and icons are taken from the frames.

## Comparisons

`comparisons/` holds the source stills (`reference/`) and renders at the same hours (`08-ours.jpg` … `18-ours.jpg`), plus side-by-side contact sheets (`08-side.jpg` …). The player button in the reference frames is the only element intentionally left out.

## Gaps vs the source

The wheel is fitted to measurements of the source frames: ring centre (1062.5, 959.7), radius 512.4, cells spanning about 124 to 366 px from the centre, tangential numerals and the three tick lengths. The latest pass measured the far upper cells against the source (their outer edges were a few px short at the corners and the seams between them showed a dark wedge), closed those seams with a soft peach seam light, gave far upper cells a peach outer rim, added a hub-end light and a milky lift that exist only for half-active cells (14:32), gave far lower cells a thin crisp cool edge, moved the shaft hug and saturation back up to the confirmed zone, and added a signed mottled volume layer to the fog (`EDGES` in `app.js`, painted onto the `#edges` and `#tone` canvases, plus an outer ring glow in the SVG). It is not a 1:1 match. What matches, what does not, and the numbers are in `artifacts/REPORT.md`.

The background mesh, the shaft and fog layers and the disc colour table in `bg.js` are fitted to the same four reference frames. They are gradient models, not images, but the match in those regions is by construction. The background does not change with the hour.

The 15:00 reference frame was captured at about 14:32, so compare it with `?hour=14.533&still=1`. `?hour=15` is only an on-the-hour control.

Sleep (00–03) never faces the camera in the source clip. The name on that cell is inferred.
