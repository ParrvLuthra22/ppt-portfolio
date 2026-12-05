# QA report: end-to-end and visual checks

Run: 2026-12-05, `CI=1 pnpm test:e2e` after a fresh `pnpm build`, on the local machine.
Chromium headless with `--use-angle=swiftshader` (software WebGL, as on a CI runner), one worker.
Playwright starts `next start` on :3123 and a static server for `legacy/` on :4310.

**Result: 41 passed, 0 failed, 0 skipped (6.8 min).** Every test also fails on any console error or
uncaught page error in any page it opens (an auto fixture in `e2e/fixtures.ts`); none occurred.

Screenshots, diffs and `results.json` go to `qa/shots/` (git-ignored; uploaded by CI as the `qa-shots` artifact).

## What runs

| spec | tests | covers |
|---|---|---|
| `e2e/film.spec.ts` | 1 | `/?debug=1&film=1`, every scene and beat through `__deck.go` / `__deck.step`, 32 screenshots to `qa/shots/film/` |
| `e2e/parity.spec.ts` | 1 | the same 32 points in `legacy/index.html` vs the new deck, pixelmatch, five worst reported |
| `e2e/scroll.spec.ts` | 4 | scroll mode end to end (whole film forwards and back, T monotonic, all 9 chapters, replay button, hash at end and start); arrow and number keys, Space to Play and the wheel back to Scroll; hash deep links (cold load and `hashchange`); the chapter bar |
| `e2e/explore.spec.ts` | 8 | Explore in each scene that has it (Drishti, Vantage, Vesper, Agents, upSosh, Wall, Contact): E enters, orbit and zoom leave the film still, Tab cycles hotspots (live region), Enter opens a card on screen, Esc returns. Also: no Explore on the Intro or Experience |
| `e2e/panel.spec.ts` | 4 | panel via O: URL `/work/vantage`, title, focus in and trapped, film held; Esc closes (URL, title, focus back on the pill); Next project; Back / Forward; backdrop click. Shared chapters: the pill names and opens Vesper ×4 then Friday, none then MMAS then Anvil. Direct visit to `/work/<slug>` is standalone |
| `e2e/demos.spec.ts` | 3 | Vesper (ask, Guardian, Approve), Vantage (scrub, inspect span, Replay with fix → RUN 0413), upSosh (guests, Pay, sheet with no card fields, Booked, Book again); DEMO labels asserted |
| `e2e/contact.spec.ts` | 2 | the three contact hrefs on the film's last scene and in the text version: `mailto:parrvcodes@gmail.com`, `https://www.linkedin.com/in/parrv-luthra-73372b322`, `https://github.com/ParrvLuthra22` |
| `e2e/nojs.spec.ts` | 18 | JavaScript disabled: `/?lite=1` (name, every project linked, contact list, no canvas) and all 17 `/work/<slug>` pages (h1, title, one-liner, canonical, no canvas) |

## Parity with legacy

1600×900. pixelmatch threshold 0.1 (its default: ignores the film grain, which is seeded by each page's
clock and moves every pixel a few levels), anti-aliased pixels excluded (`includeAA: false`), so font
edges don't count. A beat fails above 5 % differing pixels.

Five worst:

| beat | differing pixels | why |
|---|---|---|
| Vesper, beat 2 | 3.40 % | The new Vesper computes its amp / listen / warn state from time instead of integrating it per frame. After a cold `go()` it shows the settled state autoplay reaches (the orb orange while the Guardian holds); legacy shows whatever its smoother had accumulated (still white). Plus the Open Vesper pill. |
| Experience, beat 0 | 2.09 % | Streak travel is likewise computed from time, so after a cold `go()` the streaks sit at different offsets than legacy's integrated ones; one bright streak top-left in legacy accounts for the red blob in the diff. Text and the 80 % metric match. |
| Experience, beat 2 | 1.59 % | Same streak offsets. |
| Experience, beat 1 | 1.43 % | Same streak offsets. |
| Vantage, beat 3 | 0.67 % | New chrome: the trace demo's scrubber and buttons, the Open project pill. |

Every other beat is 0.09–0.6 %: the Scroll / Play switch and its hint (bottom), the Explore button
(top right) and the Open project pills, none of which exist in legacy. Full table: `qa/shots/parity/parity.md`;
legacy | new | diff images of the five worst: `qa/shots/parity/worst-*.png`.

## Departures from the brief, and why

- **`/?debug=1&film=1`, not `/?debug=1`.** Under SwiftShader the Intro runs below 20 fps, so the site
  correctly falls back to its text version (hardening spec, item 1). `film=1` is the site's existing
  override that keeps the film; without it there is no film to step through.
- **Screenshots wait 0.7 s after `go()`.** The first full run showed upSosh's Open project pill still
  fading out (a 0.5 s CSS transition) over Experience's 80 % metric, because `go()` jumps instantly.
  In manual mode the canvas only changes on `step()`, so the wait changes no frame; it lets DOM chrome
  finish its fade. Applied in `scripts/parity.ts` too.
- **Long timeouts on three tests** (film 15 min, parity 20 min, scroll end-to-end 15 min; default 4 min).
  A run while the machine was under heavy memory pressure (load average above 200) timed out
  in those three and in a fixed 2 s sampling of Play mode. No result was wrong, only slow. The Play
  check now polls up to 30 s for the film to advance more than 0.5 s; the assertion is the same.
  At normal load they take 1.2–1.4 min each.
- **Contact list in the text version is matched by `a[data-contact]`.** The first version counted every
  GitHub-profile link in `#read` and found two: the More work section also ends with a link to GitHub.
  The test now checks the contact list itself (exactly the three hrefs, in order). Nothing was loosened:
  it asserts more precisely than before.

## CI

First green run on GitHub (ubuntu-latest): [run 47507753967](https://github.com/ParrvLuthra22/ppt-portfolio/actions/runs/47507753967),
**41 passed in 16.4 min**, screenshots in the `qa-shots` artifact. The same five beats are worst there,
but higher than on macOS, since Linux rasterises text and lines differently:
Vesper b2 4.51 %, Experience b0 3.03 %, b2 2.69 %, b1 2.06 %, Vesper b4 1.61 %. The worst sits close to
the 5 % ceiling; it was left there on purpose rather than loosened.

The next run, [47509342288](https://github.com/ParrvLuthra22/ppt-portfolio/actions/runs/47509342288), on a
docs-only commit, failed parity: Drishti b0 13.1 %, upSosh b1 10.6 %, and every beat about 2 points higher.
Its own film screenshots were pixel-identical to the green run's, so the new deck had not changed. The legacy
camera had: both decks tilt toward the pointer, and headless Chromium sometimes sends a synthetic pointermove
from (0,0), which swung legacy's camera to the corner (reproduced locally: pointer at (0,0) shifts the Drishti
wall about 30 px, as in CI). The fix parks the pointer at the viewport centre before either deck runs
(`e2e/deck.ts`, `scripts/parity.ts`), so parallax is zero in both. This removes a source of nondeterminism;
the 5 % ceiling is unchanged. Locally the numbers are identical to before the fix.

(The run before the first green one failed at the typecheck: `PageProps` and `LayoutProps` are generated by Next into
`.next/types`, which a fresh checkout doesn't have. `pnpm typecheck` now runs `next typegen` first.)


The workflow, `.github/workflows/ci.yml`, runs on pushes to `main` and on pull requests: install (frozen lockfile), lint,
typecheck, build, Playwright (Chromium with system deps), then uploads `qa/shots/` as `qa-shots`
even when tests fail.
