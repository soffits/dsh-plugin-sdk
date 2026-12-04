import { createElement as h, useEffect, useRef, useState } from 'react'
import { StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import { backoff, createSseParser } from '../sse.js'

const absolute = path => new URL(path, document.baseURI).href

async function readTransport(fetch, path, signal, onOpen, onData) {
  const response = await fetch(path, { method: 'GET', headers: { accept: 'text/event-stream' }, signal })
  if (!response.ok || response.body === null) throw new Error(`${path} answered ${response.status}`)
  onOpen()
  const parser = createSseParser(onData)
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    parser.feed(value)
  }
}

export function useEventStream(path, onMessage) {
  const [status, setStatus] = useState('connecting')
  const handler = useRef(onMessage)
  handler.current = onMessage
  useEffect(() => {
    if (!path || typeof document === 'undefined') return undefined
    let closed = false
    let attempt = 0
    let timer = null
    let close = () => {}
    const receive = data => {
      let message
      try { message = JSON.parse(data) } catch { return }
      handler.current(message)
    }
    const opened = () => { attempt = 0; setStatus('live') }
    const retry = () => {
      if (closed) return
      setStatus('down')
      timer = setTimeout(connect, backoff(attempt++) * 1000)
    }
    function connect() {
      if (closed) return
      setStatus(status => (status === 'live' ? 'live' : 'connecting'))
      const transport = globalThis.__DSH_TRANSPORT__
      if (transport?.fetch !== undefined) {
        const controller = new AbortController()
        close = () => controller.abort()
        readTransport(transport.fetch, path, controller.signal, opened, receive).then(retry, retry)
        return
      }
      const source = new EventSource(absolute(path), { withCredentials: true })
      close = () => source.close()
      source.onopen = opened
      source.onmessage = event => receive(event.data)
      source.onerror = () => {
        if (source.readyState === EventSource.CLOSED) retry()
        else setStatus('connecting')
      }
    }
    connect()
    return () => { closed = true; clearTimeout(timer); close() }
  }, [path])
  return status
}

export function createLive({ useWords }) {
  function LiveStatus({ status, updatedAt }) {
    const { t, locale } = useWords()
    const time = typeof updatedAt === 'string' ? Date.parse(updatedAt) : updatedAt
    const known = Number.isFinite(time) && time > 0
    const sameDay = known && new Date(time).toDateString() === new Date().toDateString()
    const when = known ? new Intl.DateTimeFormat(locale, sameDay ? { hour: '2-digit', minute: '2-digit' } : { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(time) : ''
    const text = status === 'live'
      ? (known ? t('liveUpdated', { time: when }) : t('live'))
      : known ? t('updated', { time: when }) : status === 'connecting' ? t('connecting') : ''
    return h('span', { className: 'uk-live', 'data-status': status, role: 'status' },
      h(StateDot, { state: status === 'live' ? 'done' : 'idle' }),
      h('span', null, text))
  }
  return { LiveStatus }
}
