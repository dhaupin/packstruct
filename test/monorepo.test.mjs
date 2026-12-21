// test/monorepo.test.mjs - lint takes every packs root it is given
// (packstruct#153).
//
// The parser used to keep `dirArgs[0]` and drop the rest, so
// `packstruct lint packs lib/*/packs` reported a clean pass over roots it
// never read - and a root that did not exist was dropped just as quietly.
// A monorepo is the shape that pays for it, so the cases here are real temp
// trees linted through the real CLI.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CLI = join(REPO_ROOT, 'bin', 'cli.mjs')

function writePack(root, name) {
  const dir = join(root, 'packs', 'public', name)
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    join(dir, 'pack.json'),
    JSON.stringify({ schemaVersion: 1, name, description: `the ${name} pack`, version: '1.0.0', entry: 'index.mjs' }),
  )
  writeFileSync(join(dir, 'index.mjs'), `export default { name: '${name}' }\n`)
}

function makeTree() {
  const root = mkdtempSync(join(tmpdir(), 'packstruct-mono-test-'))
  writePack(root, 'alpha')
  return root
}

function run(args, cwd) {
  return spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8' })
}

test('every named root is linted, not just the first', () => {
  const a = makeTree()
  const b = makeTree()
  try {
    const r = run(['lint', join(a, 'packs'), join(b, 'packs')], REPO_ROOT)
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, new RegExp(`1 pack\\(s\\) checked in ${join(a, 'packs')}`))
    assert.match(r.stdout, new RegExp(`1 pack\\(s\\) checked in ${join(b, 'packs')}`))
    assert.match(r.stdout, /2 pack\(s\) checked across 2 root\(s\)/)
  } finally {
    rmSync(a, { recursive: true, force: true })
    rmSync(b, { recursive: true, force: true })
  }
})

test('a root that does not exist refuses instead of vanishing', () => {
  const a = makeTree()
  const missing = join(a, 'no-such-packs')
  try {
    const r = run(['lint', join(a, 'packs'), missing], REPO_ROOT)
    assert.equal(r.status, 1, 'a dropped root must not exit 0')
    assert.match(r.stdout, new RegExp(`VIOLATION ${missing} \\[usage\\]: no such directory`))
  } finally {
    rmSync(a, { recursive: true, force: true })
  }
})

test('--workspaces lints the tree root and every workspace that ships packs', () => {
  const root = makeTree()
  const ws = join(root, 'lib', 'widget')
  mkdirSync(ws, { recursive: true })
  writePack(ws, 'widget')
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'mono', workspaces: ['lib/*'] }))
  try {
    const r = run(['lint', '--workspaces'], root)
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, new RegExp(`checked in ${join(root, 'packs')}`))
    assert.match(r.stdout, new RegExp(`checked in ${join(ws, 'packs')}`))
    assert.match(r.stdout, /2 pack\(s\) checked across 2 root\(s\)/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('--workspaces refuses to be combined with a named root', () => {
  const root = makeTree()
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'mono', workspaces: ['lib/*'] }))
  try {
    const r = run(['lint', '--workspaces', join(root, 'packs')], root)
    assert.equal(r.status, 2)
    assert.match(r.stderr, /--workspaces names the roots itself/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('--workspaces refuses a tree with no packs root at all', () => {
  const root = mkdtempSync(join(tmpdir(), 'packstruct-mono-empty-'))
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'mono', workspaces: ['lib/*'] }))
  try {
    const r = run(['lint', '--workspaces'], root)
    assert.equal(r.status, 2)
    assert.match(r.stderr, /found no packs\/ root/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('--json reports one entry per root and keeps the aggregates as the sum', () => {
  const a = makeTree()
  const b = makeTree()
  try {
    const r = run(['lint', join(a, 'packs'), join(b, 'packs'), '--json'], REPO_ROOT)
    assert.equal(r.status, 0, r.stderr)
    const out = JSON.parse(r.stdout)
    assert.equal(out.schema, 1)
    assert.equal(out.packsChecked, 2)
    assert.equal(out.roots.length, 2)
    assert.deepEqual(out.roots.map((x) => x.packsChecked), [1, 1])
    assert.deepEqual(out.roots.map((x) => x.dir), [join(a, 'packs'), join(b, 'packs')])
  } finally {
    rmSync(a, { recursive: true, force: true })
    rmSync(b, { recursive: true, force: true })
  }
})

test('a single root keeps the 1.1 output shape', () => {
  const a = makeTree()
  try {
    const r = run(['lint', join(a, 'packs')], REPO_ROOT)
    assert.equal(r.status, 0, r.stderr)
    assert.equal(r.stdout.trim(), `packstruct lint: 1 pack(s) checked in ${join(a, 'packs')}`)
    const j = JSON.parse(run(['lint', join(a, 'packs'), '--json'], REPO_ROOT).stdout)
    assert.equal(j.packsChecked, 1)
    assert.equal(j.roots.length, 1)
  } finally {
    rmSync(a, { recursive: true, force: true })
  }
})
