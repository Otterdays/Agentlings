# Agentlings

A cozy sprite-style office where AI agents are cute little characters.

Each agent has its own desk in a snowy log cabin. You watch them type, wander and nap when idle, and click any agent to give it a job. Two reindeer roam the snow outside.

That's it: a little office, some cute agents, and you as the boss.

The agents are demo characters for now. No real AI is connected yet.

## Before you make anything

Read [DESIGN.md](DESIGN.md). It sets the look, and Deer v2 is the standard. AI agents also follow [AGENTS.md](AGENTS.md); `CLAUDE.md`, `GEMINI.md` and `CODEX.md` all point to the same two files.

## Run it

```bash
npm install
npm run dev
```

`npm run build` type-checks and builds to `dist/`.

## Pose sheet

Open `/sheet.html` while the app runs to see a design in 25 positions, in a 5 by 5 grid. Switch designs and Christmas at the top. `/sheet.html?design=deer-v1` opens one directly.

25 is the bare minimum for anything designed here. Register new designs in `src/sheet/sheets.ts`; fewer than 25 positions is an error.

## Website

`website/` is a plain static gallery of everything drawn so far: a wall of square pictures, five across, each centred in its box. Click one to see it whole. Open `website/index.html` to view it.

- `npm run gallery` re-renders every picture from the app into `website/images`. Run it after the art changes, and never edit that folder by hand. The first time on a new computer, run `npx playwright install chromium`.
- New rooms and designs are added to the wall in `scripts/export-gallery.mjs`.
- To hang more or fewer pictures in a row, change `--columns` in `website/style.css`. Phones use three.
- `.github/workflows/pages.yml` publishes the folder to GitHub Pages on every push to `main` that changes it. In the GitHub repository, set Settings, Pages, Source to **GitHub Actions** once.

## Rooms

Switch with **Cabin | Lodge** in the toolbar. Your choice is remembered.

- **Cabin**: the original. 6 desks, 4 agents.
- **Lodge**: twice as wide, same height. 12 desks, 8 agents, a great hall, a toy train and a cat. It opens zoomed in: drag, scroll or use the arrow keys to look around, click a crew member to glide to them, or press **See whole room**.

Both rooms have a snowy yard along the bottom, where the reindeer live.

## Brains

A brain decides what characters do. Each one lives in its own folder and can be removed without touching the others, the scene or the UI. All of them implement `Brain` (`src/brains/Brain.ts`).

| Brain | `id` | Folder | Drives | Runs |
| --- | --- | --- | --- | --- |
| Demo NPCs | `demo-npc` | `src/brains/demo` | Agents | Until you switch it off in the toolbar |
| Critters | `critters` | `src/brains/critters` | Every animal | Always |

**Agent brains** listen with `store.onCommand` and report with `store.patchAgent(id, patch, 'brain')`. They only send a status; the scene works out the walking, sitting and facing. Run one at a time. To swap it, change one line in `src/main.ts`.

**The critter brain** is the one central brain for all animals. It picks an action (`walk`, `graze`, `look` or `rest`) and a place to go, then calls `store.patchCritter`. It never reads or changes agents, and critters never take tasks.

## Code map

| Folder | Job |
| --- | --- |
| `src/core` | Typed state and the store. Everything else meets here. |
| `src/brains` | The brains above. |
| `src/scene` | Draws the rooms and moves the bodies. Only reads state, except for selecting an agent on click. |
| `src/scene/critters` | Critter bodies and models. |
| `src/sheet` | The pose sheet page. |
| `website` | The public gallery. |
| `scripts` | Renders the gallery pictures. |
| `src/ui` | Floating glass toolbar and crew panel. Christmas trim is in `trim.ts`. |

All art is drawn in code. The only image files are the gallery's pictures, which are rendered from that code.

### The two reindeer

Same animal, same brain, two ways of drawing it. The bubble overhead says which is which. Both take the same pose (`src/scene/critters/pose.ts`) and keep every body part separate.

| | Deer v1 | Deer v2 |
| --- | --- | --- |
| Folder | `src/scene/critters/reindeer-v1` | `src/scene/critters/reindeer-v2` |
| Method | Flat shapes stacked on a 2D canvas | Solid 3D parts melted into one hide by a WebGL shader, then lit and outlined |
| Parts | `parts.ts` | `parts.glsl.ts` |
| Posing | `rig.ts` | `skeleton.ts`, with jointed legs and planted hooves |
| Turning | Flips like a paper cutout | Turns for real, and can look at you |

`reindeer-v2/renderer.ts` runs the shader, 30 times a second. Without WebGL, Deer v2 is drawn with the v1 model.

## Adding things

- **A room**: add a `Layout` in `src/scene/layout.ts` and an entry in `src/core/rooms.ts`.
- **Another reindeer**: add a line to `critters` in `src/core/seed.ts`. Set `model` to `v1` or `v2`, and `name` to the text for its bubble.
- **A new animal**: add it to `CritterSpecies` in `src/core/types.ts`, its habits in `CritterBrain.ts`, its model under `src/scene/critters`, drawn from `CritterBody.ts`, and its 25 positions in `src/sheet/sheets.ts`.

The Lodge cat and toy train are scenery, so no brain drives them.

## Later

- **OpenCode** agent brain.
- **OpenRouter** agent brain. Its API key must stay on a local server, never in the browser bundle.
- **Jev** as a fast decision layer (an idea, not agreed yet). Jev (TypeSafe AI) returns typed values with confidence scores, not text, so it cannot do an agent's work. It could decide which agent gets a task, what status an agent's output means, and, when confidence is low, that the agent should ask you.
