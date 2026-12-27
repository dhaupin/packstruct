---
permalink: discussions/announcing-v1.4.0/
layout: default
title: Announcing packstruct v1.4.0
description: packstruct v1.4.0 - the worker profile joins the spec. A pack may name a host-native entry in another runtime, and the deep probe stops importing what Node cannot read.
version: 1.4.0
nav_order: 1
---

# Announcing packstruct v1.4.0

packstruct now names the pack whose decision lives in another runtime.

```json
{
  "schemaVersion": 1,
  "name": "pipe-python-rules",
  "description": "A pipe pack whose rules are applied by a Python child.",
  "version": "0.1.0",
  "entry": "worker.py"
}
```

## What landed

- **SPEC v1.5.0, row 11: the `worker` profile.** `entry` names a host-native program or decision source rather than an ES module, and the host declares the child process beside the manifest. The entry stays required, relative, contained and a regular file, because a pack with no entry is a pack with no declared decision source.
- **`entry-foreign` is a warning.** `packstruct lint` reports a non-ES entry as advisory `entry-foreign` and never changes the exit code. `packstruct lint --deep` does not import a foreign entry and does not census ids from it. Node cannot read a Python program, and a probe that ran it in Node would test the linter rather than the pack.
- **No manifest change and no `schemaVersion` move.** A host that loads no worker packs sees no difference. The child declaration, the wire, the process boundary, the timeout and the receipt stay host-owned.
- **`profiles/worker.md` is the canonical page.** `docs/profiles.md` mirrors it, and the one-address list carries all six family profiles.

## The engine receipt

The row is additive-first because pipestruct already holds it: `src/worker.mjs` runs a foreign child through `runForeignWorker`, `readWorkerSpec` reads the declaration beside the manifest, and `spec/worker.md` owns the wire. The shipped `packs/public/pipe-python-rules` pack is the first worker pack: its `entry` is Python, its child answers the `worker: 1` protocol, and the parent settles the decisions it returns.

The linter's half is the split worth naming. A green deep pass says the manifest is well formed and the host declared a file it can run. It does not say the child works. That claim belongs to the host's own conformance.

## Verification

- `npm test` passes, including the foreign fixture both ways: a non-ES entry is one warning and no violations, while a missing entry still refuses.
- `npm run check` is green: docs gates, action pins, legal pages, the refusal matrix at 23 rows, `lint --deep`, and conformance 10/10 in both modes.
- `packstruct lint --deep` over the foreign fixture reports one `entry-foreign` warning, zero modules probed and zero ids censused.

## Who this is for

A host that keeps a decision in another language can now ship that pack under a profile packstruct owns, instead of treating the worker wire as a private convention. pipestruct is the first host to do it.
