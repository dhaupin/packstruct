---
title: "Announcing packstruct v1.1.4"
description: "The packstruct v1.1.4 release post - the deep lint can no longer be lied to: an escaping entry is never imported, and the census report rides a pipe the pack cannot reach (packstruct#125, packstruct#126)."
author: "Creadev.org"
lang: "en"
date: 2026-12-02
last_modified_at: 2026-12-02
nav_order: 14
layout: default
version: "1.1.4"
permalink: /discussions/announcing-v1.1.4/
---

# packstruct v1.1.4

packstruct is a conformance harness and linter for the family's shape packs. v1.1.4 closes two holes in `lint --deep`, and both are the same shape: a check that computes a refusal and then does the refused thing anyway. The spec does not move: `spec/SPEC.md` is byte-identical to v1.1.3, so this is a tooling patch and no conforming host changes behavior. This post ships with the v1.1.4 tag:

```bash
npx packstruct lint <packs>
```

## The escape check could be outvoted

The deep pass skips the probe when the shallow pass already refused the entry:

```js
if (flagged === 'entry') continue
```

`flagged` came from a Map keyed by pack that stored one norm per pack - the last one pushed. `manifestViolations` pushes `entry` early, so any later violation (`requires`, `armedByKey`, `armedCoverage`) overwrote it and the entry was probed regardless. A pack with `entry: "../../../../outside.mjs"` and a bad `requires` printed the escape refusal and then imported the outside file: `modulesProbed: 1`, ids censused from outside the pack. With the `requires` line removed the same pack correctly reported `modulesProbed: 0`, so the guard only worked when `entry` happened to be the last violation.

The map now holds the set of norms per pack and the skip tests membership. Skipping is per-entry, not per-pack: a pack with an unrelated violation is still probed, because that is how the rest of its manifest gets checked.

## The census report was writable by the pack

The probe reported on stdout behind a public `PROBE::` marker, read back with `lastIndexOf`. The pack runs top-level code in that same process, so a `process.on('exit')` handler writing a fake report won: a duplicate id vanished, `idsCensused: 0`, `violations: []`, exit 0. The marker was public and `lastIndexOf` takes the last hit, so the subject could always outvote the probe.

The report now rides fd 3, a pipe only the parent holds (`runCapped({ reportFd: true })`). Pack output on stdout and stderr cannot reach it at all - the separation is structural, not an unguessable string. A pack that writes to fd 3 corrupts the report into unparseable JSON and is refused by name; it cannot buy a clean pass, only a loud refusal. An empty report channel is still distinguished from a flood and a timeout, so "the probe never ran" is never a pass.

## What holds it

A new battery leg, `test/probe-integrity.test.mjs`, carries eight cases. Three mutations prove it bites: reverting the norm set, reverting the fd 3 channel, and widening the skip to any violation each turn it red.

## Quality layer

The battery, the refusal matrix, the docs gates, and the pack linter all run on every push and pull request. The main run holds 71 tests and the prestruct-pin leg holds 11 more. `audit-conformance` holds 10/10 in both the plain and `--claims` modes, and the refusal matrix regenerated to 23 honest rows against the new tool version. Because the spec did not move, no host needs to re-transcribe its SPEC copy for this release.

## Links

- Repo and docs: https://github.com/dhaupin/packstruct / https://packstruct.creadev.org
- npm: https://www.npmjs.com/package/packstruct
- Changelog: https://github.com/dhaupin/packstruct/blob/main/CHANGELOG.md
- Issues: https://github.com/dhaupin/packstruct/issues
