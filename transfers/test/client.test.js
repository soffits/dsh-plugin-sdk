import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { roundedLeft } from '../src/round.js'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const locales = Object.fromEntries(readdirSync(new URL('../locale/', import.meta.url)).map(name => [name.slice(0, -5), JSON.parse(read(`../locale/${name}`))]))
const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()

test('every language file has en’s keys with the same placeholders, and every word is used', () => {
  const base = locales.en.ui
  for (const [tag, file] of Object.entries(locales)) {
    assert.deepEqual(Object.keys(file.ui).sort(), Object.keys(base).sort(), tag)
    for (const [key, text] of Object.entries(base)) assert.deepEqual(placeholders(file.ui[key]), placeholders(text), `${tag} ${key}`)
  }
  const source = read('../src/client/card.js')
  for (const [, key] of source.matchAll(/\bt\('(\w+)'/g)) assert.equal(typeof base[key], 'string', key)
  for (const key of Object.keys(base)) assert.ok(source.includes(`'${key}'`), `${key} is never used`)
})

test('everything the card takes from DSH’s own components exists in the installed DSH', () => {
  const lib = read('../../node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/index.js')
  const exported = new Set([...lib.matchAll(/^export \{([^}]*)\}/gm)].flatMap(match => match[1].split(',').map(name => name.trim().split(/\s+as\s+/).pop())))
  const [, names] = /import \{([^}]*)\} from '@deepseek-ai\/dsh-client-ui-primitives'/.exec(read('../src/client/card.js'))
  for (const name of names.split(',').map(part => part.trim()).filter(Boolean)) assert.ok(exported.has(name), name)
})

test('time left is rounded up, coarser the further away', () => {
  assert.equal(roundedLeft(200), 1000)
  assert.equal(roundedLeft(8200), 9000)
  assert.equal(roundedLeft(41_000), 45_000)
  assert.equal(roundedLeft(58_000), 55_000)
  assert.equal(roundedLeft(61_000), 120_000)
})
