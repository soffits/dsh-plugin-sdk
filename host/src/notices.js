export function createNotices({ settleMs = 0, spacingMs = 0 } = {}) {
  const listeners = new Set()
  let pending = []
  let timer
  let lastAt = -Infinity

  function flush() {
    timer = undefined
    lastAt = Date.now()
    const batch = pending
    pending = []
    for (const listener of [...listeners]) {
      const what = new Set()
      for (const notice of batch) {
        if (notice.scope === undefined || listener.accepts === undefined || listener.accepts(notice.scope)) what.add(notice.what)
      }
      if (what.size > 0) listener.send([...what])
    }
  }

  return {
    notify(what, scope) {
      pending.push({ what, scope })
      if (timer !== undefined) return
      timer = setTimeout(flush, Math.max(settleMs, lastAt + spacingMs - Date.now()))
    },
    listen(send, accepts) {
      const listener = { send, accepts }
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    close() {
      clearTimeout(timer)
      timer = undefined
      pending = []
      listeners.clear()
    },
  }
}
