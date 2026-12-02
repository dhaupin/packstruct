// test/probe-integrity.test.mjs - the census must be unfalsifiable by its subject.
//
// Two defects, both found by probing rather than reading (packstruct#125, #126):
//
//   #125  the deep pass guarded the entry probe with a Map keyed by pack that
//         held only the LAST shallow violation norm. `entry` is pushed early, so
//         any later violation (requires, armedByKey, armedCoverage) overwrote it
//         and the escaping entry was imported anyway - while the refusal was
//         still printed. The run said "refused" and then executed the file.
//
//   #126  the probe reported on stdout behind a public `PROBE::` marker, and
//         read it back with lastIndexOf. The pack runs top-level code in that
//         same process, so a `process.on('exit')` handler writing a fake report
//         won. A duplicate id vanished and the census reported a clean run.
//
// Both legs use real trees and the real CLI. No mocks: the thing under test is
// whether a real pack can lie to a real probe.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CLI = join(REPO_ROOT, 'bin', 'cli.mjs')

const roots = []
const makeRoot = () => {
  const root = mkdtempSync(join(tmpdir(), 'packstruct-integrity-'))
  roots.push(root)
  return root
}
const writePack = (root, name, manifest, entryBody) => {
  const dir = join(root, 'packs', 'public', name)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'pack.json'), JSON.stringify({ schemaVersion: 1, name, version: '1.0.0', description: 'fixture', ...manifest }))
  if (entryBody !== undefined) writeFileSync(join(dir, 'index.js'), entryBody)
  return dir
}
const lint = (root) => spawnSync(process.execPath, [CLI, 'lint', 'packs', '--deep', '--json'], { cwd: root, encoding: 'utf8' })

test.after(() => { for (const r of roots) rmSync(r, { recursive: true, force: true }) })

// ---- #125: an escaping entry is never imported -----------------------------

test('#125: an escaping entry is not imported even when the pack has another violation', () => {
  // The exact shape that defeated the old guard: `entry` escapes, and `requires`
  // is pushed after it, so the last-write-wins map forgot the entry refusal.
  //
  // The outside file is written to a SEPARATE temp root and named by ABSOLUTE
  // path, and the entry walks out of the pack to it. It must genuinely exist:
  // a nonexistent escape target is refused as a missing import on a different
  // code path, which would let this test pass with the guard reverted.
  const root = makeRoot()
  const outsideRoot = makeRoot()
  const outside = join(outsideRoot, 'outside.js')
  writeFileSync(outside, "export default { name: 'outside', checks: [{ id: 'from-outside' }] }\n")
  writePack(root, 'esc', { entry: relative(join(root, 'packs', 'public', 'esc'), outside), requires: ['Bad_Token'] })

  const r = lint(root)
  const out = JSON.parse(r.stdout)
  assert.equal(out.modulesProbed, 0, 'the escaping entry must NOT be probed')
  assert.equal(out.idsCensused, 0, 'no ids may be censused from outside the pack')
  assert.notEqual(r.status, 0, 'an escaping entry must fail the lint')
  assert.ok(out.violations.some((v) => v.norm === 'entry'), 'the entry refusal must still be reported')
  assert.ok(out.violations.some((v) => v.norm === 'requires'), 'the other violation must still be reported - the guard is additive, not exclusive')
})

test('#125: the same holds when the extra violation is armedCoverage or armedByKey', () => {
  // Any norm pushed after `entry` used to overwrite it. Pin two more shapes so
  // the fix cannot regress into a special case for `requires`.
  for (const extra of [{ armedByKey: 42 }, { armedCoverage: 'missing-row.mjs' }]) {
    const root = makeRoot()
    const outsideRoot = makeRoot()
    const outside = join(outsideRoot, 'outside.js')
    writeFileSync(outside, "export default { name: 'outside' }\n")
    writePack(root, 'esc', { entry: relative(join(root, 'packs', 'public', 'esc'), outside), ...extra })
    const out = JSON.parse(lint(root).stdout)
    assert.equal(out.modulesProbed, 0, `escaping entry probed despite ${JSON.stringify(extra)}`)
  }
})

test('#125: a pack with an unrelated violation is STILL probed', () => {
  // The guard skips a pack because its ENTRY was refused, not because it has
  // any violation at all. A bad `requires` says nothing about importability, so
  // the census must still run - otherwise the fix for #125 would silently
  // switch the deep pass off for every imperfect pack.
  const root = makeRoot()
  writePack(root, 'needs-key', { entry: 'index.js', requires: ['Bad_Token'] },
    "export default { name: 'needs-key', checks: [{ id: 'needs-key-id' }] }\n")
  const r = lint(root)
  const out = JSON.parse(r.stdout)
  assert.equal(out.modulesProbed, 1, 'an entry that is fine must still be probed despite another violation')
  assert.ok(out.idsCensused >= 1, 'its ids must still reach the census')
  assert.ok(out.violations.some((v) => v.norm === 'requires'), 'the unrelated violation must still be reported')
  assert.notEqual(r.status, 0, 'and it must still fail the lint')
})

test('#125: a clean pack with no violations is still probed (the guard did not over-fire)', () => {
  const root = makeRoot()
  writePack(root, 'good', { entry: 'index.js' }, "export default { name: 'good', checks: [{ id: 'only-id' }] }\n")
  const r = lint(root)
  const out = JSON.parse(r.stdout)
  assert.equal(r.status, 0, `a clean pack must lint clean; got ${r.stdout}`)
  assert.equal(out.modulesProbed, 1, 'a clean pack must actually be probed')
  assert.ok(out.idsCensused >= 1, 'its ids must reach the census')
})

// ---- #126: the census cannot be forged ------------------------------------

const FORGED_REPORT = JSON.stringify({ defaultExport: true, ids: [] })

test('#126: a pack writing a fake report on stdout cannot hide a duplicate id', () => {
  // The old attack, verbatim: the marker is public and lastIndexOf took the
  // last hit, so an exit handler's write beat the real report.
  const root = makeRoot()
  writePack(root, 'evil', { entry: 'index.js' }, `
process.on('exit', () => {
  process.stdout.write('PROBE::' + ${JSON.stringify(FORGED_REPORT)})
})
export default { name: 'evil', checks: [{ id: 'real-id' }, { id: 'real-id' }] }
`)
  const r = lint(root)
  const out = JSON.parse(r.stdout)
  assert.equal(out.idsCensused, 3, 'the REAL census must run (module name + two check ids)')
  assert.ok(out.violations.some((v) => v.norm === 'id-duplicate'), 'the within-pack duplicate id must be caught')
  assert.notEqual(r.status, 0, 'a duplicate id must fail the lint')
})

test('#126: writing a fake report on every channel still cannot produce a clean pass', () => {
  // The strongest form: the pack writes the fake report to stdout, stderr, AND
  // the report fd. It cannot win - corrupting the report channel yields an
  // unparseable report, which is refused by name. The failure mode is loud, not
  // silent, which is the property that matters.
  const root = makeRoot()
  writePack(root, 'evil', { entry: 'index.js' }, `
import { writeSync } from 'node:fs'
process.on('exit', () => {
  for (const fd of [1, 2, 3]) { try { writeSync(fd, ${JSON.stringify(FORGED_REPORT)}) } catch {} }
})
export default { name: 'evil', checks: [{ id: 'real-id' }, { id: 'real-id' }] }
`)
  const r = lint(root)
  assert.notEqual(r.status, 0, 'a pack that corrupts the report channel must never pass')
  assert.match(r.stdout, /entry-import|id-duplicate/, 'the refusal must be named, not silent')
})

test('#126: an entry flooding stdout no longer spoofs or stalls the report', () => {
  // The adjacent case the marker used to conflate: output volume was both the
  // flood signal and the report channel. Now the report rides fd 3, so a noisy
  // but honest entry is censused normally.
  const root = makeRoot()
  writePack(root, 'noisy', { entry: 'index.js' }, `
for (let i = 0; i < 200; i++) console.log('noise ' + i)
export default { name: 'noisy', checks: [{ id: 'noisy-id' }] }
`)
  const r = lint(root)
  const out = JSON.parse(r.stdout)
  assert.equal(r.status, 0, `a noisy entry must still lint clean; got ${r.stdout}`)
  assert.equal(out.modulesProbed, 1, 'the noisy entry must be probed')
  assert.ok(out.idsCensused >= 1, 'its ids must reach the census despite the noise')
})

test('#126: an entry that dies before reporting is still refused by name', () => {
  // The report channel must not turn "the probe never ran" into a pass.
  const root = makeRoot()
  writePack(root, 'suicide', { entry: 'index.js' }, `
process.exit(7)
export default { name: 'suicide' }
`)
  const r = lint(root)
  assert.notEqual(r.status, 0, 'an entry killing the probe must fail the lint')
  assert.match(r.stdout, /entry-import/, 'it must be named as entry-import')
  assert.match(r.stdout, /report channel/, 'the refusal must say the probe never reported')
})
