---
title: "Announcing packstruct v1.1.3"
description: "The packstruct v1.1.3 release post - the deep probe now lints a host tree from the host root, so a cross-repo census reports the same verdict wherever it runs, and the npm parity gate gains teeth (packstruct#120)."
author: "Creadev.org"
lang: "en"
date: 2026-11-29
last_modified_at: 2026-11-29
nav_order: 13
layout: default
version: "1.1.3"
permalink: /discussions/announcing-v1.1.3/
---

# packstruct v1.1.3

packstruct is a conformance harness and linter for the family's shape packs. v1.1.3 fixes the deep probe and arms a gate that had no teeth. The spec does not move: `spec/SPEC.md` is byte-identical to v1.1.2, so this is a tooling patch and no conforming host changes behavior. This post ships with the v1.1.3 tag:

```bash
npx packstruct lint <packs>
```

## What landed

**The deep probe runs in the host tree (packstruct#120).** `lint --deep` imports each pack entry in a child process, and that child inherited the linter's cwd. A pack entry is host code and resolves host paths relative to its own repo, so six vant packs that call `resolve('lib/...')` at module scope false-failed with `entry-import` when the tree was linted from anywhere but its own root - and passed from inside it. Same tree, opposite verdict, which is the one failure a cross-repo census cannot afford. The probe now runs in the host root: the parent of the linted `packs/`, the same root `resolvePacksRoot` discovers. `test/deep-probe-cwd.test.mjs` holds it in both directions, and a third case proves a genuinely broken entry still refuses, so the fix cannot be "stop probing".

**The npm parity gate now bites.** The gate claimed to prove every surface advertises the package on npm, but it asked only whether any of several surfaces carried a link. A footer rewrite or a rebrand sweep that dropped the link from the docs layout left the test green, because a nav file still had one. Measured before the change: deleting the npm link from `docs/_layouts/default.html` and rerunning the old gate gave 3 pass, 0 fail. The gate is now one predicate over an explicit required list, so each named surface is checked on its own, and it resolves all three lawful link shapes to their real source of truth: the literal URL, the site's npm url variable against the docs config, and the site title against the docs title. A templated link is only accepted while the value it interpolates names the package. Two mutation tests prove it bites: a stripped surface is refused, and a link naming another package is refused.

## Quality layer

The battery, the refusal matrix, the docs gates, and the pack linter all run on every push and pull request. `audit-conformance` holds 10/10 in both the plain and `--claims` modes, and the refusal matrix regenerated to 23 honest rows against the new tool version. Because the spec did not move, no host needs to re-transcribe its SPEC copy for this release.

## Links

- Repo and docs: https://github.com/dhaupin/packstruct / https://packstruct.creadev.org
- npm: https://www.npmjs.com/package/packstruct
- Changelog: https://github.com/dhaupin/packstruct/blob/main/CHANGELOG.md
- Issues: https://github.com/dhaupin/packstruct/issues
