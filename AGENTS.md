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

## Then the basics

- `npm run dev` runs the app. `npm run build` type-checks and builds. The build must pass before you finish.
- [README.md](README.md) has the code map, the brains and how to add rooms and animals.
- State lives in `src/core`. The scene draws it, brains change it. Keep them apart.
- Brains stay separate and identified. Agent brains only touch agents. The one critter brain drives every animal.
- Never replace something Ryan can currently see with a new version. Add the new one beside it, or behind a switch, until Ryan picks.
- Visuals come first. Do not connect real AI services until Ryan asks. API keys never go in browser code.
- When the art changes, run `npm run gallery` so the `website/` gallery matches.
- Update the docs when the work changes what they say.
