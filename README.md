<div align="center">

<img src="assets/hero-banner.svg" width="100%" alt="A snug log cabin in the snow, with a warm lit window, pine trees and falling snow. Drawn in code." />

# Agentlings

**A cozy office of little agents in a snowy log cabin.** Watch them type, wander and nap, and click one to give it a job.

[![Gallery](https://img.shields.io/github/actions/workflow/status/Otterdays/Agentlings/pages.yml?style=for-the-badge&label=gallery&labelColor=2B1A14&logo=githubactions&logoColor=white)](https://github.com/Otterdays/Agentlings/actions/workflows/pages.yml)
[![Version](https://img.shields.io/badge/version-0.1.0-B07549?style=for-the-badge&labelColor=2B1A14)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-3F8A5A?style=for-the-badge&labelColor=2B1A14&logo=typescript&logoColor=white)](tsconfig.json)
[![Vite](https://img.shields.io/badge/Vite-F2C14E?style=for-the-badge&labelColor=2B1A14&logo=vite&logoColor=white)](vite.config.ts)
[![License](https://img.shields.io/badge/license-All%20rights%20reserved-C8403A?style=for-the-badge&labelColor=2B1A14)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Otterdays/Agentlings?style=for-the-badge&labelColor=2B1A14&color=C8403A&logo=github&logoColor=white)](https://github.com/Otterdays/Agentlings/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/Otterdays/Agentlings?style=for-the-badge&labelColor=2B1A14&color=3F8A5A)](https://github.com/Otterdays/Agentlings/commits)

<p>
  <a href="#highlights">Highlights</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#website">Website</a> &nbsp;·&nbsp;
  <a href="#project-structure">Structure</a> &nbsp;·&nbsp;
  <a href="#contributing">Contributing</a>
</p>

</div>

---

Two reindeer roam the snow outside, and a cat has the run of the house. The agents are demo characters for now, and no real AI is connected yet.

## Highlights

| | |
| --- | --- |
| **Solid characters & furniture** | Deer v2, Cat v2, the 8 crew members, 9 pieces of indoor furniture and 14 Valley models are built from real 3D parts, blended by WebGL shaders. |
| **Three places** | The **Cabin** for six desks, the **Lodge** for twelve, or the **Valley**: the Lodge with a whole snowy world outside. Switch in the toolbar. |
| **Measured speed** | `npm run perf` checks frame rate and drawing cost against a written budget. |
| **Pose sheet** | Every design is shown in 25 positions on `/sheet.html`. |
| **Swappable brains** | Agents and animals are driven by separate brains. Swap one in one line. |
| **A gallery from the code** | `website/` shows every picture, rendered from the app itself. |
| **Christmas layer** | Switch it off and everything still looks finished. |

## How it works

```mermaid
flowchart LR
  Brains["Brains<br/>decide what to do"] -->|"patchAgent / patchCritter"| Store["Store<br/>src/core"]
  UI["Toolbar and crew panel<br/>src/ui"] -->|"commands"| Store
  Store -->|"reads state"| Scene["Scene<br/>src/scene"]
  Scene --> Room["The room on screen"]
```

The scene only reads state, apart from selecting an agent on click. Brains only change state through the store. Nothing reaches across.

## Quick start

```bash
npm install
npm run dev
```

Then open the local address that Vite prints.

`npm run build` type-checks and builds to `dist/`. `npm run perf` checks speed against [PERFORMANCE.md](PERFORMANCE.md).

> [!TIP]
> On Linux, `npm run desktop` adds an **Agentlings** icon to the desktop and app menu. Double-clicking it builds the app and opens it in its own window (Brave, Chrome or Chromium). Closing the window stops it. If it will not open, look in `~/.local/share/agentlings/launch.log`. Run `npm run desktop` again if you move the project folder.

<details>
<summary><strong>Before you make anything</strong></summary>

Read [DESIGN.md](DESIGN.md). It sets the look, and Deer v2 is the standard. AI agents also follow [AGENTS.md](AGENTS.md). `CLAUDE.md`, `GEMINI.md` and `CODEX.md` all point to those two files.

</details>

## Pose sheet

Open `/sheet.html` while the app runs to see a design in 25 positions, in a 5 by 5 grid. Switch designs and Christmas at the top. `/sheet.html?design=deer-v1` opens one directly.

25 is the bare minimum for anything designed here. Register new designs in `src/sheet/sheets.ts`. Fewer than 25 positions is an error.

## Website

Live at **https://otterdays.github.io/Agentlings/**.

`website/` is a plain static gallery of everything drawn so far: a wall of square pictures, five across, each centred in its box. Click one to see it whole. Open `website/index.html` to view it locally.

- `npm run gallery` re-renders every picture from the app into `website/images`. Run it after the art changes, and never edit that folder by hand. The first time on a new computer, run `npx playwright install chromium`.
- Everything on the pose sheet goes on the wall by itself. Close-ups of the rooms are one line each in `scripts/shots.mjs`.
- **Ask for pictures:** write `@pictures` to an AI agent, alone or with a subject, such as `@pictures the coffee bar`. It takes them, checks them and publishes them, following [PICTURES.md](PICTURES.md).
- To hang more or fewer pictures in a row, change `--columns` in `website/style.css`. Phones use three.
- `.github/workflows/pages.yml` publishes the folder to GitHub Pages on every push to `main` that changes it.

## Rooms

Switch with **Cabin | Lodge | Valley** in the toolbar. Your choice is remembered. A first visit opens in the Valley.

- **Cabin**: the original. 6 desks, 4 agents.
- **Lodge**: twice as wide, same height. 12 desks, 8 agents, a great hall, a toy train and the old cat (Cat v1). It opens zoomed in: drag, scroll or use the arrow keys to look around, click a crew member to glide to them, or press **See whole room**.

- **Valley**: the Lodge with its door open on a whole world. A campfire square, market stalls, a river with a bridge, a village with a clock tower, a frozen pond, forest, mountains and northern lights. The crew walk outside when they wander. Drag, scroll or use the arrow keys to look around in every direction. **See whole valley** shows it all, and a click on the land goes there.

The Cabin and Lodge have a snowy yard along the bottom, where the reindeer live. In the Valley they have a meadow.

## Video settings

Press **Video** in the crew panel. Everything starts at its best, nothing turns itself down, and **Best look** puts it all back.

| Setting | Choices |
| --- | --- |
| Style | Solid (3D models for crew and furniture) or Flat (the older 2D drawing, kept to compare) |
| Sharpness | Full, 75%, 50% of the screen's pixels |
| Frames a second | Most (follows the screen), 30, 15 |
| Snowfall | Full, Light |
| Drawing | New (graphics card) or Old (the original 2D canvas, kept to compare) |
| Frosted glass | On or off |
| Slow down behind other windows | Off. When on, 10 frames a second while you work elsewhere |
| Show frame rate | Off |

## How the room is drawn

Drawing code talks to a 2D canvas, `c`. Normally `c` is really `src/scene/gpu/painter.ts`, which takes the same calls, writes them down, and sends the whole frame to the graphics card at once. Without WebGL 2, or with Drawing set to Old, `c` is a plain canvas and everything still works.

[PERFORMANCE.md](PERFORMANCE.md) has the speed baseline, the budget and the rules for new art.

## Brains

A brain decides what characters do. Each one lives in its own folder and can be removed without touching the others, the scene or the UI. All of them implement `Brain` (`src/brains/Brain.ts`).

| Brain | `id` | Folder | Drives | Runs |
| --- | --- | --- | --- | --- |
| Critters | `critters` | `src/brains/critters` | Every animal | Always |
| Demo NPCs | `demo-npc` | `src/brains/demo` | Agents | Until you switch it off in the toolbar |

**Agent brains** listen with `store.onCommand` and report with `store.patchAgent(id, patch, 'brain')`. They only send a status; the scene works out the walking, sitting and facing. Run one at a time. To swap it, change one line in `src/main.ts`.

**The critter brain** is the one central brain for all animals. It picks an action (`walk`, `graze`, `look` or `rest`) and a place to go, then calls `store.patchCritter`. It never reads or changes agents, and critters never take tasks.

## Animals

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

### The cat

**Cat v2** (`src/scene/critters/cat-v2`) is a solid model like Deer v2, and both share `critters/solid.ts` for shapes, light and ink. It lives in every room. The critter brain names a place (fire, rug, tree, coffee, someone's desk) and something to do: walk, zoomies, sit, wash, loaf, sleep, stretch, knead, or play with its yarn. It walks round the furniture to get there. Click it to pet it.

## The Valley

| File in `src/scene/world` | Job |
| --- | --- |
| `map.ts` | Where everything is: river, paths, pond, houses, trees. Move or add things here |
| `models.ts` | The 14 solid models, one function per part |
| `solidProp.ts` | Renders a model once, with Deer v2's light, tilt and ink, and keeps the picture |
| `prop.ts` | Draws a model on its shadow, or something simpler without WebGL |
| `ground.ts` | One shader that paints snow, water, paths, cobbles and sky |
| `Valley.ts` | Smoke, water, fire, glows, and what is on screen |

The land is painted in 1024 pixel squares as they come into view. The crew can only cross the river at the bridge.

## Adding things

- **Something in the Valley**: add a `put(...)` line to `PLACES` in `map.ts`. A new kind of thing goes in `models.ts`, gets its words in `src/sheet/valley.ts`, and how much floor it blocks in `FOOTING`. Its sheet of 30 positions follows by itself.
- **A room**: add a `Layout` in `src/scene/layout.ts` and an entry in `src/core/rooms.ts`.
- **Another reindeer**: add a line to `critters` in `src/core/seed.ts`. Set `model` to `v1` or `v2`, and `name` to the text for its bubble.
- **A new animal**: add it to `CritterSpecies` in `src/core/types.ts`, its habits in `CritterBrain.ts`, its model under `src/scene/critters`, drawn from `CritterBody.ts`, and its 25 positions in `src/sheet/sheets.ts`.

The Lodge's Cat v1 and toy train are scenery, so no brain drives them.

## Project structure

```text
Agentlings/
├── .claude/agents/           # the pictures agent, for @pictures
├── .github/workflows/        # pages.yml publishes website/ to GitHub Pages
├── assets/                   # the hero banner for this README
├── scripts/                  # perf check, gallery, shots and desktop launcher
├── src/
│   ├── brains/               # what the characters do, one folder per brain
│   ├── core/                 # typed state and the store, where everything meets
│   ├── scene/                # draws the rooms and moves the bodies
│   │   ├── crew-v2/          # solid 3D crew models and jointed skeleton
│   │   ├── critters/         # Deer v1, Deer v2, Cat v1 and Cat v2
│   │   ├── furniture/        # 9 solid 3D indoor furniture models
│   │   ├── gpu/              # the painter that draws the room on the graphics card
│   │   └── world/            # the Valley: its map, its land and its solid models
│   ├── sheet/                # the pose sheet page
│   └── ui/                   # glass toolbar, crew panel, Christmas trim, video settings
├── website/                  # the public gallery
├── AGENTS.md                 # rules for every AI agent
├── DESIGN.md                 # the look, and what has been approved
├── PERFORMANCE.md            # the speed budget and how to keep new art fast
├── PICTURES.md               # how gallery pictures are taken
├── README.md                 # this file
├── index.html                # the app's page
├── package.json              # scripts and dependencies
├── sheet.html                # the pose sheet page
└── vite.config.ts            # build setup
```

## Contributing

Read [DESIGN.md](DESIGN.md) and [AGENTS.md](AGENTS.md) before you change anything you can see. Before you finish, run `npm run build` and `npm run perf`. Perf must end with "Within the baseline."

All rights reserved. See [LICENSE](LICENSE). You may look at the code, but you may not use, copy, change or share it without written permission from Ryan.

<p align="center"><a href="#agentlings">Back to top</a></p>
