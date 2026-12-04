import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const BASE = 'en'

export const TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/

export async function readLocales(dir, { warn = () => {} } = {}) {
  const locales = {}
  for (const name of (await readdir(dir)).filter(file => file.endsWith('.json')).sort()) {
    const tag = name.slice(0, -'.json'.length)
    if (!TAG.test(tag)) {
      warn(`locale/${name}: the name is not a language tag; skipped`)
      continue
    }
    try {
      const { ui } = JSON.parse(await readFile(join(dir, name), 'utf8'))
      if (ui === null || typeof ui !== 'object' || Array.isArray(ui)) throw new Error('no "ui" table')
      locales[tag] = Object.fromEntries(Object.entries(ui).filter(([, text]) => typeof text === 'string'))
    } catch (error) {
      warn(`locale/${name}: ${error.message}; skipped`)
    }
  }
  if (locales[BASE] === undefined) warn(`locale/${BASE}.json is missing or unreadable; every language falls back to it`)
  return locales
}

export function chain(tag) {
  const parts = String(tag ?? '').toLowerCase().split('-').filter(Boolean)
  const tags = parts.map((_, i) => parts.slice(0, parts.length - i).join('-'))
  return tags.includes(BASE) ? tags : [...tags, BASE]
}

const primary = tag => tag.split('-')[0]

export function tables(locales) {
  const base = locales[BASE] ?? {}
  const out = {}
  for (const tag of Object.keys(locales)) {
    out[tag] = { ...base, ...(locales[primary(tag)] ?? {}), ...locales[tag] }
  }
  for (const tag of Object.keys(locales)) {
    if (out[primary(tag)] === undefined) out[primary(tag)] = out[tag]
  }
  return out
}

export function tableFor(locales, tag) {
  const byTag = new Map(Object.entries(tables(locales)).map(([key, table]) => [key.toLowerCase(), table]))
  for (const candidate of chain(tag)) {
    if (byTag.has(candidate)) return { tag: candidate, messages: byTag.get(candidate) }
  }
  return { tag: BASE, messages: {} }
}
