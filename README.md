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

The shields now sit against the tick ring and the peach frost spills out of the active cell into its neighbors. What is still short of the stills:

- The seams are thin and lit, but a little wider than the source hairline, especially toward the inner caps.
- The photographed glass has a finer self-lit edge and more color swimming between cells. This pass is closer, and the blocks are still a bit more separate.
- The left side carries peach light and milky blue fog. The source fog is thicker and less even.
- Nearby dial labels are larger and tighter to the ring. Far labels still drop off a little faster than the stills.
- Sleep (00–03) never faces the camera in the clip. The name is inferred.
