# The worker profile

Declared per SPEC v1.5 section 3 (normative) and filed here once, per the one-address ruling on [crashtest#19](https://github.com/dhaupin/crashtest).

This is the profile [pipestruct](https://github.com/dhaupin/pipestruct) loads for a pack whose decision lives in another runtime. A worker pack is still a pack: the manifest names it, the entry file ships inside it, and the host owns the pace, the budget, the rendering and the receipt. What changes is only where the decision is made.

## The module shape

There is no module shape. `pack.json` still carries `entry`, and `entry` still names a regular file inside the pack, but that file is the program or the decision source the host runs, not an ES module. A Python worker, a PHP worker and a shell decider are all the same shape at the manifest level:

```json
{
  "schemaVersion": 1,
  "name": "pipe-python-rules",
  "description": "A pipe pack whose rules are applied by a Python child.",
  "version": "0.1.0",
  "entry": "worker.py"
}
```

The host declares the child beside the manifest. pipestruct's declaration is `worker.json`, holding argv and an optional label:

```json
{ "command": ["python3", "worker.py"], "label": "rules.json" }
```

The declaration file and its fields are HOST-OWNED. packstruct does not parse them, because a command, a timeout and a permission set are not shared facts. What packstruct checks is the manifest it always checked: the entry is required, relative, inside the physical pack directory, and it exists as a regular file.

## What the linter does

`packstruct lint` reports a non-ES entry as the warning `entry-foreign`. The warning is advisory and never changes the exit code, the same contract every other warning follows. `packstruct lint --deep` does not import a foreign entry and does not census ids from it, because Node cannot read the program and a probe that ran it in Node would be testing the linter's own process rather than the pack.

The warning is the honest split. A green deep pass says the manifest is well formed and the host declared a file it can run. It does not say the child works. That claim belongs to the host's own conformance, which for pipestruct is the `worker: 1` wire and its receipt parity test.

## Why entry stays required

A pack with no entry is a pack with no declared decision source. Making `entry` optional would turn a missing file into a legal silence, and the crashtest#16 class is exactly what the spec exists to refuse. A worker pack keeps `entry` because the file is the source; the child is the runner. The host may point the child at the same file, at a label beside it, or at a directory, and that choice stays in the host's declaration.

## What the host owns

- **The child declaration.** argv, the interpreter, the label and the working directory.
- **The wire.** The init gate, one event at a time, a decision or a named refusal, and the parent's validation of every answer.
- **The boundary.** The child is another process under the same user, so it is a capability boundary and not a memory sandbox. It receives no budget, trace, rendering or credential.
- **The receipt.** The parent settles every decision exactly as it settles an in-process one, so a foreign child cannot change what the record says.

## Engine receipt

pipestruct's `src/worker.mjs` (`runForeignWorker`, `readWorkerSpec`), the `worker: 1` wire in `spec/worker.md`, and the shipped `packs/public/pipe-python-rules` pack, which is a worker pack behind the boundary. `packstruct lint --deep` grades its manifest and reports `entry-foreign`; pipestruct's own worker test grades its decisions.
