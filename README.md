# packstruct 1.4.0

The shared `/packs` spec. **One manifest + entry + lifecycle contract, many hosts**: [crashtest](https://github.com/dhaupin/crashtest) (scenario), [poststruct](https://github.com/dhaupin/poststruct) (check), plus two profiles bound to the host-owned [memstruct](https://github.com/dhaupin/memstruct) standard - [`memory`](profiles/memory.md) (vant's markdown store) and [`sync`](profiles/sync.md) (gistory's merge).

Site: <https://packstruct.creadev.org>. Docs: <https://docs.creadev.org/packstruct>.

**New here?** The site speaks to three audiences: [start here](https://packstruct.creadev.org/start) (absolute beginner - what a pack is, in plain words), [extend](https://packstruct.creadev.org/extend) (hobbyist - write a pack a host will run), and [fleet & enterprise](https://packstruct.creadev.org/enterprise) (many repos, conformance as a CI gate). The [showcase](https://packstruct.creadev.org/showcase) lists every host that ships a `packs/` directory.

This repo ships the normative spec ([spec/SPEC.md](spec/SPEC.md)) plus a zero-dependency lint CLI that kills the worst pack-authoring class at author time: a manifest declaring an entry file that doesn't actually ship (crashtest#16). Every fleet repo uses the same core check.

## The directory contract

```
packs/
  public/
    <pack-name>/
      pack.json    # REQUIRED: fields per spec/SPEC.md section 2
      <entry>      # REQUIRED: the file pack.json's "entry" names
```

## Usage

```bash
npx packstruct lint packs/          # human, exit 0 clean / 1 violations / 2 usage
npx packstruct lint packs/ --json   # machine-readable: {schema, packsChecked, localChecked, violations}

npx packstruct lint packs/ --deep   # + entry import, default-export check, id census
npx packstruct lint packs/ --deep --json   # adds mode, modulesProbed, idsCensused, libraryIds
npx packstruct lint packs/ --deep --against lib/   # + host-library id census (id-library-collision)
npx packstruct lint packs/ --local  # + the gitignored local/ WIP lane (lane-tagged rows)

npx packstruct audit-conformance . \
    --loader "node bin/load-packs.js {packs}"   # audit a HOST loader (SPEC section 7)

npx packstruct new my-shapes        # scaffold a conforming pack skeleton (packstruct#24)
```

The linter validates `schemaVersion === 1`, kebab-case name matching its directory, dotted versions, non-empty description, relative entry paths, and that the entry file physically exists under the pack dir. Optional `armedByKey` string. Host-owned keys the engine also recognizes (`env`, `plugins`, `package`) are acknowledged by name and never refused. Everything else (extra manifest keys, snapshot files beside the entry) is minimum-spec and left alone.

`audit-conformance` is the next half of conformance (SPEC section 7): it materializes bundled verdict-claiming fixture packs (one clean bundle, one per refusal norm, a name-collision pair, and an `env-claims` bundle carrying the host-owned `env` block) into scratch roots and runs YOUR loader command over each - a conforming loader exits 0 on clean and exits non-zero naming the pack on every violation (identity match, refusal wording stays host-owned). `--claims` goes further on the `env-claims` bundle: the loader must echo the declared block, so a loader that silently ignores `env` is named instead of passing. The `implements: packstruct@1` pin becomes verifiable, not honorary.

## Profiles

The entry profiles are declared once, with the spec (one address per the crashtest#19 ruling): [profiles/scenario.md](profiles/scenario.md) (crashtest - links to the host-owned contract instead of copying it), [profiles/check.md](profiles/check.md) (poststruct), the two memstruct-bound profiles [profiles/memory.md](profiles/memory.md) (vant's store) and [profiles/sync.md](profiles/sync.md) (gistory's merge), [profiles/pipe.md](profiles/pipe.md) (pipestruct's gateway decision), and [profiles/worker.md](profiles/worker.md) (a host-native entry in another runtime). The `memory`/`sync` pages LINK to [memstruct](https://github.com/dhaupin/memstruct) for the record grammar and the merge contract, so the standard lives in one place.

## How the schema version was chosen

The baseline (formalized 2026-10-23) is exactly what crashtest's production packs already ship: `schemaVersion: 1` with the shared field set above. Therefore crashtest hosts v1 with **zero runtime changes**, and poststruct adopts v1 fresh. Neither host shares an implementation with the other. They share only this file convention.

## Family lanes (receipts, not asks)

Every consuming host keeps a receipt row here: engine, the exact source sha the row grates against, the lint result, and the cut date. The row is the receipt - `implements: packstruct@1` in a host README stops being honorary when the registry row is sha-pinned and cut before the consumer's publish wave. Bump a companion pin and the receipt moves in the same change, never silently (packstruct#25).

| Host | Pin (engine @ source sha) | Result | Cut |
|---|---|---|---|
| crashtest | `crashtest@1.3.0` @ `8738287` (npm tag v1.3.0) | 9/9 packs clean shallow + deep, 47 ids, 66 library ids, zero collisions (`labs/corpus-receipt.md`) | 2026-11-06 |
| crashtest (dogfood) | `crashtest@1.3.0` @ `8738287` | `crashtest run`: 56/56 catalog findings REFUSED (4 from `packstruct-lint-shapes`), 0 EXPLOITED, 0 BOUNDED (`labs/crashledger.json`) | 2026-11-06 |
| eyestruct | `eyestruct@1.1.0` | 6/6 packs (eye-adapter, eye-bundle, eye-ci-gate, eye-shapes, eye-spa-dist, eye-text-leg) clean shallow + deep through the packstruct@1 lane | 2026-11-07 |
| poststruct | `poststruct@1.1.0` | 12/12 packs clean shallow + deep (11 baked-site shape packs + `eyes-reference`) | 2026-11-07 |
| govstruct | `govstruct@1.1.0` | 14/14 check packs clean shallow + deep, 42 ids | 2026-11-07 |
| monoforge | `monoforge@1.1.0` | `forge-shapes` clean shallow + deep, 6 ids; carries `implements: packstruct@1` | 2026-11-07 |
| vant | `vant@0.8.6` | 24/24 packs clean shallow + deep, 290 ids (one entry-import violation in `vant-carriers`, a vant-side path, not a spec issue) | 2026-11-07 |
| gistory | `gistory@1.1.0` | `sync-relay-shapes` clean shallow + deep, 15 ids | 2026-11-07 |
| prestruct | `prestruct@1.3.0` | `prestruct-proxy` clean shallow + deep, 6 ids | 2026-11-07 |

The registry is the natural home for companion-pin bump receipts (SPEC v1.1 section 8 row 5) and the checkable form of a traveler's onboarding (SPEC v1.1 section 10): a host exists when it holds a row, not when a session transcript mentions it. A non-additive schema event must update the affected rows (SPEC v1.1 section 11).

## Projects using packstruct

Every repo below ships a `packs/` directory (a `packs/public/` root, plus a gitignored `packs/local/` lane where a tree keeps WIP packs private). These are links, not claims: open the `packs/` directory to see what each project ships. The receipt rows above are the ones with a lint result and a cut date; the registry page carries the same list.

- [coreforge](https://coreforge.creadev.org) ([repo](https://github.com/dhaupin/coreforge)) - the site rig: one config file, four verbs, two surfaces; `packs/` is the extension slot
- [crashtest](https://crashtest.creadev.org) ([repo](https://github.com/dhaupin/crashtest)) - adversarial in-process QA: seeded campaigns whose verdicts refuse new exploits by name
- [eyestruct](https://eyestruct.creadev.org) ([repo](https://github.com/dhaupin/eyestruct)) - deterministic look and diff over the rendered surface
- [freestruct](https://github.com/dhaupin/freestruct) - the after-build SEO layer: runs and injects over the baked output, basePath aware
- [gamestruct](https://gamestruct.creadev.org) ([repo](https://github.com/dhaupin/gamestruct)) - one semantic tree, two lanes: a human on a screen reader and a machine agent
- [gistory](https://gistory.creadev.org) ([repo](https://github.com/dhaupin/gistory)) - the prompt keeper and the prototype factory
- [govstruct](https://govstruct.creadev.org) ([repo](https://github.com/dhaupin/govstruct)) - the controller layer: one manifest of members, one doctor that verifies suite truth
- [memstruct](https://memstruct.creadev.org) ([repo](https://github.com/dhaupin/memstruct)) - the memory interchange: one record format, one merge contract
- [monoforge](https://monoforge.creadev.org) ([repo](https://github.com/dhaupin/monoforge)) - the stamp: new, cut, doctor, and lock
- [mycelium](https://mycelium.creadev.org) ([repo](https://github.com/dhaupin/mycelium)) - the agent OS that remembers its own work: a git-backed brain served over MCP
- [poststruct](https://poststruct.creadev.org) ([repo](https://github.com/dhaupin/poststruct)) - audit what shipped: baked HTML, links, i18n, and feeds
- [prestruct](https://prestruct.creadev.org) ([repo](https://github.com/dhaupin/prestruct)) - build-time prerendering and structured-data injection
- [railyard](https://railyard.creadev.org) ([repo](https://github.com/dhaupin/railyard)) - the composer and the real factory: declares the suite, holds the mount registry
- [synmergia](https://synmergia.com) ([repo](https://github.com/dhaupin/synmergia)) - the reference deployment: 55 families, 344 edges
- [tresridge](https://tresridge.creadev.org) ([repo](https://github.com/dhaupin/tresridge)) - the .tres relation standard: one edge grammar, one resolution contract, many hosts
- [vant](https://vant.creadev.org) ([repo](https://github.com/dhaupin/vant)) - the agent OS: a git-backed brain served over MCP, governed like any member

## Status (1.1.0)

Version ladder follows [prestruct](https://github.com/dhaupin/prestruct)'s convention: 0.9.x is the manual `npm publish` ladder (0.9.0 was the manual release that seeded the package); 1.0.0 and later flip on the CI publish lane - tag v1.0.0 and publish.yml runs (refuses 0.x, verifies the tag matches the version, and publishes with `--provenance`, so v1.0.0 carries provenance by construction).

## Related

- [crashtest](https://github.com/dhaupin/crashtest) (scenario-profile host)
- [poststruct](https://github.com/dhaupin/poststruct) (check-profile host)
- **The workshop** -> [Creadev.org](https://creadev.org) (the same home as the docs, npm, and site surfaces above)

## Landing & docs

Landing: `packstruct.creadev.org` (Cloudflare Pages Git integration rooted at `web/` - a Vite + React app prerendered by `prestruct build` into `web/dist/` per-route; Pages Functions under `web/functions/`). Docs: `docs.creadev.org/packstruct` (Jekyll + Pagefind + Freestruct via GitHub Actions; see `.github/workflows/docs.yml` and `docs/`).

Build the site locally: `cd web && npm install && npm run build` - `prestruct` runs the vite build, injects brand/SEO tags from `web/ssr.config.js`, and prerenders every route to static HTML (bots get HTML, the SPA hydrates for humans).

## Development

Zero runtime dependencies. The gate is `npm test && npm run check` - `check` composes the docs gates, a deep lint of the repo's own shipped pack, and the 10/10 conformance audit (the same command `prepublishOnly` runs, so a publish cannot ship an unverified SPEC or pack surface).

```bash
npm test        # the lint + deep + audit + edge contract suite
npm run check   # docs gates + lint:packs + conform:packs (the battery)
npx crashtest run   # the dogfood: hostile manifests through the CLI wire
```

## Crashtest dogfood

`crashtest run` from the repo root drives `packs/public/packstruct-lint-shapes`: hostile pack.json corpora through an in-process lint double (the same CLI wire CI uses), asserting the SPEC v1 section 5 contract - instant nameable refusal, no crashes, no deep stacks, and strict tolerance for spec-allowed shapes. Pinned to dhaupin/crashtest v1.3.0.
