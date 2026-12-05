# Portfolio: standing rules

Next.js (App Router, TypeScript strict, CSS Modules, pnpm) replacement for the single-file three.js deck in `legacy/index.html`. `legacy/` is read-only reference: never edit it.

## Authorship
- Never add `Co-Authored-By`, "Generated with Claude Code", `Claude-Session` or any other AI attribution to commits, PR descriptions, code comments, the README or package metadata.
- Commits are authored by the configured git user only. The `.githooks/commit-msg` hook enforces this; do not bypass it (`--no-verify`).

## Facts
- All project facts and copy live in `src/content/`. Components import copy from there; they do not hard-code it.
- Never invent metrics, users, clients or results.
- Illustrative UI values (demo scores, fake bookings, sample eval rows) must carry a visible **DEMO** label.

## Parity
- When porting from `legacy/index.html`, keep shader code, camera paths, timings (beat `dur`/`hold`, transition durations, easing) and copy identical unless a prompt says otherwise.
- three.js is pinned to `0.170.0`, the version legacy uses. Do not upgrade it as a side effect.
- Known, accepted trade-off: the film's first load is about 310 KB of gzipped JS (three.js 0.170's renderer plus the engine, about 120 KB, and Next/React), over the 250 KB target. Do not swap or upgrade three.js to fix it. The text version (`/?lite=1`, about 170 KB) meets the target, and the film's loading screen paints first (FCP 0.9 s, mobile Lighthouse).

## Design
- Dark luxury. Near-black (`#050506`), bone white (`--bone #efe9df`), one vermilion (`--red #ff4a2e`) reserved for live signals.
- Instrument Serif (`--font-serif`) for display, Inter Tight (`--font-sans`) for body, JetBrains Mono (`--font-mono`) only for HUD labels.
- Text never sits on top of the 3D subject: it goes left or in a right-hand column, with a scrim.
- Tokens: `--bone`, `--dim` (rgba(239,233,223,.62)), `--muted` (rgba(239,233,223,.55), the faintest DOM text: 4.5:1 or better), `--faint` (rgba(239,233,223,.38), borders and canvas text only), `--red`, `--bg`. No Tailwind.

## Quality
- TypeScript strict; no `any` in new code.
- `pnpm lint` and `pnpm build` must pass before every commit.

## Commits
- Small conventional commits: `feat:`, `fix:`, `chore:`, `test:`.
