# The pipe profile

Declared per SPEC v1.4 section 3 (normative) and filed here once, per the one-address ruling on [crashtest#19](https://github.com/dhaupin/crashtest).

This is the profile [pipestruct](https://github.com/dhaupin/pipestruct) loads. A pipe pack decides what happens to one event on its way through a gateway: forward it, merge it, defer it, drop it, or degrade it. The pack never performs the I/O it decides about, because the host owns the pace, the budget, the rendering and the receipt.

## The module shape

An entry module under this profile is an ES module with a default export carrying an id, the properties it claims to hold, a relevance predicate and a `decide` function:

```js
export default {
  id: 'pipe-header-policy',      // MUST equal pack.json `name`
  title: 'browser header policy',
  properties: [2, 5],            // the trace properties this pack claims
  appliesTo(event) { /* may I see this event at all? */ return true },
  decide({ event }) {
    return decision({ verdict, action, reason, key, extra })
  },
}
```

`decide` returns a decision or refuses. It does not return nothing and it does not return a bare object: a decision carries a verdict and an action from the host's two vocabularies, and a pack that cannot justify one refuses with a named code instead. The vocabularies are the host's, not the spec's, in the same way crashtest's attack shapes are.

## What the host owns, and the pack does not

- **Transport.** No socket, no fetch, no clock. A pack that dials has stopped being a decision and become a connector, which is a different layer in the host.
- **Pace and budget.** The host asks its throttler before it renders a forward, so a decision that never becomes a call costs nothing. A pack cannot spend what it does not own.
- **Rendering and receipts.** The host writes the receipt for every forward, naming who spent it, and the pack contributes a decision rather than a record.
- **The arm.** Config-is-the-arm, as in every other profile: being enumerated in the host's `packs:` config is the grant. A manifest may still carry `armedByKey` and the loader gives it the default lifecycle.

## Hooks are declared in the manifest

A pipe pack may attach behaviour at named points, and the wiring is visible in the manifest rather than hidden in the module:

```json
{ "hooks": { "before": "onBefore" } }
```

The named export must exist. A declared hook the module does not export is a refusal (`hook_capability`), not a silence, because a hook the operator believes is wired and is not is worse than no hook.

## What the spec guarantees

- **The manifest is the frozen v1 table.** Nothing here extends it. A pipe pack ships `schemaVersion`, `name`, `description`, `version` and `entry` like any other, and `packstruct lint` checks the six packs pipestruct ships today without a profile-specific rule.
- **Name truth.** The entry's `id` MUST equal the manifest `name`, and a module that answers to another name refuses at load. The registry grants a name; a pack that calls itself something else is not the pack that was allowed.
- **Refusals** are instant, one-line, and name the pack (SPEC section 5).

## Boundary charter

The `pipe` profile sits in front of the family rather than inside it: it decides about traffic to hosts that are members, and it is not one. The engine receipt is pipestruct's loader, `src/packs.mjs` (the default export must carry `decide`, line 18; the id must equal the manifest name, line 25; hooks bind from the manifest, lines 32 to 38), with the decision contract in `src/contract.mjs:45` and six shipped packs gating clean through `packstruct lint`.
