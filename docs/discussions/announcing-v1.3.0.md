---
permalink: discussions/announcing-v1.3.0/
layout: default
title: Announcing packstruct v1.3.0
description: packstruct v1.3.0 - the pipe profile joins the spec. One gateway decision over one event, with pipestruct's loader as the engine receipt.
version: 1.3.0
nav_order: 1
---

# Announcing packstruct v1.3.0

packstruct now names the gateway profile.

```js
export default {
  id: 'pipe-header-policy',   // MUST equal pack.json `name`
  title: 'browser header policy',
  properties: [2, 5],
  appliesTo(event) { return true },
  decide({ event }) { return decision({ verdict, action, reason }) },
}
```

## What landed

- **SPEC v1.4.0, row 10: the `pipe` profile.** A pipe pack makes one decision about one event: forward, merge, defer, drop, or degrade. `decide` returns a decision from the host's verdict and action vocabularies, or refuses with a named code. It never dials, because the host owns pace, budget, rendering and receipts.
- **Name truth and hooks are load-time rules.** The entry's `id` MUST equal the manifest `name`, and a hook declared in `manifest.hooks` MUST be exported under that name. A missing export refuses as `hook_capability`.
- **No manifest change and no `schemaVersion` move.** A host that loads no pipe packs sees no difference.
- **`profiles/pipe.md` is the canonical page.** `docs/profiles.md` mirrors it, and the one-address list carries all five family profiles.

## The engine receipt

The row is additive-first because pipestruct's loader already holds it: `src/packs.mjs` requires `decide`, requires the id to equal the manifest name, and binds hooks from the manifest; `src/contract.mjs` owns the decision shape. Its six shipped packs pass `packstruct lint` with no profile-specific rule, which is the evidence that the profile adds no manifest field.

## Verification

- `npm test` 76 + 11 pass, 0 fail.
- `npm run check` green: 28 docs pages, pins, legal, refusal matrix 23 rows, `lint --deep`, conformance 10/10 both modes.
- `packstruct lint` over pipestruct's six shipped packs reports 6 checked, zero violations.

## Who this is for

pipestruct can now ship a foreign pipe pack under a profile packstruct owns, rather than treating its loader as a private convention. A host that loads pipe packs gets the same name truth and hook refusal every other profile gets.
