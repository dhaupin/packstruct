# Changelog

All notable changes to packstruct will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.4.0] - 2026-12-27

### Added: the `worker` profile, a host-native entry in another runtime

- **SPEC v1.5.0, row 11: the `worker` profile.** A worker pack keeps `entry` required, relative, contained and a regular file, but that file is the program or decision source the host runs rather than an ES module. The host declares the child beside the manifest; pipestruct's declaration is `worker.json`, and its command, label, wire, timeout and permissions stay host-owned.
- **`entry-foreign` is a warning.** `packstruct lint` reports a non-ES entry as advisory `entry-foreign` and never changes the exit code. `packstruct lint --deep` does not import a foreign entry and does not census ids from it, because Node cannot read the program and a probe that ran it in Node would test the linter rather than the pack.
- **The entry stays required.** A pack with no entry is a pack with no declared decision source, and the crashtest#16 class is exactly what the manifest gate exists to refuse. The worker profile changes where the decision is made, not whether the pack declares one.
- **Engine receipt:** pipestruct's `src/worker.mjs` (`runForeignWorker`, `readWorkerSpec`), the `worker: 1` wire in `spec/worker.md`, and the shipped `packs/public/pipe-python-rules` pack. `test/run.mjs` carries a foreign fixture both ways: a non-ES entry is one warning and no violations, while a missing entry still refuses.
- **New page** `profiles/worker.md`, linked from SPEC section 3, `docs/profiles.md`, and the README profile list.

## [1.3.0] - 2026-12-27

### Added: the `pipe` profile row, and a fifth family profile

- **SPEC v1.4.0, row 10: the `pipe` profile.** A pipe pack is one gateway decision over one event: `{ id, title, properties, appliesTo(event), decide({ event }) }`. `decide` returns a decision carrying a verdict and an action from the HOST's two vocabularies, or refuses with a named code. It never returns nothing and never performs the I/O it decides about, because the host owns pace, budget, rendering and receipts. Two load-time rules travel with the shape: the entry's `id` MUST equal the manifest `name`, and a hook declared in `manifest.hooks` MUST be exported under that name.
- **No manifest change and no `schemaVersion` move.** The row is the additive-first kind section 6 promises, and a host that loads no pipe packs sees no difference.
- **Engine receipt, not a proposal:** pipestruct's loader already holds this behaviour - `src/packs.mjs:18` (the default export must carry `decide`), `:25` (the id must equal the manifest name), `:32-38` (hooks bind from the manifest, and a declared hook the module does not export refuses as `hook_capability`), with the decision contract at `src/contract.mjs:45`. Its six shipped packs pass `packstruct lint` unchanged, which is the evidence that the profile adds no manifest field.
- **New page** `profiles/pipe.md`, linked from section 3 and from `docs/profiles.md` under the one-address rule.
- Receipts: `npm run check` green (28 docs pages, pins, legal, refusal matrix 23 rows, `lint --deep`, conformance 10/10 both modes), `npm test` 76 + 11 pass, and `packstruct lint` over pipestruct's six shipped packs reports 6 checked with zero violations.

## [1.2.0] - 2026-12-21

### Added: `lint` takes every packs root a monorepo has (packstruct#153)

- `packstruct lint <packs-dir> [<packs-dir> ...]` lints every root it is given and reports one summary line per root plus a total. Before this, the parser kept `dirArgs[0]` and dropped the rest, so `packstruct lint packs lib/*/packs` printed a clean pass over roots it never read - and a root that did not exist was dropped just as quietly.
- `--workspaces` expands `package.json` `workspaces` (exact dirs and one-level `*`) into the tree's own `packs/` plus each workspace's, which is the set a monorepo lints. It refuses a tree with no packs root at all, and refuses to be combined with a named root rather than guessing which one the caller meant.
- `--json` gains `roots: [{ dir, packsChecked, localChecked, modulesProbed, idsCensused, libraryIds, violations, warnings }]`. The aggregate fields keep their 1.1 meaning (the sum), so a single-root caller reads exactly the old shape and `schema` stays 1.
- Tests: `test/monorepo.test.mjs` builds real temp trees and lints them through the real CLI - two roots, a missing root, `--workspaces`, the two refusals, the JSON roots array, and the unchanged single-root output.

### Changed: the shell is coreforge 1.7.0, and its CLI reference moved to `shell-cli/`

- `coreforge update` took 1.6.0 -> 1.7.0. The shell's CLI reference no longer claims `cli/` - that path is this tree's own page - so it ships at `docs/shell-cli.md` (`shell-cli/`), and `docs/cli.md` links to it.
- `docs/shell-cli.md` carries `version: 1.1.5` because this tree's frontmatter gate requires it on every docs page; the shell's template does not ship that field yet (coreforge 1.7.1 item).
- `docs/theme.md` took the shell's new wording; the site-side difference was a stale `version:` line.
- Receipts: `npm run check` green - battery, docs frontmatter/links/style, packs conformance (10/10), `sync:check`.

### Changed: the shell is coreforge 1.5.1

- `coreforge update` took 1.1.6 -> 1.5.1 in one pass: the current docs shell, the resolved theme pack, `docs/assets/site.css` as the site's own seam, `docs/theme.md`, and the shell's CLI reference (the site's own `docs/cli.md` keeps the `cli/` permalink).
- The 1.5 entry points import site-owned page registries that `update` cannot seed, so `web/src/pages/routes.jsx` (this site's fourteen routes), `pages/layout.jsx`, `pages/shell.jsx`, `pages/nav.js`, `pages/seo.js` and `web/src/pages.css` are authored here.
- `site.config.js` gains the keys 1.5 expects at their documented defaults.
- **The sitemap now declares every page.** `site.config.routes` listed four paths for a fourteen-page site, so eleven real pages were absent from the sitemap and `/kit` was declared with no page behind it. The shell's new route-table gate compares the two registries; all fourteen pages are declared with the title and description each page already sets, and `/kit` is gone.
- **Two controls in the lint demo opted into the shell styling** (`islands/LintDemo.jsx`): a bare `<input>` and a `<textarea>` whose class nothing declared.
- Receipts: census `forked` -> `template`, `doctor` 23 gates 0 fails, build PASS, battery all pass.

## [1.1.5] - 2026-12-04

### Changed

- **Adopted the coreforge 1.1.4 shell.** `site.config.js` is the one identity source; `coreforge sync` derives the engine configs, the webmanifest, and the Jekyll config. The SSR config is the import adapter; the landing shell, nav/footer, paint-scheme presets, and docs layout are the shell's. Docs permalinks are baseurl-relative, matching the shell's docs lane.

## [1.1.4] - 2026-12-02

### Changed

- **Agent time is a house rule.** `AGENTS.md` carries the maintainer policy near the top: stop when done, stop when stuck, spend budget on understanding, leave the trail. It is prose policy, not a battery check (railyard#125).

### Fixed: `lint --deep` cannot be lied to by the pack it censuses (#125, #126)

Both found by probing a real pack, not by reading the source. Both are the same
shape: a check that computes a refusal and then does the refused thing anyway.

**An escaping entry was imported anyway (#125).** The deep pass skips the probe
when shallow already refused the entry:

```js
if (flagged === 'entry') continue
```

`flagged` came from a Map keyed by pack that stored **one** norm per pack - the
last one pushed. `manifestViolations` pushes `entry` early, so any later
violation (`requires`, `armedByKey`, `armedCoverage`) overwrote it and the entry
was probed regardless. A pack with `entry: "../../../../outside.mjs"` and a bad
`requires` printed the escape refusal **and then imported the outside file**:
`modulesProbed: 1`, ids censused from outside the pack. With the `requires` line
removed it correctly reported `modulesProbed: 0` - the guard only worked when
`entry` happened to be the last violation. The map now holds the **set** of
norms per pack, and the skip tests membership. Skipping is per-entry, not
per-pack: a pack with an unrelated violation is still probed.

**A pack could forge its own census report (#126).** The probe reported on
stdout behind a public `PROBE::` marker, read back with `lastIndexOf`. The pack
runs top-level code in that same process, so a `process.on('exit')` handler
writing a fake report won: a duplicate id vanished, `idsCensused: 0`,
`violations: []`, exit 0. The marker is public and `lastIndexOf` takes the last
hit, so the subject could always outvote the probe.

The report now rides **fd 3**, a pipe only the parent holds
(`runCapped({ reportFd: true })`). Pack output on stdout/stderr cannot reach it
at all - the separation is structural, not an unguessable string. A pack that
writes to fd 3 corrupts the report into unparseable JSON and is refused by name;
it cannot buy a clean pass, only a loud refusal. An empty report channel is
still distinguished from a flood and a timeout, so "the probe never ran" is
never a pass.

New battery leg `test/probe-integrity.test.mjs` (8 legs), mutation-proven three
ways: reverting the norm set, reverting the marker, and widening the skip to any
violation each turn it red.

## [1.1.3] - 2026-11-29

### Fixed: `lint --deep` probes in the host tree, not the caller's cwd (#120)

The deep probe imports each pack entry in a child process, and that child
inherited the linter's cwd. A pack entry is host code and resolves host paths
relative to its own repo, so six vant packs that call `resolve('lib/...')` at
module scope false-failed with `entry-import` when the tree was linted from
anywhere but its own root - and passed from inside it. Same tree, opposite
verdict, which made a cross-repo census lie.

The probe now runs in the host root: the parent of the linted `packs/`, the
same root `resolvePacksRoot` discovers. `test/deep-probe-cwd.test.mjs` holds it
in both directions, and a third case proves a genuinely broken entry still
refuses - so the fix cannot be "stop probing".

### Fixed: the npm parity gate had no teeth (it passed with the link deleted)

The gate claimed to prove every surface advertises the package on npm, but it
asked only whether *any* of several surfaces carried a link
(`hits.length > 0`). A footer rewrite or a rebrand sweep that drops the link
from the docs layout left the test green, because a nav file still had one.
Measured, not assumed: deleting the npm link from `docs/_layouts/default.html`
and rerunning the old gate gave 3 pass, 0 fail.

The gate is now one predicate over an explicit `REQUIRED` list, so each named
surface is checked on its own, and it resolves all three lawful link shapes to
their real source of truth: the literal URL, `{ site.npm_url }` against
`docs/_config.yml`, and `{ site.title }` against the docs title. A templated
link is only accepted while the value it interpolates names the package.
Two mutation tests prove it bites: a stripped surface is refused, and a link
naming another package is refused.

Measured after the change: clean tree 6 pass / 0 fail, and the same deleted-link
fixture now gives 2 fail. packstruct keeps its node:test files under tests/, so the gate lives there.

### 2026-11-14 - the npm package link joins every surface (parity pass)

packstruct already linked npm on the docs footer, docs nav, and landing nav. This adds `tests/npm-parity.test.cjs` to hold that state: it proves every surface links the published `package.json` name, so a rename or a dropped surface reds instead of shipping a package nobody can find. No version bump.

### 2026-11-13 - the release posts were invisible to the SEO pipeline (permalink shape)

Every `docs/discussions/announcing-vX.Y.Z.md` carried a dotted, slashless permalink (`permalink: /discussions/announcing-v1.0.0`). Jekyll reads the `.0` as a file extension, so it emitted the page EXTENSIONLESS on disk; freestruct's page scanner matches only `.html`/`.htm`, so the post was invisible to the entire post-build layer - no sitemap `<loc>`, no og/canonical/JSON-LD - even though it served 200. None of the five posts was in the live sitemap. The trailing-slash form (`permalink: /discussions/announcing-v1.0.0/`) emits `<slug>/index.html` and is seen. All five posts now carry the slash, and the index's stale "staged for the tag" markers on 1.1.0/1.1.1/1.1.2 (all on npm) are corrected to their publish dates. Two biting tests in `tests/post-permalinks.test.cjs` (wired into `npm test`). Ported from eyestruct (the same bug, fixed there first).

## [1.1.2] - 2026-11-13

### 2026-11-13 - the /web family matrix (React 19 + Vite 8, prestruct ^1.5.0)

The landing site moves onto the matrix prestruct 1.5.0 published: `react`/`react-dom` `^18.3.1 -> ^19.3.1`, `vite` `^5.4.0 -> ^8.3.7`, `@vitejs/plugin-react` `^4.3.1 -> ^6.3.0`, `prestruct` `^1.3.0 -> ^1.5.0`. The site bakes 14/14 pages with a clean audit on the new matrix.

- **vite 8 is rolldown-based.** `web/vite.config.js` carries `manualChunks` as a FUNCTION (the object form vite <=7 accepted is rejected) and drops `minify: 'esbuild'` (esbuild is unbundled; oxc is the default).
- **The web lane declares a Node floor** (`web/package.json` `engines.node >=20.19`, vite 8's floor). The repo's own battery still runs on Node 18/20; only the site build needs the newer floor.

No version bump; the repo's own landing site, not the shipped surface.

### Fixed (2026-11-13)

- **The packs now ride the published tarball (poststruct#79).** `package.json` `files` listed `bin/`, `src/`, `spec/`, `profiles/`, `conformance/`, `LICENSE` but not `packs/`, so `npm pack` shipped zero pack bytes and `npm i packstruct` (and a `github:` dependency, which honours `files` too) installed a tree with no `node_modules/packstruct/packs/`. The family arms every verdict by an EXACT npm pin, so the `packstruct-lint-shapes` pack (hostile-manifest wire truths: a malformed `pack.json` never crashes the CLI, entry path traversal is contained) was committed and green yet undeliverable.
  - `packs/` joins the whitelist, so a consumer arms `node_modules/packstruct/packs/public/packstruct-lint-shapes` from the pin. `tests/distribution.test.cjs` pins the contract: `files` carries `packs/` and every committed pack dir is delivered.
  - The publish lane's verify job passes `--allowed "packs/"` (the family default forbids `packs/` in the served-tarball scan, so without the flag the ladder would refuse the new bytes by prefix); `tests/release-verify.test.cjs` invokes the same ladder with `--allow packs/`, the flag the publish lane passes.

## [1.1.1] - 2026-11-12

### 2026-11-12 - the Dependabot flow lands (railyard#31)

`.github/dependabot.yml` now carries the family flow: a weekly (Monday) pass, grouped minor/patch updates in one pull request, majors alone, and the `github-actions` ecosystem so the SHA-pinned refs move without a hand-edit. npm directories `/web`. The config header names the family caveat - a tool whose output is committed as canon can have a "minor" release that changes the canon (the eyestruct 1.1.0 overlay case), so a bump arrives as a pull request that runs CI. The shape is proved and guarded on the parent (`dhaupin/creadev` PR #38; `dhaupin/railyard#31`). No version bump.

### 2026-11-12 - the island sees the whole family (interop)

The `/status` family island hand-types its sibling set (`web/src/components/FamilyStatusIsland.jsx`), and the set had drifted: this site listed six members, missing `gamestruct` and `memstruct` - both of which already serve `/status.json` on the family-status@1 dialect. So this page could not render them at all. The island now lists every other family member, and `web/public/_headers` `connect-src` gains the two origins (the reader half: CSP governs `fetch()` before CORS, so an origin the island fetches but the CSP omits is a dark row). The reader-clause guard stays green - it pins the island's `origin:` rows to the served CSP so the two cannot drift silently again.

Found in the family release-readiness pass; the full session (the CSP sweep, the vuln/pack pass, and the railyard ledger drifts) is receipted in the parent (`dhaupin/railyard`, `CHANGELOG.md` + `labs/TASKS.md`). No version bump.


### 2026-11-11 - the mobile nav fits the viewport

Owner report (mobile-first): the header overflowed the phone screen and the burger - the only menu control below 640px - sat off-screen. Measured at 390px (headless probe): `document.scrollWidth` 431 vs `clientWidth` 375, the burger at x=397..431. The right cluster (GitHub icon + paint-scheme select + theme switch + burger) needs ~200px against ~144px free after the wordmark, so the row could not shrink.

- `web/src/styles.css` (the 640px block) - the badge (decorative) hides first, the gaps tighten (`.nav-inner` 22->8px, `.nav-right` 8->4px), and the wordmark may shrink (`.brand { min-width: 0; overflow: hidden; white-space: nowrap }`) so the row always fits; the burger can never land off-screen. Every control is kept.
- Receipts: rebuilt web dist probed at 320/360/375/390/414px - no horizontal overflow at any width, burger on-screen, all controls present; `npm run check` green.
### 2026-11-10 - light mode by default (web + docs)

Owner directive: the family defaults to light. The product sites and docs sites shipped dark-first (a persisted `light` was the opt-in); now light is the first paint and a persisted `dark` theme is the opt-in. Shape: `<html>` pins `data-theme="light"`, the pre-paint bootstrap applies only a persisted `dark`, and the `theme-color` meta flips to the light paper. The CSS token blocks are untouched (the light block is already the second half of one set), so no palette, toggle handler, or gate changed.

- `web/index.html` - `<html data-theme="light">`; bootstrap applies a persisted `dark`; `theme-color` light (`#f0f6f3`).
- `docs/_layouts/default.html` - `<html data-theme="light">`; bootstrap inverted; `color-scheme` `light dark`.
- `web/public/site.webmanifest` - PWA `theme_color`/`background_color` -> light (`#f0f6f3`).
- Receipts: `npm test` 11/11; `npm run check` green; docs-lint clean.


### 2026-11-03 - breadcrumbs on (engine + this site)

Google Search Console showed the family's properties under a breadcrumbs enhancement with 0 results. Recon split the fleet: the docs sites run freestruct (auto BreadcrumbList since 1.1.0); the product sites run prestruct, whose `buildJsonLd()` is site-wide by contract and could never emit a per-route trail. prestruct gained engine-level `breadcrumb: true` (injectMeta owns the route path), and this repo turned the discovery surface on in its configs.

- `docs/freestruct.config.yml` - `breadcrumb: true` (freestruct has carried auto BreadcrumbList since 1.1.0; every pinned version here has it).
- `web/ssr.config.js` - `breadcrumb: true` (the trail lands when the prestruct engine feature ships in the next cut; inert-but-safe on the current pin).
- Receipts: docs config validates against the pinned engine; docs sync:check PASS where generated.
- No version bump; a discovery-surface opt-in.


### Added

- **The `requires` relevance key and the skip-before-import lifecycle norm (SPEC v1.3.0).** One additive row: the host-owned manifest key `requires` (an array of kebab-case capability tokens a pack needs from its run root, e.g. `"requires": ["wordpress"]`) plus the lifecycle norm that gives it meaning. A conforming loader whose run root declares a non-empty `provides` MUST skip, before import, any pack whose `requires` is not a subset of `provides` (and any pack named in an explicit `ignore` deny-list, which wins); the skip is reportable, and a run root declaring neither is byte-identical to before. The mechanism is deliberately the honest inverse of a `.packignore` deny-list: it fails CLOSED (a newly shipped pack naming an unmet capability skips itself, with no per-run-root upkeep) and travels WITH the pack (a manifest field, so lint sees it). The vocabulary is host-owned and free-form - the spec never forks a shared capability list; `packstruct lint` shape-checks the tokens (kebab-case, non-empty, unique) and assigns them no meaning. `spec/SPEC.md` sections 2 (table + acknowledged keys), 4 (the norm), 8 (row 9), and 10 carry the row; a new `requires-claims` conformance case proves a conforming loader does not REFUSE a pack that declares the key (the `audit-conformance` bundle is now 10 cases, 3 accept); five new refusal-matrix rows pin the shape rules both ways (packstruct + crashtest agree on all five). Engine receipt: crashtest's loader `src/packs/relevance.js` (dhaupin/crashtest#104). No `schemaVersion` move; no change to a host that declares nothing.

- **Three audience tiers, and a plain-language front door.** The site now speaks to who is reading it, at three depths, all grounded in SPEC v1:
  - `/start` - the absolute-beginner on-ramp. What a pack is in plain words (a folder with a label file), a copy-paste first pack, the one command that checks it, and a table of the mistakes the linter catches by name. No prior knowledge assumed.
  - `/extend` - the hobbyist/builders path. Pick a profile (scenario / check), check it deeper with `--deep` (entry import + id census), prove a loader with `audit-conformance`, add a new host (the "traveler" on-ramp, SPEC section 10), and the four house rules.
  - `/enterprise` - the fleet path. What enterprise needs (frozen and versioned, provable conformance, exact-pin receipts, governance as packs), a four-step adoption path, the MIT/OSS posture, and prefilled issue forms.
- **Prefilled GitHub issue links, built in the browser.** A tiny pure module (`web/src/issues.js`) builds `github.com/dhaupin/packstruct/issues/new` URLs with the right template, title, and a short body - opened in a new tab for the human to review and submit. Nothing is POSTed from the site; the visitor is the only one who can create the issue. The same pattern vant's contact composer uses.
- **GitHub issue templates and a template chooser.** `bug_report.md`, `feature_request.md`, `adoption.md`, and `new_host.md`, plus `.github/ISSUE_TEMPLATE/config.yml` (blank issues off; contact links to Discussions, SPEC v1, and the fleet page). Two new labels, `adoption` and `host`, carry the new forms. The web forms deep-link these templates by name.
- **A CONTRIBUTING.md front door.** The short path in (the five forms, the branch flow), the gate to run (`npm test && npm run check`), the two rules that surprise first-timers (a new check ships with a fixture that breaks it; pins, never floats), and pointers to AGENTS.md as the canonical source.
- **Two memstruct-bound entry profiles: `memory` and `sync` (SPEC v1.2.0).** packstruct now declares four profiles, not two. `memory` (default export `{ records: [Record] }`) is vant's markdown store; `sync` (default export `{ merge(local, remote) }`) is gistory's pure merge. Both bind the host-owned [memstruct](https://github.com/dhaupin/memstruct) standard - the record grammar and the four-property merge contract - by LINKING to it, the same one-address rule the `scenario` profile applies to crashtest's contract. Separation of concerns: packstruct owns the pack (manifest + entry + lifecycle), memstruct owns the record grammar and the merge contract, and the two profiles are where they meet. Canonical pages: `profiles/memory.md` and `profiles/sync.md`; the SPEC §3 rows and §8 v1.2.0 rows carry the receipts (vant's store, gistory's merge). A sync pack is graded by `memstruct audit-merge`, not by any packstruct lane. No `schemaVersion` move, no manifest field added.
- **The `staging-ff-sync` workflow (the family staging flow).** packstruct promotes by merge commit, which by design leaves a commit on `main` that `staging` lacks - so the two drift on every promote even when the flow is followed exactly. The required sync step is a fast-forward of `staging` back to `main`, and every repo that promotes by merge commit carries `.github/workflows/staging-ff-sync.yml` (monoforge, gistory, coreforge, memstruct, gamestruct) except this one. Vendored verbatim from the canon (no `uses:` steps, so no Action pins). Non-destructive by construction: a fast-forward-only refspec, so a real divergence fails the job loudly instead of rewriting history. Receipt: the 3-commit drift left by PR #88's promotion (`e502808` + `c215820`) was fast-forwarded by hand (`staging` -> `c215820`, `force:false`), then this workflow kept `main == staging` on the next promote (`b1e22f6`).

### Changed

- **The site's SEO surface is now warning-clean.** The three new pages ship `og:image` width/height/alt via prestruct's structured `ogImage` object form, every route description sits inside the 70-165 character band, and `/spec`, `/lint`, and `/status` gained a page-level `<h1>` (they had a bare `<h2>` and tripped the "no non-empty h1" audit). The prestruct audit went from 22 warnings to **0**, and prerender now covers **14/14** routes.
- **The header nav stays inside its 960px wrap.** `Extend`, `Enterprise`, and `About` move out of the inline desktop header (a `header: false` flag on `navItems.js`) and into the burger sidebar at every viewport - so nothing is unreachable and the header no longer overflows.
- **The showcase page, and a reworked pack catalog.** The site now explains packstruct in one breath (a spec, a linter, a harness) and then shows the proof: a new `/showcase` page (and a matching docs page) lists every host that ships a `packs/` directory - crashtest, vant, gistory, prestruct on the scenario profile; poststruct, govstruct, eyestruct, monoforge on the check profile; plus packstruct's own dogfood pack - with crosslinks to each repo and site. Every count is a receipt: the numbers came from running `packstruct lint <repo>/packs --deep` over each host's live tree, and every pin was read from that repo's `package.json`. The hosts now live in one pure-data registry (`web/src/hosts.js`), so the Home, Packs, and Showcase pages render from a single source and cannot drift. The old `/packs` page listed five hosts and called monoforge "queued"; it now lists all nine with their real pack counts (69 packs total).
- **The reciprocal corpus lane and the dogfood re-cut at crashtest v1.3.0.** `.github/workflows/corpus.yml` re-pins its audited clone to `ref: v1.3.0` (`8738287`) and `.github/workflows/crashtest.yml` installs `crashtest@1.3.0`. Re-running the lanes against the new tree: the corpus moved from 8 to 9 packs and 44 to 47 pack ids, and the built-in library from 63 to 66 ids - zero collisions, exit 0 at every depth; the dogfood tally moved from 53/53 to 56/56 REFUSED, 0 EXPLOITED, 0 BOUNDED. The README registry rows and `labs/corpus-receipt.md` carry the new numbers (bump pin + receipt together).
- **The docs-lane caller SHA moves to freestruct v1.3.0 (`7dfb172`)** with `freestruct-version` `1.2.0 -> 1.3.0`.
- **The family prestruct floor moves to `^1.3.0`.** `scripts/check-prestruct-pins.cjs` refuses any declaration below 1.3.0 (the SSRF-guard security round), and the guard's own battery gains the inverse case - the old `^1.2.0` floor now fails.

### Fixed
- **The `.gitignore` docs block carries the in-tree Jekyll + pagefind products (2026-11-10 sweep, coreforge#48).** Propagated from the coreforge adopter sweep (dhaupin/coreforge#52): a local `bundle exec jekyll build` + pagefind run drops its products beside the source, and the belt-and-suspenders block named only some of them. It now carries `docs/.jekyll-cache/`, `docs/.jekyll-metadata`, `docs/pagefind/`, and `docs/pagefind*`, so a local build leaves no untracked noise. No version bump.

- **`--deep` now censuses a memory-profile pack's record ids.** The id census walked `attacks[]`, `checks[]`, and `scenarios[]` but never `records[]`, so a `memory`-profile pack's record ids were invisible: a duplicate record id within a pack and a cross-pack record collision both passed `--deep` as a vacuous green, even though SPEC section 7 promises the census covers "the declared ids" and `profiles/memory.md` declares `records[]` as exactly that. Both enumeration sites (the in-process `probeIds` walk and the child probe script) now read one shared `ID_BEARING_KEYS` list, so a future profile's key is added once and the two can never drift again. `test/fixtures/deep/bad/packs/public/memstruct-dup` (a within-pack duplicate plus a cross-pack collision) and `memstruct-collide` pin it: the census reports `id-duplicate` at `records[]` and an `id-collision` on `shared-record.md` - and reverting the key list fails `test/run.mjs` by name. The good-side census is unchanged (scenario/check fixtures still clean).
- **The release ladder's `verify` job no longer races `release`.** `verify` now declares `needs: [publish, release]`, so it waits for the GH release object and its attached tarball before judging them. A bare `needs: publish` ran `verify` CONCURRENTLY with `release`: on a fresh cut the registry read replicas had not settled and the asset was not yet attached, so a publish that in fact succeeded failed red and needed a manual re-run (the packstruct 1.1.0 first cut). `verify` still stands alone in verify-only mode (`publish` and `release` both skipped). The propagation poll budgets also widened: the release-attach poll 120s -> 300s, and the registry poll in `scripts/verify-release.cjs` 120s -> 360s. `tests/release-verify.test.cjs` pins the dependency so a regression fails by name.

## [1.1.0] - 2026-10-29

### The docs-lane consolidation (2026-11-04)

The family built docs from four topologies; the two reusable lanes had drifted (ruby 3.2 vs 3.4, pagefind `latest` scrape vs npm pin). The docs lane is now ONE canonical reusable workflow in `dhaupin/freestruct`, and this repo is a thin caller of it.

- `.github/workflows/docs.yml` calls `dhaupin/freestruct/.github/workflows/docs-lane.yml@22bb7e9b2634d6cdd966963d9e25c7f892577276`, keeping only the trigger, permissions, concurrency, and this repo pins.
- No `package-lock.json` here (a library), so the lane installs with `npm install` and skips the npm cache; no `crashtest.config.js`, so the dogfood leg is off.
- No version bump; a workflow consolidation, not a released surface.

### Security

- **Every GitHub Action ref is now SHA-pinned ("pins, never floats").** `publish.yml` already pinned; `docs.yml`, `corpus.yml`, `crashtest.yml`, and `test.yml` floated 13 refs (`actions/checkout@v4`, `actions/setup-node@v4`, `ruby/setup-ruby@v1`, `actions/configure-pages@v4`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v4`). All 13 now name the family canon commit SHA (tag kept in the trailing comment). A new guard, `scripts/check-action-pins.cjs`, refuses any non-SHA `uses:` ref and runs as `npm run lint:pins` inside `npm run check`, so a future float fails in CI instead of drifting in silently.

### Fixed

- **`runCapped` now honors `maxBuffer` on stderr, and truncates any chunk that straddles the cap.** The stderr data handler lacked the `capped` guard the stdout handler carried, and neither stream truncated an oversized chunk - so a loader flooding stderr returned output PAST `maxBuffer` (a single 1 MiB chunk against a 4 KiB cap returned ~146 KiB), the exact unaccounted bytes the honesty cap exists to refuse. Both streams now share one `absorb` that truncates to the remaining budget and kills the child; `test/run-capped.test.mjs` pins the cap on both streams and the combined budget.

- **The release ladder no longer parses `npm pack --dry-run --json`.** The phone's npm answers that probe with empty stdout (a config warning, no JSON) even under `--loglevel=error`, so the ladder's `JSON.parse` failed and read as a capability failure - exit 2 - on a clean tree. The ladder now derives the expected set from a REAL `npm pack` of the checkout, listed by the same `tarList` the served tarball already goes through.

- **The staged publish `.npmrc` no longer writes the deprecated `always-auth` line.** npm >=9 warns `Unknown project config "always-auth"` on it, and that warning reaches the child processes the `prepublishOnly` gate spawns. The staged file is now exactly one line (the `${NPM_TOKEN}` expansion).

### Changed

- **Changelog + release-notes standardized to the family shape.** `CHANGELOG.md` is now Keep-a-Changelog end to end (a `## [Unreleased]` block over `## [version] - date` sections) and `scripts/release-notes.cjs` is the family's single superset extractor: it reads the KAC heading, still reads the older bare (`## 1.2.0`) and v-prefixed (`## v1.2.0`) forms, closes the version token so `## [1.2.0]` never matches a `## [1.2.0-rc.1]`, and refuses a version with no section by name. One extractor across the family means one release-body shape everywhere.

### Fixed

- **The release ladder no longer races registry propagation, nor false-flags a branch-name `target_commitish`** - both surfaced by the crashtest 1.2.0 live cut. `scripts/verify-release.cjs` polls `dist-tags.latest` **and** the version entry through npm's post-publish propagation window instead of reading once (the first read saw the old `latest`), and the `release` job retries `npm pack <pkg>@<ver>` the same way (it read `ETARGET: no matching version` seconds after publish). The release check now accepts GitHub's `target_commitish` default-branch name and treats only a 40-hex SHA as a commit claim (a branch name is not drift; the tag is the identity). Two pins in the release-verify leg hold both fixes.

### Added
- **The publish lane adopts the family release ladder (eyestruct@4e2b552).** The old `publish` + `github-release` pair becomes three jobs: `publish` (0.x refused, tag==version gate, `npm publish --provenance` over OIDC) → `release` (the GH release body extracted from the changelog via `scripts/release-notes.cjs`, refused if empty, plus the served tarball attached as the release asset) → `verify` (`scripts/verify-release.cjs` re-asserts the served tarball's sha512 against the registry integrity, provenance presence, the full pack ladder, the release object's target commit, and the asset's sha512). The release asset is now the EXACT tarball the registry serves (`npm pack packstruct@<version>`), not the old re-pack the retired `github-release` job admitted was not byte-identical. The bin answers `--version` (reads `package.json`), so the ladder's installed-bin probe passes. The pack ladder also runs offline every push (`tests/release-verify.test.cjs`).
- the Terms + Privacy pages carry a footer crosslink naming the sibling sites that ship the same plain-language legal form (crashtest, eyestruct, monoforge, poststruct), so the family parity is visible to a reader who arrives from any member (crashtest#45, the family tracking issue).

- **The contract-root rule is canon in the spec.** SPEC section 1 now states the lint/audit contract root explicitly: it is the packs ROOT (`<dir>/` with its `public/` and `local/` children), never `packs/public/` itself. Hosts that mirror the rule in their own CLI references (crashtest's `lint-packs` page is the first) cite this section instead of restating it, so the two surfaces cannot drift (packstruct#28). The `docs/spec` and `docs/linter` mirrors carry the same pointer.
- **The why / what / about pages, both surfaces.** The landing gains three routes (`/why`, `/what`, `/about`) in the nav vocabulary and `web/ssr.config.js`, each a real page in the family voice: the pack-shape- per-host problem and the "frozen manifest, nameable refusal" thesis; the v1 manifest, the scenario/check profiles, and the lint CLI + conformance harness; who builds it and the family it anchors. The docs tree grows the matching `docs/why.md`, `docs/what.md`, `docs/about.md`, reachable from the docs nav. This closes the family-wide gap where no member carried a supporting trio.
- **The `/packs` surface.** The landing gains a `/packs` route (nav + `web/ssr.config.js` route + sitemap) that reads the live catalog the way eyestruct's does: a hero, the four `packstruct-lint-shapes` attacks, the family hosts that load the spec (crashtest scenario; poststruct, eyestruct, govstruct check; monoforge queued), and the run-a-packdir block. The docs tree gains the matching `docs/packs.md`, reachable from the docs nav.

### Changed
- **The family status table now reads the full family.** The `/status` island (`family-status@1`) gained the `govstruct` and `monoforge` rows (both now serve the dialect), and the `crashtest` row's page pointer moves `/dashboard` -> `/status` (the family status left crashtest's dashboard for its own route). The served CSP `connect-src` allows both new origins, so their fetches pass.

### Fixed
- **The `entry` check was a substring proxy, not a containment test (packstruct#2).** `entry.includes('..')` both over- and under-refused: (a) it PASSED an absolute path like `entry: "/index.js"` - node's `join` re-roots it inside the pack, so the shallow pass said clean while the deep probe's `resolve` treated it as `/index.js` and refused: the same manifest drew two verdicts, and SPEC §2 says entry MUST be a relative path inside the pack dir; (b) it FALSE-REFUSED a legitimate in-pack filename like `a..b.js`. Both checks now share one real containment test (`entryEscape`): reject non-strings, NUL, and absolute paths (POSIX or Windows-drive), then resolve against the pack dir and require the result to stay under it. `armedCoverage` uses the same test (it carried the same substring bug). The dogfood's `entry-path-containment` case grew two shapes (`entry-absolute-inpack`, `entry-dot`) - the old absolute shape (`/etc/passwd`) also failed file existence, which masked the bug.
- **A symlink entry escaping the pack passed both passes clean.** The containment test above is lexical, so `entry: "index.js"` where `index.js` is a symlink to a valid module OUTSIDE the pack was accepted silently on the shallow pass AND imported on the deep pass - no refusal, code loaded from outside the pack. "Inside the pack dir" is now PHYSICAL: the entry is realpath'd and must resolve under the realpath'd pack dir (both sides realpath'd, so a symlinked ancestor of `packDir` itself does not false-refuse). An in-pack symlink stays clean. `armedCoverage` gets the same physical check. SPEC §2 now says containment is physical, not merely lexical. New unit cases (escape refuses both passes; in-pack link stays clean) + dogfood shape `entry-symlink-escape` (7 → 8 entry-escape shapes).
- **SPEC §7 under-described the linter's own surface.** §7 named only the shallow pass, while `packstruct lint --deep` (+ `--against`) emits norms (`entry-import`, `entry-default-export`, `id-duplicate`, `id-collision`, `id-library-collision`) that the SPEC never listed under Conformance tooling. They were already promised by §3/§4/§5, but §7 - the section that describes the tool - did not say so. §7 now documents the deep pass and names those refusals as the spec's own load-time refusals surfaced early, never new norms (the "never ship a check the SPEC doesn't promise" law, applied to the tool surface).
- **The linter shipped an `armed-coverage` refusal the SPEC never promised (packstruct#27).** `src/lint.mjs` refused a declared `armedCoverage` whose file did not ship, but `spec/SPEC.md` never listed the key - the exact "never ship a check the SPEC doesn't promise" defect (AGENTS.md). The SPEC now documents `armedCoverage` as a v1.1.0 lint-assist key (§2 + §8 row 6, explicitly NOT a shared fact no loader reads), so the refusal is promised.
- **The refusal matrix could go stale green (packstruct#3).** Two defects in `scripts/gen-refusal-matrix.mjs`, both against the repo's own law ("never ship a check the SPEC doesn't promise"): (1) the honesty check was a SUBSET compare, so a linter that grew STRICTER than the SPEC - an extra norm on a shape the SPEC says is fine - recorded `honest: true` and rewrote the matrix green; it is now an exact both-directions set compare. (2) CI ran the generator (which rewrites the file) but never DIFFED it against the committed receipt, so a flipped row shipped stale and silent; `--check` now regenerates in memory and exits 1 on any delta, covering the matrix and every `labs/refusal-battery/` file, and runs as a leg of `npm run check` (the `prepublishOnly` gate) plus the test workflow. `--check` also holds the golden set's packstruct column (`labs/refusal-matrix.golden.json`) against the linter, so a hand-edited or stale copy of the same observations cannot contradict the matrix it cites. `test/refusal-matrix.test.mjs` pins all five cases (in-sync passes; superset norm, stale matrix, tampered battery file, drifted golden column each fail).
- **The dogfood receipt was cut by the wrong crashtest (packstruct#29).** The committed `labs/crashledger.json` + `labs/hardening.md` were cut by crashtest **v1.0.0** (34 findings), but the README registry row attributed "34/34 REFUSED" to `crashtest@1.1.0` @ `2d1fe79` - the pin the workflow and the corpus lane already use. Re-ran the dogfood on v1.1.0: 53/53 catalog findings REFUSED (4 from `packstruct-lint-shapes`), 0 EXPLOITED, 0 BOUNDED, and the registry row now matches the committed ledger it cites.

### Added
- **The ISO 9001 / ISO 27001 compliance rider (`labs/prd-packstruct-compliance.md`).** An evidence map, not a certificate: which ISO 9001:2015 clauses and ISO 27001:2022 Annex A controls the packs spec and its STRICT linter can evidence, the artifact that proves each, the steps to stand the frame up, and the boundaries it does not claim. Grounded in govstruct's canonical compliance contract so a family install audits as one unit. Prose only - no code, no gate change.
- **The family status dialect (family-status@1, packstruct#36).** packstruct now serves its committed-ledger verdicts at `/status.json`, generated by `web/scripts/build-status.mjs` on every web build (never hand-edited, gitignored - the stale-copy class dies by construction). The file carries the `crashtest` and `refusal-matrix` legs plus the `packstruct-lint-shapes` pack row, and refuses a committed pack with zero ledger rows loudly. A new `/status` page reads every member's served file with the same schema and renders absence as absent. `_headers` serves it CORS-open (miss path included); a battery leg (`test/status.test.mjs`) pins the emitter and re-derives the live counts.
- **The family-lanes receipt registry (packstruct#25).** README gains the per-host registry: engine, sha-pinned pin, lint result, cut date. The row is the receipt; a companion-pin bump moves the row in the same change.
- **The check-jekyll-filters pass (packstruct#43).** Ported from poststruct@e53b1e0 and wired into `lint:docs`: the two-argument Liquid string-filter trap and unknown tags (the `{% seo %}` class) now fail in lint:docs with a file:line instead of in Jekyll's stack trace.
- **The ship-from-download phone publish lane (packstruct#35).** Copied as-is from eyestruct@9744c76 (`scripts/ship-from-download.cjs`), with the behavior test at `tests/ship-from-download.test.cjs` (21 cases) and the recipe recorded in DEPLOY.md.
- **`scripts/check-legal.cjs` + the canonical legal pages (packstruct#34).** Terms/Privacy rewritten to the family canon (eyebrow, dated web version pointing at the repo, one non-empty h1, the named section set) and a new battery leg holds them there. Terms/Privacy gained the `h1` the canon requires (they carried `h2` before).

### Changed
- **The mobile table guard (packstruct#31).** Docs tables (both the stylesheet and the layout's inline theme) now scroll in their own box (`display: block; overflow-x: auto`) and `td code` never wraps, so a wide grammar table can no longer pin the whole page on a phone.
- **The docs deploy rig aligned (packstruct#30).** `docs.yml`: ruby 3.3 -> 3.4 and `upload-pages-artifact@v3` -> `@v5`, plus the new jekyll-filters gate. The `freestruct` pin stays at `1.0.0`: the published `1.1.0` still resolves root-absolute hrefs literally, so on a baseurl'd site (`/packstruct`) `--strict` fails every nav link - the basePath-strip fix is on freestruct `main` (1.2.0, unreleased; freestruct#32). Bumping to the unreleased line would break this lane, so the pin moves when the fix publishes.
- **The crashtest pins re-audited (packstruct#29).** `corpus.yml` now pins crashtest tag `v1.1.0` (`2d1fe79`) and `crashtest.yml` installs `crashtest@1.1.0`; `labs/corpus-receipt.md` carries the re-audit (8/8 clean shallow + deep, 44 ids, 63 library ids, zero collisions) - the pin moved and the receipt moved with it.
- **docs/discussions prose unwrapped (packstruct#38).** The 72-column commit-time hard-wrap retired via `scripts/unwrap-prose.cjs` (copied from eyestruct@3adda1d); `docs/discussions/index.md` flowed, no keeper doc states the column rule.
- **`.gitignore` carries the web status file and the docs-preview block (packstruct#32).** `web/public/status.json` (generated) joins the docs belt-and-suspenders block; the local Jekyll preview recipe is recorded in DEPLOY.md.

### Added
- **SPEC v1.1.0: the five additive rows (packstruct#19).** Engine-receipted, no `schemaVersion` move, no conforming host changes: the optional `implements` key (format-lint only, WARNING never refusal), the formalized `--loader` template contract, ESM-default entries stated plainly, interop routes as a lifecycle norm, and companion-pin receipts. Sections 8-11 of `spec/SPEC.md`.
- **The walk-exit (promotion) rule (packstruct#37).** A walk is not done until every finding it produced is promoted to a battery leg, a pack verdict row, or a named docket row - the one-mortem class made a norm.
- **The new-host onboarding shape (packstruct#20).** A traveler joins by answering the three questions the spec already structures (manifest / lint / run) - profiles, never forks - and inherits the standing refusals.
- **The MIGRATION-NOTE convention (packstruct#21).** The shape a non-additive schema event must carry, defined before first need: a schema-number bump, a MIGRATIONS row, refusal wording on old shapes, a dual-read window only where a host owns the artifact, and consumer receipts.
- **`implements` format lint + `warnings[]` (SPEC v1.1 section 2).** A non-conforming `implements` is a WARNING in `--json` (`warnings[]`) and the human readout, never a refusal; the exit code is unchanged.
- **`armedCoverage` declaration (packstruct#27 assist).** A pack may declare the relative path of its armed e2e row; the lint confirms the file ships and refuses (`armed-coverage`) when a declared row is vacuous. It never runs the row.
- **The version-truth leg (packstruct#40).** `package.json` is the single version source; the test suite refuses `web/package.json`, `web/VERSION`, the README title, and the docs npm line when they drift from it.

### Changed
- **The version moved 1.0.0 -> 1.1.0** (tool + spec patch). The frozen `schemaVersion` stays 1: v1.1.0 is additive by construction.
- **`staging` is the working branch (packstruct#42).** `staging` is created from `main` and kept forever: work branches off it, PRs target it, promotion to `main` is the only path out. `test.yml`, `crashtest.yml`, `corpus.yml` and `docs.yml` now watch `staging` on push and pull_request. The `docs.yml` deploy job is gated to `main` (`if: github.ref == 'refs/heads/main'`) - once the trigger covers staging, the trigger no longer keeps its content out of production, so the job must. Promotion is fast-forward (`git push origin staging:main`) so the two branches cannot drift.
- **Wrong-argument hints (packstruct#13, #17): the natural first gestures now name the fix instead of doubling a segment.** Passing the `public/` dir itself, one pack dir (`public/<name>`), or the repo root used to draw a `directory-contract` refusal like `missing packs/public/public/` - faithful to the parser, nonsense at the interface, and graded as a pack DEFECT. Those shapes now answer a `usage`-norm hint naming the probable intent ("looks like a public/ directory itself - pass the packs ROOT, ...", "looks like a repo root - ... try: packstruct lint packs"). A genuinely empty root still refuses `directory-contract` (the missing-public-dir matrix row is unchanged).

### Added (earlier 1.1.0 work)
- **`lint --local` (packstruct#16): the gitignored `local/` WIP lane is now lintable, opt-in.** The default stays public-only and byte-compatible; the flag also walks `<packs-root>/local/` - the manifests an author is actively editing and the ones a public-only walk left invisible (a broken local manifest sailed clean until engine-load time). Local rows carry `lane: "local"` in `--json` (and `[local]` in the human readout), the JSON gains a `localChecked` count, and `--deep` pairs with it (probing local entries the same way). Fixtures both ways under `test/fixtures/local/`.
- **A composed check battery, and a publish gate (packstruct#33).** The repo had only `test` and no `prepublishOnly`, so a corrupt or drifted SPEC/pack surface could publish to npm ungated. `check` now composes the four docs gates (`lint:docs`), a deep lint of the repo's own shipped pack (`lint:packs`), and the 8/8 conformance audit (`conform:packs`); the gate is `prepublishOnly = npm test && npm run check`, so `npm publish` cannot cut a release the battery has not verified. `check` also runs in `test.yml` on every push and PR.
- **A repo `.gitignore` (and two generated files untracked).** The root carried none, so dev installs and build products read as changes: `node_modules/`, `web/dist/`, `web/.prestruct/`, `docs/_site/`, `docs/Gemfile.lock`, `packs/local/` (the WIP lane) and the churn-by-design `labs/run-meta.json` stamp. `labs/run-meta.json` and `web/.prestruct/status.json` were tracked build/run output and are removed from the index (both regenerate on their own).
- **`packstruct new <name>` (packstruct#24): a conforming pack skeleton at author time.** The cheapest break class - a new author guessing the field list - dies even earlier if the starting point is generated correct. `new` writes `<root>/public/<name>/{pack.json,index.js}` (ESM default-export stub) that the lint accepts clean the moment it lands, and refuses by name without clobbering (bad name, occupied target). The packs root is discovered git-style (walk up for `packs/public/`); `--dir` overrides it. Pure convenience: its output is just another manifest the lint grades.

### Fixed
- **Unknown flags are refused, not silently ignored (packstruct#18).** The arg scan special-cased only `--deep`/`--json`/`--against`, so a typo'd mode flag ran the WRONG mode with no signal - `lint packs --jso` emitted text mode and exited 0, `--dep` ran shallow. Every leading-dash token must now be a recognized flag or the run exits 2 naming it (the usage ladder), for both `lint` and `audit-conformance`.

## [1.0.0] - 2026-10-25

### Changed
- **The golden refusal matrix closed its last pending row (crashtest#27's re-verification).** The schemaVersion-missing cell re-observed **REFUSED [schemaVersion]** by the engine over the truly-key-absent battery bytes (corpus re-ingested at packstruct `3c84ace`, cmp-verified; `REQUIRED_KEYS` at their loader.js:59) - exactly the post-fix prediction the fold annotated. Tally: **12 agree / 6 documented divergences / 0 pending**. Matching receipt runs this repo's side: crashtest's kit (fixture backfill, CI lint lane, README pin) verified through our own linter at their head-of-tree - 8/8 packs clean, deep probe 8 modules / 44 ids, exit 0.
### Fixed
- **`runCapped` group kill (QC leak pass, the CI-kill cause found): caps now SIGKILL the whole process group, not just the direct child.** Loaders spawn under `shell: true`, so when `/bin/sh` forked instead of exec'ing, a cap-killed flood loader left an orphaned node grandchild holding the stdout pipe: with nobody reading, `console.log` buffers every write in the child's own memory, gigabytes per child in seconds. Four leaked children from one suite run ballooned a dev sandbox 104MB -> 3.3GB used and starved CI runners mid-suite - the publish lane's five `exit 143` job deaths all landed inside the probe-heavy phases where those children are alive. The child now spawns detached (own process group) and every kill path - deadline and cap, stdout and stderr - signals the negated pid, taking the shell and every grandchild in one shot. Verified empirically: suite PASS with zero surviving children and flat memory where the leak measured 3.2GB.
- **`lint --deep` probe isolation (QC vuln pass): pack code can no longer drive the linter's own process.** Entries were imported in-process, so pack.json cargo with top-level code could hijack the CLI's exit code (`process.exit(7)` in an entry made `packstruct lint --deep` wire-exit 7 with zero output) or hang it forever (`for(;;){}` at top level). Probes now run in a disposable child with a 5s SIGKILL timeout; both crash classes became honest `entry-import` refusals naming the entry and the reason. Fixtures both ways (`test/fixtures/edge/exit|spin`), wire-level asserts: exit stays 1 - the CLI's own contract, never the entry's.
- **`audit-conformance` loader caps (QC vuln pass):** a HOST loader is arbitrary code in the shell it owns, but a refusal is instant - a loader that hangs is killed at the 120s audit timeout (neither accept nor refuse), and output above the 1MB spawn buffer counts as no-verdict. Both surface as audit violations naming the case; loaders can no longer surprise the harness with a hang or an output flood. Tests both ways.
- Site/docs npm-style sweep: consumer examples speak `npx packstruct` consistently, the npm package is linked from the landing (CTA row + nav), docs (nav + footer + index), and the stale web example claiming `armedByKey` must be non-empty (fixed by the crashtest#25 fold) is gone;
### Added
- **The release mechanics join the family (publish.yml rewritten).** npm Trusted Publishing (OIDC) replaces the NPM_TOKEN design - no publish secret is stored, matching prestruct/crashtest/freestruct (node 24 for npm >= 11.5.1; the npmjs.com Trusted Publisher entry is the one-time user setup). After the publish, the new `github-release` job (needs: publish) cuts the GitHub Release for the tag: the npm tarball packed as the asset through a listing-file guardrail (shipped surfaces present, repo-bound internals absent), generated notes. DEPLOY.md's runbook drift fixed with it (`npm install`, not `npm ci` - no root lockfile; the files whitelist carries profiles/ + conformance/; the ladder describes the gates as built).

## [0.9.0] - 2026-10-24

### Changed
- **Syntax-highlighting parity (#6, ported from crashtest@6033d27).** The docs' Rouge output (`.highlight` token spans) was colorless; both stylesheets now carry the shared token palette - keyword = accent, string/success = moss, tag/warning = err, comment = ink-soft italic, literal = accent-deep - every color on the theme tokens, so the light/dark switch re-tunes highlighting with no per-theme block. The web hand-span vocabulary (.dim/.ok/.bad/.kw) and Rouge's (.k/.s/.c1/...) map onto the same words, so the surfaces cannot drift.
- **Theme-switch icon direction** (both surfaces): dark mode shows the SUN (the action = go light), light mode shows the MOON (go dark).
- **The golden refusal matrix folded (#3).** `labs/refusal-matrix.golden.json` (+ readable `.md`) joins both observed columns - ours from the self-verifying battery, crashtest's from the #25 fold run over the same bytes: **11 agree / 6 documented divergences / 1 re-verify-after-fix**. Every divergence is a packstruct author-time strictness the engine does not share, annotated row-by-row; name-dir-mismatch stays the one true enforcement gap (engine-first call for the crashtest#19 chain). **The fold changed us where it was right to change:** (1) battery-emitter fix - the portable files now share the drop-aware serialization, so the schemaVersion-missing file can never again carry the key its row says is gone (found by crashtest#25 re-observing our own bytes); (2) `armedByKey` de-invented on the SPEC's own law ("never ship a check the SPEC doesn't promise") - empty = present-not-yet-armed, type-check only, reworded in SPEC section 2 and honored in the web island too; a non-string row added instead. Matrix: 18 rows, all honest.

### Added
- **`packstruct audit-conformance` (M2, SPEC section 7): the conformance harness.** Bundled verdict-claiming fixture cases (`conformance/cases/`: one clean bundle, one per section-5 refusal norm, plus a name-collision pair - 8 cases) are materialized into scratch roots and the HOST's own loader command (`--loader "<cmd> {packs}"`, shell-quoted placeholder) runs over each. A conforming loader exits 0 on the clean bundle and exits non-zero AND names the offending pack on every violation (identity match, refusal wording stays host-owned). Same exit ladder as lint. Makes the `implements: packstruct@1` pin verifiable, not honorary. Receipt in the same commit: `npm test` runs all 8 cases through our own CLI as the stand-in loader (8/8 honored) and asserts both failure directions (accept-all loader: 7 audit failures; silent refuser that names nothing: 8). Ships `conformance/` and `profiles/` in the npm files list.
- **docs/discussions release-post system (family convention, mirrored from crashtest#28's pull -> packstruct#8).** One `announcing-vX.Y.Z.md` per release + the conventions index; the file IS the Discussions announcement (copy raw, strip frontmatter); drafted against the RELEASED npm version only. First post: `announcing-v0.9.0.md` (0.9.0 is live on npm). README carries the direct Creadev.org workshop link now.
- **`profiles/` pages: the one-address profile declaration.** `profiles/scenario.md` (links to crashtest's host-owned `reference/scenario-contract` rather than copying it, per the crashtest#19 ruling) and `profiles/check.md` (honest about poststruct not shipping yet - engine-first: their loader wins, SPEC updates first). SPEC section 3 names the canonical pages; README links; docs site gains /profiles + /conformance pages and nav entries.
- **Refusal-matrix packstruct column (#3).** `scripts/gen-refusal-matrix.mjs` runs a 17-row hostile-manifest battery (shapes + allowed corners) against the ACTUAL linter bytes-on-disk and refuses the run if any row's observed verdict disagrees with its expectation - the matrix cannot go stale or lie. Outputs `labs/refusal-matrix.packstruct.json` (the golden column) and portable `labs/refusal-battery/*.json` for host consumption; wired into the test workflow so a verdict regression fails CI loudly. The host-column asks (crashtest next, poststruct when online) carry their own battery files.
- **`lint --deep` (#2).** Load-level probe, honest about its floor: imports each declared entry once in-process and names the failure the host's loader would hit; checks the default export exists; censuses ids (module/attack/step/check names, generic over the two house profiles) for within-pack duplicates, cross-pack collisions, and duplicate pack names - the engine's shared-`seen` refusal (crashtest fc93ca6 `src/packs/loader.js:389-391`) at author time. JSON output gains `mode`, `modulesProbed`, `idsCensused`. Probe only: host module-shape norms stay host-owned (SPEC section 3); the id-vs-host-library census needs a host library reference and stays open on #2. Fixtures both ways (`test/fixtures/deep/`), self-test extended, corpus lane now deep-probed (receipt: 8/8 packs, 44 ids, zero collisions - the crashtest#19 census reproduced through our own linter).
- **`lint --deep --against <path>` (#2): the host-library census.** Seeds the id census with a host library's ids (a JSON file, an ESM module, or a directory of modules - generically probed, shape-neutral) so pack ids claiming library ids refuse at author time (`id-library-collision`); a failing library ref names itself (`library-ref`) without blocking the pack walk. Receipt: 44 pack ids vs 63 library ids across crashtest's built-in scenario library, zero collisions (labs/corpus-receipt.md); CI runs it as the corpus lane's third step. #2's boundary (host library census vs the engine's flat id space) documented in the same close-out.
- **Reciprocal corpus lane (#3).** `corpus.yml` runs `packstruct lint` over crashtest's 8 shipped packs at the audited pin (`fc93ca6`) on every main push; local receipt in `labs/corpus-receipt.md` (8/8 clean, zero violations). Zero runtime dependencies on the corpus repo - pinned clone, zero-dep CLI. (The refusal-matrix half folded at the #3 close - see the Changed block above).

### Changed
- **SPEC.md: frozen-table receipts + pack-semver decoupling (#4).** Every frozen row now cites its engine evidence (`src/packs/loader.js` line numbers at crashtest `fc93ca6`), marking which norms the engine enforces and which are pack-reality norms the linter deliberately enforces more strictly (name == dir); parity tracked in #2. Section 6 carries the pack semver ↔ CLI/spec release-decoupling law (verbatim house policy from crashtest's AGENTS.md) plus the mirror-image rule for packstruct's own version ladder.
- The landing moved from static `site/` files to a real Vite + React app under `web/`, prerendered by `prestruct build` (the same npm engine crashtest's site rides - dogfooding the family's own SEO layer). Routes: `/`, `/spec`, `/lint` (with an in-browser SPEC v1 manifest validator island), `/terms`, `/privacy`; per-route static HTML, brand injection from `ssr.config.js`, islands ontology intact, mint-on-pine theme (distinct from crashtest's amber). Cloudflare Pages contract: Git integration rooted at `web/`, output `web/dist`, Functions at `web/functions/api/health.js`.
- SPEC v1 folds the crashtest#19 ruling: three host-owned acknowledged keys (`env`, `plugins`, `package`) named alongside the shared-facts column, so the frozen table matches what crashtest's loader already shape-validates and the linter never refuses a pack for carrying them; baseline receipts updated (2026-10-24 audit: 8/8 conform, 44 ids, zero collisions); `profiles/scenario.md` links to crashtest's `reference/scenario-contract` (the one-address page now exists at profiles/).

### Added (scaffold, 2026-10-23)
- `spec/SPEC.md` v1: directory contract (`packs/public/<name>/`), frozen pack.json field set (verified against crashtest production packs), named entry profiles (`scenario`/`check`), lifecycle norms, nameable refusals, naming + versioning/conformance sections.
- `packstruct lint <packs-dir>` zero-dependency CLI: manifest validation + entry-existence check, `--json` output, exit-code contract.
- Self-audit fixtures: conforming sample pack + broken pack manifest (crashtest#16 class), with exact expected-lint norm asserts.
- Crashtest dogfood lane: `crashtest.config.js` + `pack lint-shapes` scenario pack (hostile manifest corpus via in-process lint double, entry-containment, over-strict-drift canary, clean-pack canary); `crashtest.yml` CI job pinned to dhaupin/crashtest v1.0.0.

### Notes
- Versioning: 0.9.x is the manual npm release ladder.
- 1.0.0 flips on OIDC trusted publishing via GitHub Actions (`publish.yml` refuses 0.x, so that guard is actually exercised).
