import { randomUUID } from 'node:crypto'
import { watch } from 'node:fs'
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const RESULT_TTL_MS = 24 * 60 * 60 * 1000

export async function enqueue(request, dir) {
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const id = `${Date.now()}-${randomUUID().slice(0, 8)}`
  const temporary = join(dir, `${id}.tmp`)
  await writeFile(temporary, JSON.stringify({ ...request, id, createdAt: Date.now() }) + '\n', { mode: 0o600 })
  await rename(temporary, join(dir, `${id}.json`))
  return id
}

export async function waitForResult(id, timeoutMs, dir) {
  const path = join(dir, `${id}.result.json`)
  const deadline = Date.now() + timeoutMs
  for (;;) {
    try {
      const result = JSON.parse(await readFile(path, 'utf8'))
      await rm(path, { force: true })
      return result
    } catch {
    }
    if (Date.now() >= deadline) return undefined
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
}

export async function withdraw(id, dir) {
  try {
    await rm(join(dir, `${id}.json`))
    return true
  } catch {
    return false
  }
}

export function createSpool({ dir, handle, ready, onError, intervalMs = 1000 }) {
  let timer
  let watcher
  let draining
  let again = false
  let running = false

  async function recover() {
    for (const name of await readdir(dir).catch(() => [])) {
      if (name.endsWith('.processing')) {
        await rename(join(dir, name), join(dir, name.replace(/\.processing$/u, '.json'))).catch(() => {})
      }
    }
  }

  async function sweep(names) {
    for (const name of names) {
      if (!name.endsWith('.result.json') && !name.endsWith('.tmp')) continue
      const path = join(dir, name)
      const info = await stat(path).catch(() => undefined)
      if (info !== undefined && Date.now() - info.mtimeMs > RESULT_TTL_MS) await rm(path, { force: true })
    }
  }

  async function drainOnce() {
    if (!ready()) return
    const names = (await readdir(dir).catch(() => [])).sort()
    await sweep(names)
    for (const name of names) {
      if (!name.endsWith('.json') || name.endsWith('.result.json')) continue
      if (!ready()) return
      const id = name.slice(0, -'.json'.length)
      const claimed = join(dir, `${id}.processing`)
      if (await waiting(join(dir, name))) continue
      try {
        await rename(join(dir, name), claimed)
      } catch {
        continue
      }
      let outcome
      let request
      try {
        request = JSON.parse(await readFile(claimed, 'utf8'))
        outcome = { ok: true, result: await handle(request) }
      } catch (error) {
        if (request !== undefined && Number.isFinite(error?.retryAt)) {
          await defer(claimed, join(dir, name), { ...request, notBefore: error.retryAt }).catch(onError)
          continue
        }
        outcome = { ok: false, error: typeof error?.message === 'string' ? error.message : String(error) }
      }
      try {
        const pending = join(dir, `${id}.result.tmp`)
        await writeFile(pending, JSON.stringify(outcome) + '\n', { mode: 0o600 })
        await rm(claimed, { force: true })
        await rename(pending, join(dir, `${id}.result.json`))
      } catch (error) {
        onError(error)
      }
    }
  }

  async function waiting(path) {
    try {
      return JSON.parse(await readFile(path, 'utf8')).notBefore > Date.now()
    } catch {
      return false
    }
  }

  async function defer(claimed, queued, request) {
    await writeFile(claimed, JSON.stringify(request) + '\n', { mode: 0o600 })
    await rename(claimed, queued)
  }

  function drain() {
    if (draining !== undefined) {
      again = true
      return draining
    }
    draining = (async () => {
      do {
        again = false
        await drainOnce()
      } while (again)
    })().catch(onError).finally(() => { draining = undefined })
    return draining
  }

  async function start() {
    if (running) return
    running = true
    await mkdir(dir, { recursive: true, mode: 0o700 })
    await recover()
    if (!running) return
    try {
      watcher = watch(dir, () => { void drain() })
      watcher.on('error', () => {})
    } catch {
    }
    timer = setInterval(() => { void drain() }, intervalMs)
    timer.unref?.()
    void drain()
  }

  function stop() {
    running = false
    if (timer !== undefined) clearInterval(timer)
    timer = undefined
    watcher?.close()
    watcher = undefined
  }

  return { start, stop, drain }
}
