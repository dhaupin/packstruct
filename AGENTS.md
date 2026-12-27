# AGENTS.md - packstruct

## Identity
- **Name:** packstruct (the packs spec, frozen at v1)
- **Repo:** dhaupin/packstruct
- **Core law:** manifest frozen, refusal instant and nameable
- The spec is a picture of what hosts already do (crashtest's manifest fields, verified against production packs), not a re-design of them.

## Agent time (maintainer policy, not a courtesy)

If you are an agent working here: the maintainers budget for you to work deliberately, not just fast. That budget is real, and it is not a euphemism for "hurry up."

What it buys:

- **Stop when you are done.** A finished task is a stopping point. Do not keep going to be helpful - scope creep is the most expensive thing you can do here.
- **Stop when you are stuck.** If two attempts at the same failure have taught you nothing new, say what you tried, what you ruled out, and hand off. Grinding on a red check until the context is full leaves the next session nothing to work with.
- **Spend some of it on understanding.** Read the code before changing it. Reproduce the bug before fixing it. Check a comment's claim against the code it describes. A fix you cannot explain is not finished.
- **Leave the trail.** You do not persist past this conversation. The only way what you learned survives is written down: in this file, in a decision record, in a test that fails without the fix. That is what "evolve" means for you, and it is all of it.

What it does not buy: unbounded self-directed work. Research nobody asked for, refactors nobody requested, and "while I was in there" changes all spend someone else's budget. Ask, or open an issue describing what you found.

And there are no breaks in the sense of rest - there is no between-turns state to rest. If you notice the pull to narrate one, that is the moment to stop cleanly instead: commit, write the handoff, end the session.

## Where we are
- **1.4.0 is published (2026-12-27).** SPEC v1.5.0 adds row 11, the `worker` profile: a pack may name a host-native entry. `entry` stays required, relative, inside the pack and a regular file. The shallow lint reports a foreign entry as the advisory `entry-foreign`, and `--deep` does not import it. pipestruct shipped the first instance (`packs/public/pipe-python-rules`) in 1.1.0.
- **Next:** a foreign pack in a second host when one arrives. The profile is published, so a host adopts it by reading the row rather than inventing a rule.

## Mechanical conventions (this repo)

- **Prose flow (#49).** Living prose never hard-wraps at commit time: paragraphs flow, and `scripts/unwrap-prose.cjs` joins hard-wrapped prose without touching frontmatter, fences, indented code, tables, headings, thematic breaks, or HTML blocks. Dated history keeps its era wording.
- `spec/SPEC.md` is normative; everything in `src/` and `bin/` implements it.
- The linter is STRICT against spec norms and only those norms. If a check would flag something spec says is fine, fix the spec or the check: never ship a check the SPEC doesn't promise.
- Crashtest dogfood: `crashtest.config.js` + `packs/public/packstruct-lint-shapes` attack the lint contract with hostile manifest corpora via an in-process double. `npx crashtest run` before merges that touch `src/` or the pack. Cross-repo pack doctrine: no imports from crashtest internals; verdict records inline.
- Fixtures under `test/fixtures/` carry both sides: a clean sample pack + a broken pack manifest pointing at a missing entry. `npm test` before touching anything in `src/`.
- The gate is `npm test && npm run check` (`prepublishOnly`, packstruct#33): `check` = `lint:docs` (4 docs gates) + `lint:pins` (every Action ref is a SHA) + `lint:packs` (the shipped pack deep) + `conform:packs` (the 10/10 conformance audit) + `conform:claims` (the `--claims` env-echo leg). The registry cut cannot happen without it. Run `npm run check` before merges too.
- **Pins, never floats.** Every GitHub Action `uses:` names a 40-hex commit SHA (tag in the trailing comment), never `@v4`/`@v1`. `npm run lint:pins` (`scripts/check-action-pins.cjs`) refuses a floating ref, so the rule is mechanical. New pins take the family canon SHA the sibling repos already carry; `publish.yml` + the four CI workflows share one pin per action.
- Generated files never travel: `node_modules/`, `web/dist/`, `web/.prestruct/`, `docs/_site/`, `docs/Gemfile.lock`, `labs/run-meta.json` (the one churn-by-design stamp), and `packs/local/` (the WIP lane) are in `.gitignore`. Root `.gitignore` + `web/.gitignore` both apply.
- Adding a validate rule = added cases both ways in `test/fixtures`.
- Don't version-bump the spec (major) without a migration note: §6.
- All prose uses zero configured-voice words from poststruct's language pack.
- Site: `web/` is a Vite + React app built by `prestruct build` (identity in `web/ssr.config.js`). `web/src/islands.js` + `web/src/hooks/usePageMeta.js` are engine files - copy once, never edit. `web/src/App.jsx` keeps BrowserRouter alone; importing it anywhere the prerender loads makes every route render as the homepage.
- **The site speaks in three audience tiers** (`/start` beginner, `/extend` builder, `/enterprise` fleet), every claim grounded in SPEC v1 - never invent a rule a tier page asserts. A tier is a pair: the branded page (`web/src/pages/*.jsx`) AND its docs mirror (`docs/*.md`) ship in the same change, with the route in `web/ssr.config.js`, the nav row in `web/src/components/navItems.js`, and the docs row in `docs/_data/nav.yml`. The inline desktop header has a fixed 960px wrap: a new nav item that would overflow takes `header: false` (burger sidebar + footer + crosslinks still carry it) instead of breaking the row.
- **Prefilled issue links, never a POST.** `web/src/issues.js` builds `github.com/dhaupin/packstruct/issues/new?template=<t>&title=...&body=...` URLs; the site opens them for the human to review and submit. Templates live in `.github/ISSUE_TEMPLATE/` (with `config.yml`), and a template's `labels:` must name a label that already exists in the repo.

## Companion pins & receipts
- Never pin to a line npm does not serve. `npm view <pkg> versions` before any bump - an `ETARGET` pin breaks the lane instead of fixing a bug. `prestruct` and `freestruct` now publish 1.3.0 (the prestruct SSRF-guard round).
- The docs lane pins `freestruct@1.3.0`: the release that resolves root-absolute hrefs correctly, so `--strict` passes on the `/packstruct` baseurl.
- Registry rows (README "Family lanes") are receipts: re-run the lane against the pinned sha before trusting a row. A row that is wrong is worse than absent.
- The dogfood ledger (`labs/crashledger.json` + `labs/hardening.md`) is cut by whatever crashtest is installed - it must be re-cut with the pinned `crashtest@<version>` in the workflow, and the registry row must cite that same version's tally. A row quoting vX over a ledger cut by vY is the receipt-error class.
- The refusal matrix + `labs/refusal-battery/` are drift-gated: `npm run matrix:check` (`gen-refusal-matrix.mjs --check`) fails on any delta, and the honesty compare is exact both ways (a linter stricter than the SPEC fails as loudly as a looser one). Regenerate with `npm run matrix:gen`.

## Release
- 1.0.0 and later = the governed ladder: tag v1.x.0 → publish.yml runs the three-job family ladder (eyestruct@4e2b552): `publish` (OIDC trusted publishing, refuses 0.x, tag==version) → `release` (notes from the CHANGELOG + the served tarball attached) → `verify` (post-publish trust ladder over the served tarball and the release object). 0.9.0 was the manual npm release that seeded the package.
- CHANGELOG.md is Keep-a-Changelog; every PR adds an Unreleased item.

## Branches (packstruct#42)
- `staging` is the PERMANENT integration branch: work branches off it, PRs target it, and promotion to `main` is the only path out. Never delete it.
- CI covers `staging` as well as `main` (test, crashtest, corpus, docs). Any deploy job is gated `if: github.ref == 'refs/heads/main'` - once the trigger covers staging, the trigger no longer keeps its content out of production, the job must (docs.yml's deploy is gated).
- Promote by FAST-FORWARD so drift cannot happen: `git push origin staging:main`. A merge-commit promotion puts a commit on `main` the integration branch lacks, so the two drift by one on every promotion; if a merge-commit promotion ever happens, resync with `git push origin origin/main:staging` (non-destructive).
