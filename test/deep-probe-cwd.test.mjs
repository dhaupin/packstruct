// test/deep-probe-cwd.test.mjs - a `--deep` probe runs in the HOST's tree,
// never in the caller's cwd (packstruct#120).
//
// A pack entry is host code: it resolves host paths such as `lib/traveler.js`
// relative to its own repo. The probe used to inherit the caller's cwd, so the
// same tree linted clean from inside the host and false-failed with
// `entry-import` from anywhere else. That made a cross-repo census lie.
//
// No mocks: a real temp host tree, linted through the real CLI from a cwd that
// is deliberately a different tree.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CLI = join(REPO_ROOT, 'bin', 'cli.mjs')

// A host tree whose pack entry resolves `lib/traveler.js` relative to cwd -
// the exact shape vant's packs use, and the shape that broke.
function makeHost({ entryBody }) {
  const root = mkdtempSync(join(tmpdir(), 'packstruct-cwd-test-'))
  mkdirSync(join(root, 'lib'), { recursive: true })
  mkdirSync(join(root, 'packs', 'public', 'hostrel'), { recursive: true })
  writeFileSync(join(root, 'lib', 'traveler.js'), "export const TRAVELER = 'present'\n")
  writeFileSync(
    join(root, 'packs', 'public', 'hostrel', 'pack.json'),
    JSON.stringify({ schemaVersion: 1, name: 'hostrel', description: 'resolves a host path relative to cwd', version: '1.0.0', entry: 'index.mjs' }),
  )
  writeFileSync(join(root, 'packs', 'public', 'hostrel', 'index.mjs'), entryBody)
  return root
}

const HOST_RELATIVE_ENTRY = `import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const mod = await import(pathToFileURL(resolve('lib/traveler.js')).href)
export default { attacks: [], traveler: mod.TRAVELER }
`

function lintDeep(dir) {
  // Run from REPO_ROOT - a different tree than the fixture. That is the whole
  // point: the old code would resolve `lib/traveler.js` against this cwd.
  return spawnSync(process.execPath, [CLI, 'lint', dir, '--deep'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  })
}

test('a host-relative entry resolves against the host tree, not the caller cwd', () => {
  const host = makeHost({ entryBody: HOST_RELATIVE_ENTRY })
  try {
    const r = lintDeep(join(host, 'packs'))
    assert.equal(r.status, 0, `expected a clean lint; got exit ${r.status}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`)
    assert.doesNotMatch(r.stdout + r.stderr, /entry-import/, 'a host-relative resolve must not be reported as an entry-import failure')
    assert.match(r.stdout, /1 module\(s\) probed/, 'the entry must actually have been probed, not skipped')
  } finally {
    rmSync(host, { recursive: true, force: true })
  }
})

test('the same tree lints identically from its own root', () => {
  // Direction two: no regression for the case that always worked.
  const host = makeHost({ entryBody: HOST_RELATIVE_ENTRY })
  try {
    const r = spawnSync(process.execPath, [CLI, 'lint', 'packs', '--deep'], { cwd: host, encoding: 'utf8' })
    assert.equal(r.status, 0, `expected a clean lint from the host root; got exit ${r.status}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`)
    assert.doesNotMatch(r.stdout + r.stderr, /entry-import/)
  } finally {
    rmSync(host, { recursive: true, force: true })
  }
})

test('a genuinely broken entry still refuses (the probe is not disabled)', () => {
  // The guard against "fixing" the cwd by not probing at all.
  const host = makeHost({ entryBody: "import './does-not-exist.js'\nexport default { attacks: [] }\n" })
  try {
    const r = lintDeep(join(host, 'packs'))
    assert.notEqual(r.status, 0, 'a missing import must still fail the lint')
    assert.match(r.stdout + r.stderr, /entry-import/, 'a missing import must be named as entry-import')
    assert.match(r.stdout + r.stderr, /does-not-exist\.js/, 'the refusal must name the module that was not found')
  } finally {
    rmSync(host, { recursive: true, force: true })
  }
})
