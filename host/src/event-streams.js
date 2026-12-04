export function createEventStreams({ heartbeatMs = 25_000, headers = {} } = {}) {
  const open = new Set()

  function respond(request, start) {
    const encoder = new TextEncoder()
    let finish = () => {}
    const body = new ReadableStream({
      async start(controller) {
        let live = true
        let stop = () => {}
        const write = text => {
          if (!live) return
          try {
            controller.enqueue(encoder.encode(text))
          } catch {
            end()
          }
        }
        const beat = setInterval(() => write(': beat\n\n'), heartbeatMs)
        finish = () => {
          if (!live) return
          live = false
          clearInterval(beat)
          open.delete(end)
          request.signal?.removeEventListener?.('abort', end)
          stop()
        }
        const end = () => {
          finish()
          try {
            controller.close()
          } catch {
          }
        }
        open.add(end)
        request.signal?.addEventListener?.('abort', end, { once: true })
        if (request.signal?.aborted) return end()
        write('retry: 5000\n: open\n\n')
        let stopping
        try {
          stopping = await start({ send: value => write(`data: ${JSON.stringify(value)}\n\n`), end })
        } catch (error) {
          finish()
          controller.error(error)
          return
        }
        if (typeof stopping !== 'function') return
        if (live) stop = stopping
        else stopping()
      },
      cancel() {
        finish()
      },
    })
    return new Response(body, {
      status: 200,
      headers: { ...headers, 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'private, no-cache, no-transform', 'x-accel-buffering': 'no', 'x-content-type-options': 'nosniff' },
    })
  }

  return {
    respond,
    close() {
      for (const end of [...open]) end()
    },
  }
}
