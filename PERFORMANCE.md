# Agentlings performance

The rule: **fast, with no loss of looks.** Anything that gives up looks for speed is a choice in the Video panel and starts at its best.

## Run the check

```bash
npm run perf
```

It measures all three rooms on your graphics card, compares them with the budget below and exits 1 if anything is over. It takes under a minute. Run it on a quiet machine. The first time on a new computer, run `npx playwright install chromium`.

Run it before and after any change to how things are drawn.

## Budget

The numbers live in `scripts/perf.mjs`. Change them there and here together, with a reason.

| Measure | Budget | Cabin, 2026-12-16 | Lodge, 2026-12-16 | Valley, 2026-12-22 | What breaks it |
| --- | --- | --- | --- | --- | --- |
| Frames a second | at least 55 | 60 | 60 | 60 | Anything below |
| Script per frame, median | 3 ms | 1.0 ms | 1.2 ms | 1.2 ms | Work redone every frame |
| Shapes per frame | 1200 / 1800 / 1800 | 822 | 1196 | 1455 | Still art not wrapped in `still()` |
| Line pieces per frame | 3000 | 679 | 887 | 971 | Big or many live curves |
| New kept pictures in 5 s | 15 | 0 | 0 | 0 | A `still()` key that changes all the time |
| Remembered paths | 120 | 15 | 16 | 16 | `path()` built from a moving value |
| Unlike the old drawing | 0.5% of pixels | 0.09% | 0.10% | 0.20% | The two painters disagreeing |

Scene for the check: 1600x1000 window at 1.6x (2560x1600 pixels), demo brain off, everyone working.

## Reference machine and baseline

Intel Iris Xe (Alder Lake), 16 threads, Linux, Chromium headless with the real GPU. Three runs each, alternating, 2560x1600, demo brain on.

| | Before (2D canvas) | After (GPU painter) |
| --- | --- | --- |
| Frames a second, Cabin / Lodge | 33 / 29 | 61 / 61 |
| CPU time per frame | 34 / 41 ms | 7.8 / 7.0 ms |
| CPU use (100 = one core) | 109 / 110 | 48 / 43 |
| GPU busy time per frame | 15 ms | 9.5 ms |
| Script per frame | 2.3 / 3.7 ms | 0.9 ms |

About twice the frames for less than half the CPU. It is not 100 times. A page that does nothing but move a full-screen picture behind two glass panels already costs about 20% of a core and 19% of this GPU, so that is the floor in a browser.

Timings move with the machine. Counts (shapes, lines, pictures, paths) do not, so trust those first.

## Keep new art fast

- **Still things go in `still()`** (`src/scene/draw.ts`). Drawn once, reused. Put everything that changes the look in the key.
- **Never build a `path()` string from a moving value.** Every string is remembered forever. Use `c.moveTo`, `c.quadraticCurveTo` and friends.
- **Use `dot()`** for snow, sparkle and other plain round specks.
- **Skip what is off screen** with `seen()`.
- **Solid models:** skip far parts with `near()`, and re-render 30 times a second, as Deer v2 does.
- **Solid things that stand still** go through `drawSolidProp` (`src/scene/world/solidProp.ts`) inside `still()`. Rendered once, then as cheap as any picture.
- **In a model's shader, mention the model as few times as you can.** Every mention is another copy to compile, and compiling is what a first visit waits for. Loop instead of repeating a line.
- **No per-frame canvases, gradients or `drawImage` of the whole room.** Make them once.
- **Panel effects:** animate only `opacity` or `transform`. Animating `filter` repaints the glass every frame.
- **New canvas calls:** the painter only knows what the art uses. It throws if it meets something else: one shape per `path()`, colours as `#rrggbb` or `rgba()`, clips to an unturned box or oval. Add the call to `src/scene/gpu/painter.ts`, then run `npm run perf`.

## When it gets slow

1. `npm run perf`. The failing line says where to look.
2. Video > Show frame rate, then Drawing > Old, to compare the two painters.
3. In Chrome DevTools, record a Performance trace. A busy GPU process usually means something is being redrawn that could be kept.

## Known limits, not yet worth the work

- Solid models are the largest single GPU cost for their size. Each new animal adds about 1 to 3 ms of GPU time per re-render.
- With nothing cached, a first visit to the Valley loads in about 2 seconds, then fills in over about 3 more, in short stops, while its models compile. Zooming redraws everything: up to half a second normally, about 2 seconds if the models are still compiling.
- The still room and its lighting fill every pixel, every frame.
