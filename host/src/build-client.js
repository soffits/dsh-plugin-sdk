import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export function localeFiles(root) {
  const dir = join(root, 'locale')
  return Object.fromEntries(readdirSync(dir).filter(name => name.endsWith('.json')).sort()
    .map(name => [name.slice(0, -'.json'.length), JSON.parse(readFileSync(join(dir, name), 'utf8'))]))
}

export async function buildClient({
  root,
  id,
  entry = 'src/client/index.js',
  external = ['react', '@deepseek-ai/dsh-client-ui-primitives'],
  data = {},
  from = 'src/client/',
  extra = {},
  check = process.argv.includes('--check'),
}) {
  const { build } = await import('esbuild')
  const pkg = id === undefined ? JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) : undefined
  const name = id ?? pkg.name
  const label = pkg === undefined ? name : `${pkg.name} ${pkg.version}`
  const virtual = {
    name: 'virtual',
    setup(b) {
      b.onResolve({ filter: /^virtual:/ }, args => {
        const name = args.path.slice('virtual:'.length)
        if (!Object.hasOwn(data, name)) return { errors: [{ text: `no data named ${name}` }] }
        return { path: name, namespace: 'virtual' }
      })
      b.onLoad({ filter: /.*/, namespace: 'virtual' }, args => ({ contents: `export default ${JSON.stringify(data[args.path]())}`, loader: 'js' }))
    },
  }
  const result = await build({
    entryPoints: [resolve(root, entry)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    external,
    plugins: [virtual],
    legalComments: 'none',
    logLevel: 'warning',
  })
  const outputs = {
    'client.js': `/* ${label}: built from ${from}. Do not edit. */
window.__ModuleLoader__.load({
  id: ${JSON.stringify(name)},
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
${result.outputFiles[0].text}
    return module.exports
  },
})
`,
    ...extra,
  }
  let current = true
  for (const [file, text] of Object.entries(outputs)) {
    const target = join(root, file)
    if (!check) {
      writeFileSync(target, text)
      continue
    }
    let committed = ''
    try {
      committed = readFileSync(target, 'utf8')
    } catch {
    }
    if (committed !== text) {
      console.error(`${file} is stale: run npm run build`)
      current = false
    }
  }
  if (!current) process.exitCode = 1
  return current
}
