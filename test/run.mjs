// test/run.mjs - the lint contract: the good pack passes clean; the broken
// pack gets exactly the spec norms it violates. Deep mode (packstruct#2)
// adds load-level parity: entry imports, default export presence, and the
// id census - fixtures both ways, per the house rule "adding a rule = cases
// both sides".
import { lintPacks, deepLintPacks } from '../src/lint.mjs'
import { auditConformance } from '../src/audit.mjs'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const GOOD = 'test/fixtures/good/packs'
const BAD = 'test/fixtures/bad/packs'
const DEEP_GOOD = 'test/fixtures/deep/good/packs'
const DEEP_BAD = 'test/fixtures/deep/bad/packs'
const DEEP_FOREIGN = 'test/fixtures/deep/foreign/packs'
const LOCAL_GOOD = 'test/fixtures/local/good/packs'
const LOCAL_BAD = 'test/fixtures/local/bad/packs'

// --- manifest mode (unchanged contract) ---
const good = lintPacks(GOOD)
if (good.violations.length) { console.error('FAIL good pack should be clean:', good.violations); process.exit(1) }
const bad = lintPacks(BAD)
const norms = bad.violations.map(v => v.norm)
// Phase markers ship with the suite: on CI a hang used to be invisible
// (no partial logs while the step is running), so every phase prints its
// start marker and duration when done. Diagnostic, not decoration.
const t0 = Date.now()
const mark = (phase) => console.log(`[run] ${phase} (${Date.now() - t0}ms in)`)
mark('manifest mode')
const missing = ['schemaVersion', 'entry'].filter(n => !norms.includes(n))
if (missing.length) { console.error(`FAIL lint norms missing: ${missing}\ngot: ${JSON.stringify(bad.violations, null, 2)}`); process.exit(1) }
// The bad pack also declares an armedCoverage row that does not ship: the
// vacuous-green class (packstruct#27) is a violation, not a silent pass.
if (!norms.includes('armed-coverage')) { console.error(`FAIL bad pack should refuse a vacuous armedCoverage row\ngot: ${JSON.stringify(bad.violations, null, 2)}`); process.exit(1) }
// The good pack carries the v1.1 keys (implements, armedCoverage) and must
// stay clean with zero warnings - the additive rows cost a conforming host
// nothing.
if (good.warnings.length) { console.error('FAIL good pack should carry no warnings:', good.warnings); process.exit(1) }
mark('manifest mode: assert done')

// --- deep mode, good side: clean manifest AND clean deep probe ---
mark('deep good: start')
const deepGood = await deepLintPacks(DEEP_GOOD)
mark(`deep good: done (${deepGood.idsCensused} ids)`) // start marker precedes; the count lands here
mark('deep good: assert done')
if (deepGood.violations.length) {
  console.error('FAIL deep good fixture should be clean:', deepGood.violations); process.exit(1)
}
if (deepGood.modulesProbed !== 1 || deepGood.idsCensused !== 5) {
  // demo-scenario: module 'input-probe' + attacks 'noop-attack', 'noisy-chain'
  // + steps 'warm-up', 'strike' = 5 ids censused, 1 module probed.
  console.error(`FAIL deep good counts: probed=${deepGood.modulesProbed} ids=${deepGood.idsCensused}`); process.exit(1)
}

// --- deep mode, worker profile: a foreign entry is a warning, never an import ---
mark('deep foreign: start')
const deepForeign = await deepLintPacks(DEEP_FOREIGN)
mark(`deep foreign: done (${deepForeign.warnings.length} warning(s))`)
if (deepForeign.violations.length) {
  console.error('FAIL a worker profile entry must not be an entry-import violation:', deepForeign.violations); process.exit(1)
}
if (deepForeign.modulesProbed !== 0 || deepForeign.idsCensused !== 0) {
  console.error(`FAIL a foreign entry was probed: ${JSON.stringify(deepForeign)}`); process.exit(1)
}
if (!deepForeign.warnings.some(w => w.pack === 'pipe-python-worker' && w.norm === 'entry-foreign')) {
  console.error(`FAIL the deep pass must name the foreign entry as a warning: ${JSON.stringify(deepForeign.warnings)}`); process.exit(1)
}
mark('deep foreign: assert done')

// --- deep mode, bad side: exact norms expected, nothing more ---
mark('deep bad: start')
const deepBad = await deepLintPacks(DEEP_BAD)
mark(`deep bad: done (${deepBad.violations.length} violations)`)
mark('deep bad: assert done')
const deepNorms = new Set(deepBad.violations.map(v => v.norm))
for (const want of ['entry-default-export', 'id-collision', 'id-duplicate']) {
  if (!deepNorms.has(want)) {
    console.error(`FAIL deep norms missing: ${want}\ngot: ${JSON.stringify(deepBad.violations, null, 2)}`); process.exit(1)
  }
}
// duplicate-attack within a pack is also caught by the census (id-duplicate)
if (!deepNorms.has('id-duplicate')) {
  console.error(`FAIL deep norms missing: id-duplicate\ngot: ${JSON.stringify(deepBad.violations, null, 2)}`); process.exit(1)
}
// A MEMORY-profile pack's record ids are declared ids too (memstruct@1,
// profiles/memory.md). The census must walk `records[]` exactly like
// `attacks[]`: before the fix it did not, so these two packs were a vacuous
// green (no id-duplicate, no id-collision). DISCRIMINATING.
const memDup = deepBad.violations.find(v => v.pack === 'memstruct-dup' && v.norm === 'id-duplicate')
if (!memDup || !/records\[\]/.test(memDup.message)) {
  console.error(`FAIL memory records[] id-duplicate not censused (the SPEC section 7 gap):\n${JSON.stringify(deepBad.violations, null, 2)}`); process.exit(1)
}
if (!deepBad.violations.some(v => v.norm === 'id-collision' && /shared-record\.md/.test(v.message))) {
  console.error(`FAIL memory records[] cross-pack id-collision not censused:\n${JSON.stringify(deepBad.violations, null, 2)}`); process.exit(1)
}

// --- deep + --against (host-library census): clean library = 2 ids seeded,
// no collisions; colliding library = id-library-collision rows ---
mark('--against clean: start')
const libGood = await deepLintPacks(DEEP_GOOD, { against: 'test/fixtures/deep/library-good.mjs' })
mark('--against clean: done')
if (libGood.violations.length) {
  console.error('FAIL deep --against clean library should not violate:', libGood.violations); process.exit(1)
}
if (libGood.libraryIds !== 2) {
  console.error(`FAIL --against clean library seeded ${libGood.libraryIds} ids (want 2)`); process.exit(1)
}
const libBad = await deepLintPacks(DEEP_GOOD, { against: 'test/fixtures/deep/library-bad.mjs' })
if (!libBad.violations.some(v => v.norm === 'id-library-collision')) {
  console.error(`FAIL colliding library should yield id-library-collision:\n${JSON.stringify(libBad.violations, null, 2)}`); process.exit(1)
}

// --- packstruct#16: the local lane is opt-in. Default stays public-only
// (byte-compatible); --local surfaces the gitignored WIP lane's defects,
// each tagged lane:'local' so a CI consumer can tell the lanes apart.
// Fixtures both ways, per the house rule. ---
mark('local lane: start')
const localDefaultGood = lintPacks(LOCAL_GOOD)
if (localDefaultGood.violations.length) { console.error('FAIL local-good default should be clean:', localDefaultGood.violations); process.exit(1) }
const localDefaultBad = lintPacks(LOCAL_BAD)
if (localDefaultBad.violations.length) { console.error('FAIL the local lane is invisible by default (the public side is clean):', localDefaultBad.violations); process.exit(1) }
const localOnGood = lintPacks(LOCAL_GOOD, { local: true })
if (localOnGood.violations.length || localOnGood.localChecked !== 1) {
  console.error(`FAIL local-good --local should be clean and count 1 local pack: ${JSON.stringify(localOnGood)}`); process.exit(1)
}
const localOnBad = lintPacks(LOCAL_BAD, { local: true })
const localViol = localOnBad.violations.filter(v => v.lane === 'local')
if (localViol.length !== 1 || localViol[0].norm !== 'manifest-invalid' || localViol[0].pack !== 'wip-broken' || localOnBad.localChecked !== 1) {
  console.error(`FAIL local-bad --local should surface ONE lane-tagged manifest-invalid refusal:\n${JSON.stringify(localOnBad.violations, null, 2)}`); process.exit(1)
}
const deepLocalGood = await deepLintPacks(LOCAL_GOOD, { local: true })
if (deepLocalGood.violations.length || deepLocalGood.localChecked !== 1 || deepLocalGood.modulesProbed !== 2) {
  console.error(`FAIL deep --local good should probe both lanes cleanly: ${JSON.stringify(deepLocalGood)}`); process.exit(1)
}
mark('local lane: assert done')

// --- packstruct#13/#17/#18: the wrong-argument + unknown-flag lanes. The
// natural first-time gestures (the public/ dir itself, one pack dir, the
// repo root) answer with a `usage` hint naming the fix - never the
// doubled-segment directory-contract nonsense that blamed the hypothetical
// packs under the arg. A typo'd mode flag refuses with exit 2 instead of
// silently running the wrong mode. ---
mark('usage lanes: start')
const cli = (args) => spawnSync(process.execPath, ['bin/cli.mjs', ...args], { encoding: 'utf8' })
// --- the wire carries a foreign entry as a warning, and exit stays 0 ---
mark('foreign wire: start')
const foreignWire = cli(['lint', DEEP_FOREIGN, '--deep', '--json'])
const foreignJson = JSON.parse(foreignWire.stdout)
if (foreignWire.status !== 0 || foreignJson.modulesProbed !== 0 || foreignJson.violations.length !== 0 || !foreignJson.warnings.some(w => w.norm === 'entry-foreign')) {
  console.error(`FAIL a foreign entry on the wire must be one warning, exit 0, no probe:\n${foreignWire.stdout}`); process.exit(1)
}
mark('foreign wire: assert done')
const hintCases = [
  { args: ['lint', 'packs/public'], want: /public\/ directory itself/ },
  { args: ['lint', `${GOOD}/public/demo-pack`], want: /single pack/ },
  { args: ['lint', `${GOOD}/public/demo-pack/entry.mjs`], want: /is a file/ },
  { args: ['lint', '.'], want: /repo root/ },
]
for (const c of hintCases) {
  const r = cli(c.args)
  if (r.status !== 1 || !r.stdout.includes('[usage]') || !c.want.test(r.stdout)) {
    console.error(`FAIL usage hint for '${c.args.join(' ')}': exit ${r.status}\n${r.stdout}${r.stderr}`); process.exit(1)
  }
}
const unknownFlag = cli(['lint', GOOD, '--jso'])
if (unknownFlag.status !== 2 || !/unknown flag "--jso"/.test(unknownFlag.stderr)) {
  console.error(`FAIL unknown flag should exit 2 naming it: exit ${unknownFlag.status}\n${unknownFlag.stderr}`); process.exit(1)
}
const unknownAuditFlag = cli(['audit-conformance', '--loader', 'true {packs}', '--jso'])
if (unknownAuditFlag.status !== 2) { console.error(`FAIL unknown audit flag should exit 2: got ${unknownAuditFlag.status}`); process.exit(1) }
mark('usage lanes: assert done')

// --- wire-level --local JSON (additive key, lane-tagged rows) ---
const wireLocalDefault = cli(['lint', LOCAL_BAD, '--json'])
const localDefaultJson = JSON.parse(wireLocalDefault.stdout)
if (wireLocalDefault.status !== 0 || localDefaultJson.localChecked !== 0 || localDefaultJson.violations.some(v => v.lane)) {
  console.error(`FAIL wire --local default should stay public-only, exit 0:\n${wireLocalDefault.stdout}`); process.exit(1)
}
const wireLocal = cli(['lint', LOCAL_BAD, '--local', '--json'])
const localJson = JSON.parse(wireLocal.stdout)
if (wireLocal.status !== 1 || localJson.localChecked !== 1 || !localJson.violations.some(v => v.lane === 'local')) {
  console.error(`FAIL wire --local should exit 1 with a lane-tagged local row:\n${wireLocal.stdout}`); process.exit(1)
}

// --- audit-conformance (M2, SPEC section 7): the bundled verdict-claiming
// cases against the loader, tested both ways per the house rule. Our own
// CLI stands in as the conforming loader (dogfood); a loader that accepts
// everything and one that refuses (and names) nothing must both fail the
// audit loudly.
mark('edge probe isolation: start')
const conformingLoader = `${process.execPath} bin/cli.mjs lint {packs}`
const auditGood = await auditConformance({ loader: `${process.execPath} test/fixtures/audit/loader-ok.mjs {packs}` })
if (auditGood.caseCount !== 10 || auditGood.honored !== 10 || auditGood.violations.length) {
  console.error(`FAIL audit-conformance: our own loader should honor all 10 bundled cases\ngot: honored=${auditGood.honored}/${auditGood.caseCount}\n${JSON.stringify(auditGood.violations, null, 2)}`)
  process.exit(1)
}
const auditAllAccept = await auditConformance({ loader: `${process.execPath} test/fixtures/audit/loader-always-ok.mjs {packs}` })
if (auditAllAccept.honored !== 3 || auditAllAccept.violations.length !== 7) {
  console.error(`FAIL audit-conformance accept-all loader should honor only the 3 accept cases (clean + env-claims + requires-claims) and fail 7 refuse-cases: honored=${auditAllAccept.honored} violations=${auditAllAccept.violations.length}\n${JSON.stringify(auditAllAccept.violations, null, 2)}`)
  process.exit(1)
}
const auditNoName = await auditConformance({ loader: `${process.execPath} test/fixtures/audit/loader-no-name.mjs {packs}` })
if (auditNoName.honored !== 0 || auditNoName.violations.length !== 10) {
  console.error(`FAIL audit-conformance silent-refuser should fail all 10 (refusals must NAME the pack): honored=${auditNoName.honored}\n${JSON.stringify(auditNoName.violations, null, 2)}`)
  process.exit(1)
}

// --- packstruct#71: the env-claims leg. The bundled env-claims case proves a
// conforming loader does not REFUSE the spec-allowed `env` block (covered by
// the default audit above); `--claims` goes further and requires the loader
// to ECHO the declared claims, so a loader that silently ignores `env` is
// named instead of passing quietly. Both directions, per the house rule. ---
const claimsLoader = `${process.execPath} test/fixtures/audit/loader-claims.mjs {packs}`
const auditClaimsGood = await auditConformance({ loader: claimsLoader, claims: true })
if (auditClaimsGood.caseCount !== 10 || auditClaimsGood.honored !== 10 || auditClaimsGood.violations.length) {
  console.error(`FAIL audit-conformance --claims: an env-echoing loader should honor all 10 cases\ngot: honored=${auditClaimsGood.honored}/${auditClaimsGood.caseCount}\n${JSON.stringify(auditClaimsGood.violations, null, 2)}`)
  process.exit(1)
}
// The default leg still passes for the same loader (the echo is simply not
// required without --claims) - so the two legs are independent.
const auditClaimsDefault = await auditConformance({ loader: claimsLoader })
if (auditClaimsDefault.honored !== 10) {
  console.error(`FAIL audit-conformance default leg should still honor the env-echoing loader 10/10: honored=${auditClaimsDefault.honored}\n${JSON.stringify(auditClaimsDefault.violations, null, 2)}`)
  process.exit(1)
}
// The teeth: an accept-everything loader passes the default audit's accept
// cases but FAILS --claims on env-claims ("accepted but did not echo").
const auditClaimsSilent = await auditConformance({ loader: `${process.execPath} test/fixtures/audit/loader-always-ok.mjs {packs}`, claims: true })
const silentEnv = auditClaimsSilent.violations.find(v => v.pack === 'env-claims')
if (!(silentEnv && /did not echo/.test(silentEnv.message))) {
  console.error(`FAIL audit-conformance --claims must name a loader that silently ignores env:\n${JSON.stringify(auditClaimsSilent.violations, null, 2)}`)
  process.exit(1)
}
// A loader that REFUSES the env block is named as the spec'd-key refusal.
const auditClaimsRefuse = await auditConformance({ loader: `${process.execPath} test/fixtures/audit/loader-no-name.mjs {packs}`, claims: true })
const refuseEnv = auditClaimsRefuse.violations.find(v => v.pack === 'env-claims')
if (!(refuseEnv && /spec-allowed `env` block/.test(refuseEnv.message))) {
  console.error(`FAIL audit-conformance --claims must name a loader that refuses the env block:\n${JSON.stringify(auditClaimsRefuse.violations, null, 2)}`)
  process.exit(1)
}

// --- SPEC v1.3.0: the requires-claims leg. The bundled requires-claims case
// proves a conforming loader does not REFUSE a pack that declares the
// host-owned `requires` relevance key. An accept-everything loader honors it
// (it is an accept case), but a loader that refuses it is named as the
// spec'd-key refusal. The SKIP behavior itself is host-owned and graded by
// the host's own suite (crashtest's test/pack-relevance.test.js). ---
const auditRequiresRefuse = await auditConformance({ loader: `${process.execPath} test/fixtures/audit/loader-no-name.mjs {packs}` })
const refuseRequires = auditRequiresRefuse.violations.find(v => v.pack === 'requires-claims')
if (!(refuseRequires && /requires-claims/.test(refuseRequires.pack))) {
  console.error(`FAIL audit-conformance must name a loader that refuses the spec-allowed requires key:\n${JSON.stringify(auditRequiresRefuse.violations, null, 2)}`)
  process.exit(1)
}
// The conforming loader (our own CLI) must ACCEPT the requires-claims bundle:
// a pack carrying the spec'd key is never a refusal.
if (!auditGood.violations.every(v => v.pack !== 'requires-claims')) {
  console.error(`FAIL the conforming loader must accept the requires-claims bundle:\n${JSON.stringify(auditGood.violations, null, 2)}`)
  process.exit(1)
}


// --- QC edge/vuln pass: the probe crash classes. Pack code must never
// drive the linter's own process - a top-level exit() hijacked the wire
// exit (deep used to die with the ENTRY's code, output-less) and a
// spin-lock entry hung the CLI forever. Child isolation + timeout must
// turn both into honest entry-import refusals with the 0/1 contract. ---
const edgeKill = await deepLintPacks('test/fixtures/edge/exit/packs')
if (!(edgeKill.violations.length === 1 && edgeKill.violations[0].norm === 'entry-import' && edgeKill.violations[0].message.includes('terminated the probe process'))) {
  console.error(`FAIL edge exit-hijack should be ONE honest entry-import refusal:\n${JSON.stringify(edgeKill.violations, null, 2)}`)
  process.exit(1)
}
const edgeKillWire = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', 'test/fixtures/edge/exit/packs', '--deep', '--json'], { encoding: 'utf8' })
if (edgeKillWire.status !== 1) {
  console.error(`FAIL edge exit-hijack wire exit must be 1 (the CLI's own contract, never the ENTRY's exit code 7): got ${edgeKillWire.status}\n${edgeKillWire.stdout}${edgeKillWire.stderr}`)
  process.exit(1)
}
const edgeSpin = await deepLintPacks('test/fixtures/edge/spin/packs', { probeTimeoutMs: 800 })
if (!(edgeSpin.violations.length === 1 && edgeSpin.violations[0].norm === 'entry-import' && edgeSpin.violations[0].message.includes('timeout'))) {
  console.error(`FAIL edge spin-lock should be one entry-import timeout refusal:\n${JSON.stringify(edgeSpin.violations, null, 2)}`)
  process.exit(1)
}

// --- QC vuln pass: the audit loader caps. A HOST loader is arbitrary code
// in its own shell, so the audit caps what can surprise it: output past
// the 1MB spawn buffer and a hung loader are BOTH honest no-verdict
// outcomes (a refusal is instant - hangs and floods are neither accept
// nor refuse). The invariant asserted is that the loader graded nothing:
// every row must be killed and unobservable, by cap OR by timeout. Which
// mechanism fires is platform-dependent (node 22 flushes a sync flood
// straight to the pipe; node 20 queues it in the child until killed - so
// CI trips the timeout floor while local tripped the cap), and grading
// the mechanism would flake by runner, not by contract. The machine-
// specific path lives in runCapped; the contract lives here. ---
const auditFlood = await auditConformance({ loader: `${process.execPath} test/fixtures/audit/loader-flood.mjs {packs}`, auditTimeoutMs: 5000 })
const floodUnobservable = v => v.message.includes('audit buffer') || v.message.includes('audit timeout')
if (!(auditFlood.violations.length === 10 && auditFlood.violations.every(floodUnobservable) && auditFlood.violations.some(v => v.message.includes('audit buffer') || v.message.includes('audit timeout')))) {
  console.error(`FAIL audit flood loader must grade nothing on all 10 cases (cap or timeout, both honest):\n${JSON.stringify(auditFlood.violations, null, 2)}`)
  process.exit(1)
}
const auditHung = await auditConformance({ loader: "sleep 9999 # {packs}", auditTimeoutMs: 400 })
if (!(auditHung.violations.length === 10 && auditHung.violations.every(v => v.message.includes('audit timeout')))) {
  console.error(`FAIL audit hung loader should fail all 10 cases with the timeout named:\n${JSON.stringify(auditHung.violations, null, 2)}`)
  process.exit(1)
}

// --- wire-level checks (the honest bin invocation, as docs/CI write it) ---
const wire = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', GOOD, '--json'], { encoding: 'utf8' })
if (wire.status !== 0 || JSON.parse(wire.stdout).violations.length !== 0) {
  console.error(`FAIL wire-level lint subcommand: exit ${wire.status}\n${wire.stdout}\n${wire.stderr}`)
  process.exit(1)
}
const wireDeep = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', DEEP_GOOD, '--deep', '--json'], { encoding: 'utf8' })
let deepJson
try { deepJson = JSON.parse(wireDeep.stdout) } catch { deepJson = null }
if (wireDeep.status !== 0 || !deepJson || deepJson.mode !== 'deep' || deepJson.violations.length !== 0) {
  console.error(`FAIL wire-level --deep: exit ${wireDeep.status}\n${wireDeep.stdout}\n${wireDeep.stderr}`)
  process.exit(1)
}
const wireDeepBad = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', DEEP_BAD, '--deep', '--json'], { encoding: 'utf8' })
if (wireDeepBad.status === 0) {
  console.error(`FAIL deep bad fixture should exit 1 on the wire (got 0):\n${wireDeepBad.stdout}`)
  process.exit(1)
}

const wireAgainst = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', DEEP_GOOD, '--deep', '--against', 'test/fixtures/deep/library-good.mjs', '--json'], { encoding: 'utf8' })
const againstJson = JSON.parse(wireAgainst.stdout)
if (wireAgainst.status !== 0 || againstJson.libraryIds !== 2) {
  console.error(`FAIL wire-level --against: exit ${wireAgainst.status}\n${wireAgainst.stdout}\n${wireAgainst.stderr}`)
  process.exit(1)
}

// --- wire-level audit-conformance: honored run + the usage gate ---
const wireAudit = spawnSync(process.execPath, ['bin/cli.mjs', 'audit-conformance', '--loader', conformingLoader, '--json'], { encoding: 'utf8' })
let auditJson
try { auditJson = JSON.parse(wireAudit.stdout) } catch { auditJson = null }
if (wireAudit.status !== 0 || !auditJson || auditJson.mode !== 'audit' || auditJson.honored !== auditJson.cases || auditJson.violations.length !== 0) {
  console.error(`FAIL wire-level audit-conformance: exit ${wireAudit.status}\n${wireAudit.stdout}\n${wireAudit.stderr}`)
  process.exit(1)
}
mark('wire-level audit: start')
const wireAuditUsage = spawnSync(process.execPath, ['bin/cli.mjs', 'audit-conformance'], { encoding: 'utf8', timeout: 60000 })
mark('wire-level audit: done')
if (wireAuditUsage.status !== 2) {
  console.error(`FAIL audit-conformance without --loader should exit 2 (got ${wireAuditUsage.status})\n${wireAuditUsage.stderr}`)
  process.exit(1)
}

// --- packstruct#24: `new` scaffolds a pack the lint accepts clean the
// moment it lands (the trampoline before the nets), and refuses the two
// author mistakes by name without writing anything. ---
mark('new scaffold: start')
const newRoot = mkdtempSync(join(tmpdir(), 'packstruct-new-'))
mkdirSync(join(newRoot, 'packs', 'public'), { recursive: true })
const newRun = spawnSync(process.execPath, ['bin/cli.mjs', 'new', 'scaffold-pack', '--dir', join(newRoot, 'packs'), '--json'], { encoding: 'utf8', cwd: process.cwd() })
const newJson = JSON.parse(newRun.stdout)
if (newRun.status !== 0 || newJson.violations.length || newJson.files.length !== 2) {
  console.error(`FAIL new should scaffold clean: exit ${newRun.status}\n${newRun.stdout}${newRun.stderr}`); process.exit(1)
}
// The generated skeleton is just another manifest: the lint must pass it
// clean, deep included (its stub exports a default with no colliding ids).
const newLint = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', join(newRoot, 'packs'), '--deep', '--json'], { encoding: 'utf8' })
if (newLint.status !== 0 || JSON.parse(newLint.stdout).violations.length !== 0) {
  console.error(`FAIL the scaffolded pack should lint clean (deep): exit ${newLint.status}\n${newLint.stdout}${newLint.stderr}`); process.exit(1)
}
// Refusals by name, non-destructive: bad name, then the occupied target.
const newBadName = spawnSync(process.execPath, ['bin/cli.mjs', 'new', 'BadName', '--dir', join(newRoot, 'packs'), '--json'], { encoding: 'utf8' })
if (newBadName.status !== 1 || JSON.parse(newBadName.stdout).violations[0].norm !== 'name-kebab-case') {
  console.error(`FAIL new should refuse a bad name by name: exit ${newBadName.status}\n${newBadName.stdout}`); process.exit(1)
}
const newOccupied = spawnSync(process.execPath, ['bin/cli.mjs', 'new', 'scaffold-pack', '--dir', join(newRoot, 'packs'), '--json'], { encoding: 'utf8' })
if (newOccupied.status !== 1 || JSON.parse(newOccupied.stdout).violations[0].norm !== 'pack-exists') {
  console.error(`FAIL new should refuse to clobber an occupied target: exit ${newOccupied.status}\n${newOccupied.stdout}`); process.exit(1)
}
const newNoName = spawnSync(process.execPath, ['bin/cli.mjs', 'new'], { encoding: 'utf8' })
if (newNoName.status !== 2) { console.error(`FAIL new with no name should exit 2 (usage): got ${newNoName.status}`); process.exit(1) }
rmSync(newRoot, { recursive: true, force: true })
mark('new scaffold: assert done')

// --- packstruct#40: version truth. package.json is the SINGLE version
// source; every living surface that names the CURRENT version must derive
// from it or the release moves them by hand and one copy lags (the
// release-day stale-README class). Dated era rows (CHANGELOG sections,
// freeze posts) and range pins (^1.0.0) are LAWFUL and stay out of scope.
mark('version truth: start')
const rootPkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const webPkg = JSON.parse(readFileSync(new URL('../web/package.json', import.meta.url), 'utf8'))
const versionTruth = [
  { surface: 'web/package.json', got: webPkg.version },
  { surface: 'web/VERSION', got: readFileSync(new URL('../web/VERSION', import.meta.url), 'utf8').trim() },
  { surface: 'README.md title', got: (readFileSync(new URL('../README.md', import.meta.url), 'utf8').match(/^# packstruct (\d+\.\d+\.\d+)/m) ?? [])[1] },
  { surface: 'docs/index.md npm line', got: (readFileSync(new URL('../docs/index.md', import.meta.url), 'utf8').match(/packstruct@(\d+\.\d+\.\d+)/) ?? [])[1] },
]
for (const { surface, got } of versionTruth) {
  if (got !== rootPkg.version) {
    console.error(`FAIL version truth: ${surface} carries ${JSON.stringify(got)}, root package.json is ${rootPkg.version} - move them in the same commit or drop the number`); process.exit(1)
  }
}
mark('version truth: assert done')

// --- packstruct#27 assist: the armed-coverage declaration. A pack may
// declare `armedCoverage` (a relative path to its armed e2e row); the lint
// CONFIRMS the file ships - a declaration naming a missing file is the
// vacuous-green class made loud, and it never runs the row. ---
mark('armed-coverage: start')
const armRoot = mkdtempSync(join(tmpdir(), 'packstruct-arm-'))
const armPack = join(armRoot, 'packs', 'public', 'arm-pack')
mkdirSync(armPack, { recursive: true })
writeFileSync(join(armPack, 'pack.json'), JSON.stringify({ schemaVersion: 1, name: 'arm-pack', description: 'armed-coverage fixture', version: '0.1.0', entry: 'index.js', armedCoverage: 'test/armed.e2e.mjs' }))
writeFileSync(join(armPack, 'index.js'), 'export default { name: "arm-pack" }\n')
const armMissing = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', join(armRoot, 'packs'), '--json'], { encoding: 'utf8' })
const armMissingJson = JSON.parse(armMissing.stdout)
if (armMissing.status !== 1 || !armMissingJson.violations.some(v => v.norm === 'armed-coverage')) {
  console.error(`FAIL armedCoverage naming a missing file should refuse (armed-coverage):\n${armMissing.stdout}`); process.exit(1)
}
mkdirSync(join(armPack, 'test'), { recursive: true })
writeFileSync(join(armPack, 'test', 'armed.e2e.mjs'), 'export default {}\n')
const armOk = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', join(armRoot, 'packs'), '--json'], { encoding: 'utf8' })
if (armOk.status !== 0 || JSON.parse(armOk.stdout).violations.length !== 0) {
  console.error(`FAIL armedCoverage naming a shipped file should pass:\n${armOk.stdout}`); process.exit(1)
}
// The implements warning: a non-conforming shape warns, never refuses.
const implRoot = mkdtempSync(join(tmpdir(), 'packstruct-impl-'))
const implPack = join(implRoot, 'packs', 'public', 'impl-pack')
mkdirSync(implPack, { recursive: true })
writeFileSync(join(implPack, 'pack.json'), JSON.stringify({ schemaVersion: 1, name: 'impl-pack', description: 'implements fixture', version: '0.1.0', entry: 'index.js', implements: 'packstruct' }))
writeFileSync(join(implPack, 'index.js'), 'export default { name: "impl-pack" }\n')
const implRun = spawnSync(process.execPath, ['bin/cli.mjs', 'lint', join(implRoot, 'packs'), '--json'], { encoding: 'utf8' })
const implJson = JSON.parse(implRun.stdout)
if (implRun.status !== 0 || implJson.violations.length !== 0 || !implJson.warnings.some(w => w.norm === 'implements')) {
  console.error(`FAIL a malformed implements should WARN, never refuse (exit 0, warnings[]):\n${implRun.stdout}`); process.exit(1)
}
rmSync(armRoot, { recursive: true, force: true })
rmSync(implRoot, { recursive: true, force: true })
mark('armed-coverage: assert done')

// --- entry containment (the substring-proxy bug, found in the cruise). The
// old check was `entry.includes('..')`: it false-refused a legitimate
// filename like `a..b.js`, yet PASSED an absolute path (`/index.js`) - node's
// `join` re-rooted it inside the pack, so shallow said clean while the deep
// probe's `resolve` refused. Same manifest, two verdicts. Containment now
// refuses absolute/dot escapes on BOTH passes and accepts honest filenames. ---
mark('entry containment: start')
const contRoot = mkdtempSync(join(tmpdir(), 'packstruct-cont-'))
const contPack = join(contRoot, 'packs', 'public', 'cont-pack')
mkdirSync(contPack, { recursive: true })
writeFileSync(join(contPack, 'a..b.js'), 'export default { name: "cont-pack" }\n')
writeFileSync(join(contPack, 'index.js'), 'export default { name: "cont-pack" }\n')
const contRun = (entry, deep) => {
  writeFileSync(join(contPack, 'pack.json'), JSON.stringify({ schemaVersion: 1, name: 'cont-pack', description: 'entry containment fixture', version: '0.1.0', entry }))
  return spawnSync(process.execPath, ['bin/cli.mjs', 'lint', join(contRoot, 'packs'), ...(deep ? ['--deep'] : []), '--json'], { encoding: 'utf8' })
}
// Absolute path (even one resolving inside the pack) refuses on both passes.
for (const entry of ['/index.js', '/etc/passwd', '.']) {
  for (const deep of [false, true]) {
    const r = contRun(entry, deep)
    const j = JSON.parse(r.stdout)
    if (r.status !== 1 || !j.violations.some(v => v.norm === 'entry')) {
      console.error(`FAIL entry "${entry}" (${deep ? 'deep' : 'shallow'}) must refuse as entry:\n${r.stdout}`); process.exit(1)
    }
  }
}
// A legitimate `..`-bearing filename is NOT an escape - the false positive.
for (const entry of ['a..b.js', './index.js']) {
  const r = contRun(entry, false)
  if (r.status !== 0 || JSON.parse(r.stdout).violations.length !== 0) {
    console.error(`FAIL entry "${entry}" is a legitimate in-pack path and must pass:\n${r.stdout}`); process.exit(1)
  }
}
// An entry that is a DIRECTORY is not an ES module (SPEC section 3): it must
// refuse on both passes, not just deep.
mkdirSync(join(contPack, 'dir.js'), { recursive: true })
for (const deep of [false, true]) {
  const r = contRun('dir.js', deep)
  if (r.status !== 1 || !JSON.parse(r.stdout).violations.some(v => v.norm === 'entry')) {
    console.error(`FAIL a directory entry (${deep ? 'deep' : 'shallow'}) must refuse as entry:\n${r.stdout}`); process.exit(1)
  }
}
// A symlink entry whose target escapes the pack: the manifest path is
// lexically contained, the physical target is not. Must refuse on BOTH
// passes (a lexical-only check passes it silently - the worst outcome).
const outsideFile = join(contRoot, 'outside.js')
writeFileSync(outsideFile, 'export default { name: "outside", attacks: [] }\n')
symlinkSync(outsideFile, join(contPack, 'link.js'))
for (const deep of [false, true]) {
  const r = contRun('link.js', deep)
  if (r.status !== 1 || !JSON.parse(r.stdout).violations.some(v => v.norm === 'entry')) {
    console.error(`FAIL a symlink entry escaping the pack (${deep ? 'deep' : 'shallow'}) must refuse as entry:\n${r.stdout}`); process.exit(1)
  }
}
// ...but a symlink whose target stays INSIDE the pack is legitimate and
// must stay clean (the physical check must not false-refuse honest links).
symlinkSync(join(contPack, 'index.js'), join(contPack, 'link-inside.js'))
for (const deep of [false, true]) {
  const r = contRun('link-inside.js', deep)
  if (r.status !== 0 || JSON.parse(r.stdout).violations.length !== 0) {
    console.error(`FAIL an in-pack symlink entry (${deep ? 'deep' : 'shallow'}) must stay clean:\n${r.stdout}`); process.exit(1)
  }
}
rmSync(contRoot, { recursive: true, force: true })
mark('entry containment: assert done')

console.log(`packstruct self-test: good pack clean, bad pack caught (${bad.violations.length} violations), wire subcommand OK, deep pass/bad both ways (${deepGood.idsCensused} ids censused good-side, ${deepBad.violations.length} deep violations bad-side), --against both ways (${libGood.libraryIds} seeded clean, ${libBad.violations.filter(v => v.norm === 'id-library-collision').length} library collisions), local lane (${localOnGood.localChecked} opt-in pack clean, ${localViol.length} lane-tagged refusal both ways), usage lanes (${hintCases.length} wrong-arg hints, unknown flag exit 2), audit-conformance both ways (${auditGood.honored}/${auditGood.caseCount} honored by our own loader, accept-all loader ${auditAllAccept.violations.length} audit failures, silent refuser ${auditNoName.violations.length}), edge probe isolation (exit-hijack and spin-lock refuse honestly, wire exit 1), audit caps (output flood ${auditFlood.violations.length}/10, hung loader ${auditHung.violations.length}/10), new scaffold (lint-clean by construction, refusals named both ways), version truth (${versionTruth.length} living surfaces == ${rootPkg.version}), armed-coverage + implements warning both ways - PASS`)
