const JOIN = '-'

const asked = new WeakSet()

function clean(value) {
  return String(value ?? '').replace(/\s+/gu, ' ').trim()
}

function eventsOf(session) {
  return typeof session?.snapshotEvents === 'function' ? session.snapshotEvents() : []
}

function typedByPerson(current, places) {
  return current?.source?.kind === 'user' && !places.includes(current.title)
}

function saysAlready(place, name) {
  return place.endsWith(`${JOIN}${name}`) || place.includes(`${JOIN}${name} (`)
}

function isTypedMessage(event) {
  return event?.type === 'user/message' && event.data?.source?.kind === 'user'
    && (event.data.content ?? []).some((block) => block?.type === 'text' && clean(block.text) !== '')
}

function isTitleRequest(event) {
  return event?.type === 'session/title-llm-request'
}

function isGeneratedTitle(event) {
  return event?.type === 'session/title' && event.data?.source?.kind === 'provider'
}

function fallbackName(events) {
  return events.find((event) => event?.type === 'session/title' && event.data?.source?.kind === 'fallback')?.data.title
}

export function chatTitle(...parts) {
  return parts.map(clean).filter(Boolean).join(JOIN)
}

export function chatName(events) {
  const logged = events.some(isTitleRequest)
  let open = true
  let name
  for (const event of events) {
    if (isTitleRequest(event)) open = true
    else if (isGeneratedTitle(event) && (open || (!logged && !saysAlready(event.data.title, name)))) {
      name = event.data.title
      open = false
    }
  }
  return name
}

export function syncChatTitle({ service, session, base, own = [], pin = true }) {
  const current = service.get(session)
  if (current === undefined && !pin) return undefined
  const events = eventsOf(session)
  const generated = chatName(events)
  const fallback = fallbackName(events)
  const name = generated ?? (pin ? undefined : fallback)
  const withName = (place) => (name === undefined || saysAlready(place, name) ? place : chatTitle(place, name))
  const places = [base, ...own]
  if (typedByPerson(current, places)) return undefined
  if (current !== undefined && current.source?.kind !== 'user' && current.title !== generated && current.title !== fallback
    && !places.some((place) => current.title === place || current.title === withName(place))) return undefined
  const title = withName(base)
  const source = current?.source ?? { kind: 'user' }
  if (title !== current?.title) {
    session.append('session/title', { title, messageSeqs: [...(current?.messageSeqs ?? [])], source })
  }
  return source.kind === 'user' ? title : undefined
}

export function requestChatName({ service, session, base, own = [], warn }) {
  const registration = service.registration
  if (registration === undefined || registration.closing) return
  if (asked.has(session) || session.header?.isSeeded || session.header?.origin === 'subagent') return
  if (session.requestHeader?.() === undefined || typedByPerson(service.get(session), [base, ...own])) return
  const events = eventsOf(session)
  if (!events.some(isTypedMessage) || events.some((event) => isTitleRequest(event) || isGeneratedTitle(event))) return
  asked.add(session)
  Promise.resolve()
    .then(() => service.refresh(session))
    .catch((error) => warn?.(`chat name of ${session.id} not generated: ${error?.message ?? error}`))
}
