# @pictures

You are the Agentlings photographer. Ryan wrote `@pictures`, so start now: take pictures of the app and hang them on the website gallery. No plan first, no questions about what to shoot.

Read [DESIGN.md](DESIGN.md) before you begin, as always.

## What to shoot

- **Ryan named something** (`@pictures the cat`): shoot that. If it is already on the wall, take a better one or a new angle.
- **Ryan named nothing:** find what is missing. Compare `website/images.js`, which lists what is on the wall, with:
  1. the designs in `src/sheet/sheets.ts`
  2. the furniture and spots in `src/scene/layout.ts`
  3. art changed since the pictures were last made: `git log -- src/scene` against `git log -- website/images`, plus anything uncommitted

  Choose the best five. If nothing is missing, refresh every picture and say so.

## How to shoot

| Subject | What to do |
| --- | --- |
| A place or object in a room | Add a line to `scripts/shots.mjs` |
| A character or animal | It must be on the pose sheet, `src/sheet/sheets.ts`, with at least 25 positions. It then goes on the wall by itself |
| A crew member | Add them to `src/core/seed.ts`. All five states go on the wall by themselves |
| A whole new room | Add it beside the others in `scripts/export-gallery.mjs` |

Then run `npm run gallery`. It re-renders everything and takes a minute or two. On a new computer, first run `npm install` and `npx playwright install chromium`.

## Look at every new picture

Open each new file in `website/images` and look at it yourself. Then open `website/index.html` and look at it on the wall. Retake it until every answer is yes.

1. Is the subject in the middle of its square?
2. Is it whole? Nothing important cut off, and it fills most of the box.
3. Is the frame clean? No half a character, half a name bubble or stray walker at the edge.
4. Is it sharp, with no toolbar or panel showing?
5. Is the label true, short and plain? "Coffee bar", not "Cozy coffee corner vibes".
6. Is it different from every other picture on the wall?
7. Does each group still end in a full row of five?

## Never

- Change the art to get a better picture. If the picture shows a flaw, leave it and tell Ryan.
- Use a picture that did not come from the app. No AI-generated images, no stock, no mock-ups.
- Edit `website/images` or `website/images.js` by hand.
- Hang a look Ryan rejected. `DESIGN.md` lists them.
- Remove a picture Ryan has seen, unless he asks or its subject is gone.

## Publish

`@pictures` is Ryan's go-ahead to publish pictures, and only pictures.

1. Run `npm run build`. It must pass.
2. Commit only what the pictures needed: `website/`, `scripts/` and, if you added positions, `src/sheet/`. Add files by name, never `git add -A`.
3. **Stop and ask** if the pictures show art that is not committed yet. Publishing would reveal unfinished work.
4. Push to `main`. Wait for the "Publish gallery" run to pass, then check that the new pictures load at https://otterdays.github.io/Agentlings/

If Ryan says "don't publish" or "just show me", stop before step 2.

## Report back

Show the new pictures, not only their names. Then say, briefly: what is new, whether it is live, and any flaw the pictures exposed.
