# Parrv Luthra: portfolio

A cinematic, real-time 3D portfolio: nine chapters of live-rendered scenes that you scroll through, play or explore.

**Live: https://ppt-portfolio-zeta.vercel.app**

## Tech

- [Next.js](https://nextjs.org) (App Router), React and TypeScript, styled with CSS Modules
- A custom engine on [three.js](https://threejs.org): timeline, scroll and play modes, transitions, bloom and Explore mode
- Hand-written GLSL shaders
- Playwright end-to-end and visual checks, run by GitHub Actions
- Deployed on Vercel

## Run it

Needs Node 22 and pnpm.

```bash
pnpm install     # also wires up the git hooks
pnpm dev         # http://localhost:3000
pnpm lint
pnpm typecheck
pnpm build
pnpm exec playwright install chromium   # once
pnpm test:e2e    # after a build
```

Useful addresses: `/?lite=1` is the text version, `/?film=1` keeps the 3D film on a slow machine, `/?debug=1` exposes the debug hook the tests use, and `/#vantage` opens the film at a chapter.

## How it is organised

| Path | What is in it |
|---|---|
| `src/content/` | Every word of copy and every project fact, plus the site URL (`site.ts`) |
| `src/scenes/` | One file per scene (geometry, shaders, camera, on-screen text), the beat timings and the scene registry |
| `src/engine/` | What drives the scenes: renderer, timeline, scroll, transitions, Explore mode |
| `src/components/` | The deck's controls, project panels, mini-demos and the text version |
| `src/demos/` | State for the scripted mini-demos |
| `src/app/` | Routes: the home page, `/work/<slug>`, sitemap and robots |
| `legacy/` | The original single-file deck, kept as a read-only reference |

Components and scenes import their copy from `src/content/`; they do not hard-code it.

## Add a project

1. In `src/content/projects.ts`, export a `Project` (the type is in `types.ts`) and add it to `projects` under its slug. This gives it a `/work/<slug>` page, a share image, a sitemap entry and a place in "Next project".
2. In `src/content/chapters.ts`, add the slug to the `items` of the chapter that presents it. The work page uses this to open the film at the right place.
3. To show it on the "More work" wall, give it a `wall` tag and footer and add it to `wallProjects`. The wall shows two cards per beat, so a longer list also needs another beat in `src/content/beats.ts` and `src/scenes/beats.ts`, and a camera stop in `src/scenes/wall.ts`.

A project with its own scene also needs a file in `src/scenes/`, an entry in `src/scenes/index.ts`, and its chapter, beats and notes in `src/content/`.

Only state facts you can back up; label anything illustrative **DEMO**.
