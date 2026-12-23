# Agentlings design rules

Read this before you make anything. It is the main design doc, and it wins over habit, convenience and your own taste. Only Ryan overrides it.

## The look in one line

A snug log cabin in the snow, full of small characters who feel solid, warm and alive, seen through clean frosted glass.

## The standard: Deer v2

Ryan approved Deer v2 as the model style for this project. Every new character, animal or hero prop is built this way and held to this quality.

**Use as the reference:** `src/scene/critters/reindeer-v2`. Run the app and look at it before you start.

1. **Solid, not stacked.** Build real 3D parts (rounded bones and soft balls) and blend them so they melt together like hide. Never assemble a character from flat circles and rectangles. That is the v1 method, kept only for comparison.
2. **Every part separate.** One function per part, with joints kept in their own file. Anyone can restyle, swap or remove one part without touching the rest.
3. **Real anatomy, cute proportions.** Deep chest, slim legs, joints that bend the correct way. Then a larger head, big dark eyes with one highlight, and soft ears.
4. **Real turning.** Characters rotate to face where they go, and glance toward the viewer when standing. Never flip like a paper cutout.
5. **Weight.** Feet plant and stay put while the body moves over them. Bodies sink, breathe and settle. Poses ease into each other.
6. **Three tones and ink.** Shadow, base and highlight with soft edges, plus a dark ink outline around the shape and where one part passes in front of another.
7. **Markings tell the story.** Cream belly, socks, dapples, a darker back. Small touches, placed on purpose.

## The 25-position rule

**25 positions, in a 5 by 5 grid, is the bare minimum for anything we design.** Fewer is not a render, it is a sketch. Do not show Ryan a design, or call one done, without its full sheet.

- The pose sheet lives at `/sheet.html` while the app runs. Register the design in `src/sheet/sheets.ts`. A sheet with fewer than 25 positions throws an error on purpose.
- All 25 must be truly different. Cover, at least:
  1. **Movement:** five steps through the main cycle.
  2. **Turning:** all eight directions, including the back.
  3. **Looking:** toward the viewer and away.
  4. **Every action**, with the moments on the way into it, seen from more than one side.
- Things that do not move still need 25: eight directions, on and off, in use and empty, worn and new, lit and dark.
- Check the sheet with Christmas on and off. Add positions past 25 whenever a design has more to show.

## Light and colour

- Warm indoors, cold outdoors. Firelight, lamps and string lights against blue snow.
- Light comes from above, left and in front.
- Shadows lean purple-brown, never grey or black.
- Colour comes from things in the scene: wood, wool, pine, berries, brass, snow.

| Role | Colour |
| --- | --- |
| Ink outline | `#2b1a14` (never pure black) |
| Coat brown | `#b07549` |
| Cream | `#f5e2c3` |
| Berry red | `#c8403a` |
| Pine green | `#3f8a5a` |
| Brass | `#f2c14e` (small accents only) |
| Snow blue | `#dbe7f7` |

## View

- Top-down room with objects facing the viewer, seen from slightly above. New solid models use the same tilt as Deer v2 (`PITCH` in its `renderer.ts`).
- Things lower on screen draw in front.
- Readable first. Know who someone is and what they are doing at a glance, in the widest view.

## States

- Every agent status is clear without reading text: pose, face and overhead sign all agree.
- Overhead signs draw after the lighting, so they stay crisp. They never cover the thing they describe.
- Animals carry a name bubble.

## Christmas

- A layer that can be switched off. Everything must look finished without it.
- Use it on characters and controls too: red nose, bell collar, candy cane border, snow cap.

## Interface

- Light liquid glass that floats over the scene: blurred, bright rim, soft shadow, rounded.
- Dark pine text. Berry red for the main action. Pine green for on.
- **Never** go back to dark brown panels with yellow buttons. Ryan rejected that look.
- Text stays easy to read over both snow and wood.
- Plain words on every control. No filler text.

## Craft

- All art is drawn in code. No image files in the app, no outside image links. The website gallery's pictures are the one exception: they are rendered from the code by `npm run gallery`.
- Keep the style in mind at real size: check it in the room, not only enlarged.
- Aim for 60 frames a second. Measure with a real GPU. Deer v2 re-renders 30 times a second to save work; do the same for new solid models.
- Speed never costs looks. Anything that gives up looks for speed is a choice in the Video panel, and starts at its best. [PERFORMANCE.md](PERFORMANCE.md) holds the budget and how to keep new art fast. `npm run perf` checks it.
- If WebGL is missing, show something simpler, never a hole.
- Respect the reduced motion setting.

## Gallery website

- A wall of square boxes, five across by default, filling the full width.
- Every picture is centred in its box.
- Every picture has its name at the top left: plain text, turning into a liquid glass panel on hover.
- Crew hang on warm wood, animals on snow, rooms fill their box.
- Finished designs go on the wall. `PICTURES.md` says how pictures are taken and what makes a good one.

## Where things stand

| Thing | Style |
| --- | --- |
| Deer v2 | The standard |
| Deer v1 | Old method, kept to compare. Do not copy it |
| Cat v2 | Built to the standard, waiting on Ryan's verdict. Sheet: `/sheet.html?design=cat-v2` |
| Cat v1 | The old flat cat, still in the Lodge to compare |
| Crew v2 (8 agents) | Built to the standard, waiting on Ryan's verdict. Sheets: `/sheet.html?design=crew-pip` and the rest. Switch to Flat in Video settings to compare |
| Solid furniture (9 pieces) | Built to the standard, waiting on Ryan's verdict. Sheets: `/sheet.html?design=furn-desk` and the rest. Switch to Flat in Video settings to compare |
| Rooms (walls, floors, windows, fireplace) | Older flat drawing. Still in use. Move them to the standard only when Ryan asks |
| Valley: land and 14 solid models | Approved 2026-12-23. Built to the standard. Sheets: `/sheet.html?design=valley-cottage` and the rest |
| Toolbar and crew panel | Approved glass direction |
| Video panel | Same glass, new, waiting on Ryan's verdict |

## Check before you call it done

1. Is its full sheet of 25 or more positions on `/sheet.html`, and does every one hold up?
2. Put it beside Deer v2 in the running app. Does it belong to the same world?
3. Watch it move in the room, including the moments between poses.
4. Look with Christmas on and off, in the Cabin and the Lodge, zoomed in and out.
5. Is every part still separate?
6. Does `npm run perf` pass?

If any answer is no, it is not done.
