---
permalink: discussions/announcing-v1.2.0/
layout: default
title: Announcing packstruct v1.2.0
description: packstruct v1.2.0 - lint takes every packs root it is given, and --workspaces expands a monorepo's roots. The silent drop is gone.
version: 1.2.0
nav_order: 1
---

# Announcing packstruct v1.2.0

packstruct lints a monorepo in one run.

```bash
npx packstruct@1.2.0 lint packs lib/*/packs
npx packstruct@1.2.0 lint --workspaces
```

## What landed

- **Every named root is read.** `lint <packs-dir> [<packs-dir> ...]` lints each one and prints a summary line per root plus a total. The parser used to keep `dirArgs[0]` and drop the rest, so `lint packs lib/*/packs` printed a clean pass over roots it never read, and a root that did not exist was dropped just as quietly.
- **`--workspaces`.** Reads `package.json` `workspaces` (exact dirs and one-level `*`, both the array and the `{packages: []}` form) and lints the tree's own `packs/` first, then each workspace's. A tree with no packs root refuses; naming a root alongside it refuses too.
- **The JSON carries the per-root verdict.** `roots: [{ dir, packsChecked, localChecked, modulesProbed, idsCensused, libraryIds, violations, warnings }]`, with the aggregate fields still the sum. A single-root caller reads the shape it always did, and `schema` stays 1.

## Verification

- `npm test` 87 pass, including `test/monorepo.test.mjs` over real temp trees.
- `npm run check` green: docs gates, the 23-row refusal matrix, packs conformance 10/10, and the crashtest lane.
- `packstruct lint packs` prints the same single-root line as 1.1.5.

## Who this is for

`appstruct` (`workspaces: ["lib/*"]` with a root `packs/`) and `coreforge` (`packs/` beside `lib/`) are the trees that asked for it: one command now covers the tree instead of a shell loop that could silently half-check it.
