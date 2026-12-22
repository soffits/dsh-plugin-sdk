#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const LOAD = 'window.__ModuleLoader__.load('
export const PARTS = ['actions', 'ui', 'transfers']

export function buildClient() {
  const name = JSON.parse(read('package.json')).name
  const parts = PARTS.map(part => {
    const source = read(`${part}/client.js`)
    const at = source.indexOf(LOAD)
    if (at === -1 || source.indexOf(LOAD, at + 1) !== -1) throw new Error(`${part}/client.js must call ${LOAD} exactly once`)
    return `// ---- ${part}/client.js\n${source.slice(0, at)}part(${source.slice(at + LOAD.length)}`
  })
  return [
    `/* ${name}: built by scripts/build-client.js from ${PARTS.map(part => `${part}/client.js`).join(', ')}. Do not edit. */`,
    'window.__ModuleLoader__.load({',
    `  id: ${JSON.stringify(name)},`,
    '  factory(require) {',
    '    const parts = []',
    '    const part = ({ factory }) => { parts.push(factory(require)) }',
    '',
    ...parts,
    '    return {',
    `      name: ${JSON.stringify(name)},`,
    '      inject: [],',
    '      apply(ctx) { for (const plugin of parts) ctx.plugin(plugin) },',
    '    }',
    '  },',
    '})',
    '',
  ].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = new URL('client.js', root)
  const next = buildClient()
  if (process.argv.includes('--check')) {
    let current = ''
    try { current = readFileSync(target, 'utf8') } catch { }
    if (current !== next) {
      console.error('client.js is out of date: run npm run build')
      process.exit(1)
    }
  } else {
    writeFileSync(target, next)
  }
}
