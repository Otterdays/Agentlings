# Agentlings: rules for every agent

## STOP. Design rules come first

**Read [DESIGN.md](DESIGN.md) in full before you make a single thing.** Before code, before a plan, before a mock-up, before a "quick fix" to anything visible. Every session, every agent, every subagent.

1. Read `DESIGN.md`.
2. Look at the standard it names: Deer v2, in `src/scene/critters/reindeer-v2`.
3. Then start, and follow the rules as you work.
4. Render at least **25 positions in a 5 by 5 grid** for anything you design. This is the bare minimum, with no exceptions. Use `/sheet.html`, and show Ryan the whole sheet.
5. Finish with the checklist at the end of `DESIGN.md`, using the running app.

If a request conflicts with `DESIGN.md`, say so and ask Ryan. Do not quietly break a rule. If Ryan approves or rejects a look, update `DESIGN.md` in the same piece of work.

If you hand work to another agent, tell it to read `DESIGN.md` first.

## Keep it fast

Read [PERFORMANCE.md](PERFORMANCE.md) before you add or change anything that is drawn.

- Run `npm run perf` before you finish. It must end with "Within the baseline."
- Never raise a budget to make it pass. Fix the cause, or ask Ryan.
- Speed never costs looks. A trade goes in the Video panel and starts at its best.
- Still art goes in `still()`. Never build a `path()` string from a moving value.

## When Ryan writes `@pictures`

Read [PICTURES.md](PICTURES.md) and start taking pictures straight away. Do not reply with a plan or ask what to photograph. Words after `@pictures` say what to shoot. Nothing after it means find what the gallery is missing.

## Then the basics

- `npm run dev` runs the app. `npm run build` type-checks and builds. The build must pass before you finish.
- `npm run perf` checks speed and drawing against [PERFORMANCE.md](PERFORMANCE.md).
- [README.md](README.md) has the code map, the brains and how to add rooms and animals.
- State lives in `src/core`. The scene draws it, brains change it. Keep them apart.
- Brains stay separate and identified. Agent brains only touch agents. The one critter brain drives every animal.
- Never replace something Ryan can currently see with a new version. Add the new one beside it, or behind a switch, until Ryan picks.
- Visuals come first. Do not connect real AI services until Ryan asks. API keys never go in browser code.
- When the art changes, the `website/` gallery is out of date. Follow `PICTURES.md` to refresh it.
- Update the docs when the work changes what they say.
