#!/usr/bin/env node
// bin/cli.mjs - the packstruct CLI, zero dependencies.
//
//   packstruct lint <packs-dir> [<packs-dir> ...] [--json] [--deep] [--local] [--workspaces] [--against <path>]
//   packstruct audit-conformance [<repo-dir>] --loader "<cmd> {packs}" [--json] [--claims]
//
// The lint subcommand token is stripped when present, and a bare
// `packstruct <dir>` keeps working (the dir positionally implies lint; a
// target dir genuinely named 'lint' must not break the parser either way).
//
// lint --deep (packstruct#2): after the manifest pass, probes each declared
// entry in a DISPOSABLE CHILD PROCESS (pack code runs nowhere near the
// linter's own process or exit code - the QC finding: a top-level exit()
// used to hijack the wire exit and a spin-lock entry hung the CLI), checks
// the default export exists, and censuses ids (module/attack/check/step
// names across the corpus) - mirrors the engine's shared-`seen` collision
// refusal (crashtest fc93ca6 src/packs/loader.js :389-391) at author time.
// Probe only: host contract shapes stay host-owned (SPEC section 3).
// Probing runs the entry's top-level code - in the child's domain, not
// the linter's; a 5s probe timeout makes stalls honest refusals.
//
// lint --against <file-or-dir> (packstruct#2, requires --deep): seed the
// census with the HOST LIBRARY ids so pack-vs-library collisions refuse at
// author time (`id-library-collision`). Accepts a JSON file or an ESM
// module / directory of modules whose default exports carry ids (any house
// profile shape, generically probed).
//
// audit-conformance (M2, SPEC section 7): materializes the bundled
// verdict-claiming fixture cases into scratch roots and runs the HOST's own
// loader command over each. A conforming loader accepts the clean case
// (exit 0) and refuses every violation case with a non-zero exit that NAMES
// the offending pack (SPEC section 5, identity match - the host may word
// its refusal however it likes). Exit contract: 0 all cases honored,
// 1 any case failed, 2 usage error - same ladder as lint.
import { lintPacks, deepLintPacks } from '../src/lint.mjs'
import { auditConformance } from '../src/audit.mjs'
import { newPack } from '../src/new.mjs'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

let args = process.argv.slice(2)
// The version truth is package.json (the family rule): the publish lane's
// verify job probes the INSTALLED bin with --version, so the answer must
// come from the packaged tree, never a hardcoded literal that can drift.
if (args[0] === '--version') {
  console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version)
  process.exit(0)
}
const verb = args[0] === 'audit-conformance' ? 'audit-conformance'
  : args[0] === 'new' ? 'new'
  : 'lint'
if (args[0] === 'lint' || verb === 'audit-conformance' || verb === 'new') args = args.slice(1)

const exitUsage = (msg, usage) => {
  if (msg) console.error(msg)
  console.error(`Usage: ${usage}`)
  process.exit(2)
}

// Usage strings, one per verb (the usage ladder's exit 2 surface).
const USAGE_LINT = 'packstruct lint <packs-dir> [<packs-dir> ...] [--json] [--deep] [--local] [--workspaces] [--against <library-path>]'
const USAGE_AUDIT = 'packstruct audit-conformance [<repo-dir>] --loader "<cmd> {packs}" [--json] [--claims]'
const USAGE_NEW = 'packstruct new <pack-name> [--dir <packs-root>] [--json]'

// Unknown-flag rejection (packstruct#18): a typo'd mode flag used to be
// silently ignored, so `--jso` ran text mode and `--dep` ran shallow - the
// wrong mode with no signal, the exact misfire class the tool exists to
// kill. Every leading-dash token must now be a recognized flag or the run
// refuses with the usage ladder's exit 2.
const rejectUnknownFlag = (a, have, usage) => exitUsage(`unknown flag "${a}" (have: ${have})`, usage)

// new (packstruct#24): generate a conforming pack skeleton at author time.
// The cheapest break class - a new author guessing the field list - dies
// even earlier if the starting point is generated correct. Refusals are
// the net; `new` is the trampoline. Its output is just another manifest
// the lint grades, so the lint stays the one truth.
if (verb === 'new') {
  let dir
  const dirIdx = args.indexOf('--dir')
  if (dirIdx !== -1) {
    dir = args[dirIdx + 1]
    if (dir === undefined || dir.startsWith('-')) exitUsage('--dir needs a value (the packs root to write into)', USAGE_NEW)
  }
  const positional = []
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--dir') { i++; continue }
    if (a === '--json') continue
    if (a.startsWith('-')) rejectUnknownFlag(a, '--dir <packs-root>, --json', USAGE_NEW)
    positional.push(a)
  }
  const name = positional[0]
  if (!name) exitUsage(undefined, USAGE_NEW)
  if (positional.length > 1) exitUsage(`new takes one pack name (got ${positional.length})`, USAGE_NEW)
  const r = newPack(name, { dir })
  const json = args.includes('--json')
  if (json) {
    console.log(JSON.stringify({ schema: 1, mode: 'new', name, dir: r.dir, packDir: r.packDir, files: r.files, violations: r.violations }, null, 2))
  } else {
    if (r.violations.length) {
      for (const v of r.violations) console.error(`  REFUSED [${v.norm}]: ${v.message}`)
    } else {
      console.log(`packstruct new: created ${r.packDir}`)
      for (const f of r.files) console.log(`  created ${f}`)
      console.log(`  next: packstruct lint ${r.dir}`)
    }
  }
  process.exit(r.violations.length ? 1 : 0)
}

if (verb === 'audit-conformance') {
  const loaderIdx = args.indexOf('--loader')
  let loader
  if (loaderIdx !== -1) {
    loader = args[loaderIdx + 1]
    if (loader === undefined || loader.startsWith('-')) {
      exitUsage('--loader needs a value: --loader "<cmd> {packs}"', USAGE_AUDIT)
    }
  }
  const positional = []
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--loader') { i++; continue }
    if (a === '--json' || a === '--claims') continue
    if (a.startsWith('-')) rejectUnknownFlag(a, '--loader <cmd>, --json, --claims', USAGE_AUDIT)
    positional.push(a)
  }
  if (loader === undefined) {
    exitUsage(undefined, USAGE_AUDIT)
  }
  const repo = positional[0] ?? '.'
  const json = args.includes('--json')
  const claims = args.includes('--claims')
  const r = await auditConformance({ loader, repo, json, claims })
  if (json) {
    console.log(JSON.stringify({ schema: 1, mode: 'audit', repo, claims, cases: r.caseCount, honored: r.honored, violations: r.violations }, null, 2))
  } else {
    console.log(`packstruct audit-conformance${claims ? ' --claims' : ''}: ${r.honored}/${r.caseCount} case(s) honored by the loader over ${repo}`)
    for (const v of r.violations) console.log(`  AUDIT ${v.pack} [${v.norm}]: ${v.message}`)
  }
  process.exit(r.violations.length ? 1 : 0)
}

// --- lint verb ---
// A monorepo names several packs roots (the tree's own `packs/` plus every
// workspace's). lint takes all of them in one run so the verdict covers the
// tree: before packstruct#153 the parser kept only dirArgs[0] and the rest
// were dropped, which reported a clean pass over roots it never read.
const workspacePackRoots = (cwd) => {
  const pkgPath = join(cwd, 'package.json')
  let pkg
  try {
    pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  } catch {
    exitUsage(`--workspaces needs a readable package.json in ${cwd}`, USAGE_LINT)
  }
  const declared = Array.isArray(pkg.workspaces) ? pkg.workspaces : pkg.workspaces?.packages
  if (!Array.isArray(declared) || declared.length === 0) {
    exitUsage('package.json declares no workspaces: --workspaces has nothing to expand', USAGE_LINT)
  }
  const roots = []
  const add = (dir) => {
    const packsDir = join(resolve(cwd, dir), 'packs')
    if (existsSync(packsDir) && !roots.includes(packsDir)) roots.push(packsDir)
  }
  add('.')
  for (const pattern of declared) {
    if (!pattern.endsWith('/*')) {
      add(pattern)
      continue
    }
    const base = pattern.slice(0, -2)
    let entries = []
    try {
      entries = readdirSync(resolve(cwd, base), { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) if (entry.isDirectory()) add(join(base, entry.name))
  }
  if (roots.length === 0) {
    exitUsage(`--workspaces found no packs/ root in ${cwd} or ${declared.join(', ')}`, USAGE_LINT)
  }
  return roots
}

const againstIdx = args.indexOf('--against')
let against
if (againstIdx !== -1) {
  against = args[againstIdx + 1]
  if (against === undefined || against.startsWith('-')) {
    exitUsage(undefined, USAGE_LINT)
  }
}
const dirArgs = []
let workspaces = false
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '--against') { i++; continue }
  if (a === '--deep' || a === '--json' || a === '--local') continue
  if (a === '--workspaces') { workspaces = true; continue }
  if (a.startsWith('-')) rejectUnknownFlag(a, '--deep, --json, --local, --workspaces, --against <path>', USAGE_LINT)
  dirArgs.push(a)
}

const deep = args.includes('--deep')
const local = args.includes('--local')
if (against !== undefined && !deep) {
  exitUsage('--against requires --deep (the host-library census runs on the deep pass)', USAGE_LINT)
}
if (workspaces && dirArgs.length) {
  exitUsage(`--workspaces names the roots itself (got ${dirArgs.length} dir(s) as well)`, USAGE_LINT)
}
const dirs = workspaces ? workspacePackRoots(process.cwd()) : dirArgs
if (dirs.length === 0) exitUsage(undefined, USAGE_LINT)

const results = []
for (const dir of dirs) {
  const r = deep
    ? await deepLintPacks(dir, { against, local })
    : lintPacks(dir, { local })
  results.push({ dir, r })
}
const total = results.reduce((acc, { r }) => ({
  packsChecked: acc.packsChecked + r.packsChecked,
  localChecked: acc.localChecked + (r.localChecked ?? 0),
  modulesProbed: acc.modulesProbed + (r.modulesProbed ?? 0),
  idsCensused: acc.idsCensused + (r.idsCensused ?? 0),
  libraryIds: acc.libraryIds + (r.libraryIds ?? 0),
  violations: [...acc.violations, ...r.violations],
  warnings: [...acc.warnings, ...(r.warnings ?? [])],
}), { packsChecked: 0, localChecked: 0, modulesProbed: 0, idsCensused: 0, libraryIds: 0, violations: [], warnings: [] })

if (args.includes('--json')) {
  console.log(JSON.stringify({
    schema: 1,
    mode: deep ? 'deep' : 'manifest',
    packsChecked: total.packsChecked,
    localChecked: total.localChecked,
    modulesProbed: total.modulesProbed,
    idsCensused: total.idsCensused,
    libraryIds: total.libraryIds,
    violations: total.violations,
    warnings: total.warnings,
    // Additive (schema 1): the aggregate fields above stay the sum, so a
    // single-root caller reads exactly the 1.1 shape, and `roots` is where a
    // monorepo run says which root carried which verdict.
    roots: results.map(({ dir, r }) => ({
      dir,
      packsChecked: r.packsChecked,
      localChecked: r.localChecked ?? 0,
      modulesProbed: r.modulesProbed ?? 0,
      idsCensused: r.idsCensused ?? 0,
      libraryIds: r.libraryIds ?? 0,
      violations: r.violations,
      warnings: r.warnings ?? [],
    })),
  }, null, 2))
  process.exit(total.violations.length ? 1 : 0)
}
const mode = deep ? 'lint --deep' : 'lint'
const summary = ({ dir, r }) => {
  const probe = deep
    ? ` - ${r.modulesProbed} module(s) probed, ${r.idsCensused} id(s) censused` +
      (against !== undefined ? `, ${r.libraryIds ?? 0} library id(s) seeded` : '')
    : ''
  const localNote = local ? `, ${r.localChecked ?? 0} local pack(s)` : ''
  return `packstruct ${mode}: ${r.packsChecked} pack(s) checked in ${dir}${localNote}${probe}`
}
const findings = (r) => {
  for (const v of r.violations) console.log(`  VIOLATION ${v.pack}${v.lane === 'local' ? ' [local]' : ''} [${v.norm}]: ${v.message}`)
  // Warnings are advisory: they never change the exit code (SPEC v1.1 section 2).
  for (const w of r.warnings ?? []) console.log(`  WARNING ${w.pack}${w.lane === 'local' ? ' [local]' : ''} [${w.norm}]: ${w.message}`)
}
for (const result of results) {
  console.log(summary(result))
  findings(result.r)
}
if (results.length > 1) {
  console.log(`packstruct ${mode}: ${total.packsChecked} pack(s) checked across ${results.length} root(s)`)
}
process.exit(total.violations.length ? 1 : 0)
