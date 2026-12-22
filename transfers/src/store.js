const WINDOW = 10_000
const WARM_UP = 1500
const QUICK = 10_000
const LINGER = 6000
const MOVING = new Set(['queued', 'running'])

export const moving = row => MOVING.has(row.status)

function rateOf(samples, now) {
  if (samples.length < 2) return 0
  const first = samples[0]
  const span = now - first.at
  return span < WARM_UP ? 0 : ((samples.at(-1).loaded - first.loaded) / span) * 1000
}

function sample(entry, now) {
  if (entry.job.status !== 'running') {
    entry.samples = []
    return
  }
  const last = entry.samples.at(-1)
  if (last !== undefined && entry.job.loaded < last.loaded) entry.samples = []
  if (last?.loaded !== entry.job.loaded || entry.samples.length === 0) entry.samples.push({ at: now, loaded: entry.job.loaded })
  while (entry.samples.length > 2 && now - entry.samples[1].at > WINDOW) entry.samples.shift()
}

export function timeLeft(rows) {
  const counted = rows.filter(row => row.status === 'running' && row.total !== undefined)
  const rate = counted.reduce((sum, row) => sum + row.rate, 0)
  const left = counted.reduce((sum, row) => sum + row.total - row.loaded, 0)
  return rate > 0 && left > 0 ? (left / rate) * 1000 : null
}

export function fraction(rows) {
  const sized = rows.filter(row => moving(row) && row.total > 0)
  const total = sized.reduce((sum, row) => sum + row.total, 0)
  return total === 0 ? 0 : sized.reduce((sum, row) => sum + row.loaded, 0) / total
}

export function createStore({ now = Date.now } = {}) {
  const entries = new Map()
  const listeners = new Set()
  let feeds = 0
  let snapshot = []

  const anyMoving = () => [...entries.values()].some(entry => moving(entry.job))

  function publish() {
    const at = now()
    snapshot = [...entries.entries()].filter(([, entry]) => entry.hidden !== entry.job.status)
      .map(([id, entry]) => ({ ...entry.job, actions: entry.job.actions ?? {}, id, rate: rateOf(entry.samples, at) }))
    for (const listener of listeners) listener()
  }

  function put(id, job) {
    const at = now()
    const before = entries.get(id)
    const entry = before === undefined || (before.job.status === 'done' && job.status !== 'done')
      ? { startedAt: at, samples: [], shown: 0 }
      : before
    if (job.status === 'done' && entry.job?.status !== 'done') entry.quick = at - entry.startedAt < QUICK
    entry.job = job
    if (entry.hidden !== job.status) entry.hidden = null
    sample(entry, at)
    entries.set(id, entry)
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot: () => snapshot,
    feed() {
      const prefix = `${++feeds}:`
      const drop = (keep) => {
        for (const [id, { job }] of entries) if (id.startsWith(prefix) && !keep.has(id) && job.status !== 'done') entries.delete(id)
      }
      return {
        set(jobs) {
          if (!anyMoving() && jobs.some(job => moving(job) && !entries.has(prefix + job.key))) {
            for (const [id, { job }] of entries) if (job.status === 'done') entries.delete(id)
          }
          for (const job of jobs) put(prefix + job.key, job)
          drop(new Set(jobs.map(job => prefix + job.key)))
          publish()
        },
        dispose() {
          drop(new Set())
          publish()
        },
      }
    },
    tick(elapsed) {
      if (anyMoving()) {
        for (const entry of entries.values()) sample(entry, now())
      } else {
        for (const [id, entry] of entries) {
          if (entry.job.status !== 'done' || !entry.quick) continue
          entry.shown += elapsed
          if (entry.shown >= LINGER) entries.delete(id)
        }
      }
      publish()
    },
    dismiss(ids) {
      const dismissed = []
      for (const id of ids) {
        const entry = entries.get(id)
        if (entry === undefined) continue
        if (entry.job.status === 'done') entries.delete(id)
        else entry.hidden = entry.job.status
        dismissed.push(entry.job)
      }
      publish()
      for (const job of dismissed) job.actions?.dismiss?.()
    },
  }
}
