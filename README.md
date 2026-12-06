# Daily Rhythm

A visual study of the glass time-wheel from the Xiaohongshu post 《玻璃时轮：转动一天的声音》 by 界面之外. This is not an official site, product, or asset pack. The sounds are cut from the audio of that clip (see Sound below).

The bottom-right 「暂停」 / 「自动播放」 controls in the source stills belong to the Xiaohongshu player. They are not part of this page.

## Open it

No build step. From this folder:

```bash
python3 -m http.server 4173
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173).

On a phone-sized window the scene is full bleed, 9:16. On a wider screen it sits centered, with the rest of the window letterboxed.

On a first visit a short card explains what the page is and asks for one tap on Begin (browsers block sound until a gesture). The wheel then turns from midnight to the current hour, playing the day so far, and settles on Now. The rest is in the next section.

Freeze a frame for comparison (these hide all controls and never start sound, so they stay pixel-identical to the visual study):

- [http://127.0.0.1:4173/?hour=8&still=1](http://127.0.0.1:4173/?hour=8&still=1)
- [http://127.0.0.1:4173/?hour=10&still=1](http://127.0.0.1:4173/?hour=10&still=1)
- [http://127.0.0.1:4173/?hour=11&still=1](http://127.0.0.1:4173/?hour=11&still=1)
- [http://127.0.0.1:4173/?hour=15&still=1](http://127.0.0.1:4173/?hour=15&still=1)
- [http://127.0.0.1:4173/?hour=14.533&still=1](http://127.0.0.1:4173/?hour=14.533&still=1) (the like-for-like frame for the 15:00 reference, which was captured at about 14:32)
- [http://127.0.0.1:4173/?hour=18&still=1](http://127.0.0.1:4173/?hour=18&still=1)

## Interaction and sound model

One value, the hour on the wheel, drives the glass, the caption and the sound. Every way of moving it goes through the same motion code, so the same hour crossing makes the same tick or chime whatever caused it.

| Mode | What it means | How you get there |
| --- | --- | --- |
| Live | The wheel rests on the current local hour and steps forward at each real hour. The Now button shows the exact time. | After Begin, or the Now button (`N`, `Home`) |
| Preview | The day plays forward by itself, one hour per 1.85 s, looping. | Preview the day button, `Space` |
| Exploring | You hold the wheel. It always comes to rest on a whole hour. | Drag, scroll, arrow keys, tap a cell |

| Input | Result |
| --- | --- |
| Drag up or down, or scroll | Turns time. The ring edge follows the finger 1:1, down means later. On release it keeps a little momentum and clicks into the nearest hour. |
| Tap a cell | Glides to that state. Tapping the lit cell replays its note. Tapping elsewhere does nothing. |
| `↑` `↓` / `←` `→` | One hour. With `Shift`, one state (three hours). |
| `Space` | Preview on or off. |
| `N` or `Home` | Back to Now. |
| `M` | Sound on or off. |

Play and Sound are separate on purpose: Play is motion, Sound is audio. Muting never stops the wheel and pausing never silences the state.

### Sound

The source clip is not an ambient loop. It is about 19 s of silence-separated events: dry ticks around 2.3 kHz and tuned glass notes (B4 E5 F#5 A5 B5). `scripts/build-sprite.py` cuts the clean ones into `audio/glass-sprite.wav` plus `audio/glass-sprite.json`, and `audio.js` plays them:

- Tick: one at every whole hour the wheel passes, quieter when slow, never faster than about 28 per second. Silent in Live mode.
- Chime: a glass note when the wheel enters a new state. Pitch tracks how activated the state is, so the day draws an arc: Sleep B4, Rest D5, Breathe F#5, Focus A5, Energy B5, Stress D6, then Burnout A4 and Calm E5. At most five per second.
- Ambience, the background layer, with two versions chosen by URL: `?ambience=chime` (the default, also what you get with no parameter) or `?ambience=nature`. Both read the same continuous state value as the cells, so they cross over while the cells hand over, and neither plays while the wheel is moving fast, while sound is off, or before Begin.
  - Chime (default): sparse, very light music-box / wind-chime notes (a sine tine with a short upper partial, 0.1 to 0.75 s decay, a little stereo spread). No held tone, no low end, no pulse. Notes come from the D major pentatonic scale (D E F# A B), the key of the glass notes, and sit well under them (about -21 dBFS peak). Density and height follow the state: about one event every 16 s in Sleep, 13 s in Burnout, 6.5 s in Rest, 5.5 s in Calm, 4.2 s in Breathe, 3.4 s in Focus, 2.5 s in Energy and 1.9 s in Stress. An event is one note, or about a third of the time a short two-note pair.
  - Nature (`?ambience=nature`): all of it is synthesized in `audio.js` from Web Audio oscillators and filtered noise, so there are no recordings and no third-party licenses. Wind is pink noise, high-passed at 520 Hz (two stages, no rumble) and low-passed around 1.3 to 2.3 kHz (no hiss), with slow, unequal gusts. Leaf rustle is noise in a 2.6 kHz band with random flutter. Birds are short sine chirps with pitch glides (a two-note tweet, a falling whistle, a short trill, a cheep) at low level through a little reverb. Crickets are soft pulsed 3 kHz chirps. By state: Sleep is almost silent with a very rare cricket; Rest has sparse birds; Breathe has the most birds and a light breeze; Focus and Energy have breeze and leaves with an occasional bird; Stress is the strongest wind, still soft; Burnout and Calm have crickets and a fading breeze. Peak level of the layer is about -25 to -21 dBFS, under the ticks and glass notes.
- Buttons: a soft tick.

Nothing plays before Begin. The Sound choice is remembered. Sound pauses when the tab is hidden. The frozen `?hour=` / `?still=1` frames never start audio.

The caption under the time says what the state means in the day. That copy, in English and Chinese, is proposed wording and not from the source clip. The page picks Chinese when the browser language is Chinese; force it with `?lang=zh` or `?lang=en`. `?now=14:32` (or `14:32:50`) fakes the clock for testing.

The wheel reads the nearest hour, as in the source: at 14:32 it shows 15:00 and Stress, while the Now button says 14:32. Live mode therefore rests on the current whole hour (14:00, Energy) so the two never contradict.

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
