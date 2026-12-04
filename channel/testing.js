function eventsOf(session) {
  if (typeof session.snapshotEvents === 'function') return session.snapshotEvents()
  return Array.isArray(session.events) ? session.events : []
}

export function followupThroughGate(agent, message, handlers) {
  agent.turns = (agent.turns ?? 0) + 1
  agent.received.push(message)
  const run = (index) => index < handlers.length
    ? Promise.resolve(handlers[index]({ agent, messages: [message] }, () => run(index + 1)))
    : Promise.resolve({ kind: 'enter', messages: [message] })
  void run(0).then((decision) => {
    const at = agent.received.indexOf(message)
    if (at === -1) return
    if (decision?.kind === 'reject') {
      agent.received.splice(at, 1)
      agent.rejected ??= []
      agent.rejected.push(message)
    } else if (Array.isArray(decision?.messages)) {
      agent.received.splice(at, 1, ...decision.messages.filter((item) => item.source?.kind === 'user'))
      agent.notices ??= []
      agent.notices.push(...decision.messages.filter((item) => item.source?.kind !== 'user'))
    }
  })
}

export function makeTitleService() {
  const write = (session, data) => {
    if (typeof session.append === 'function') session.append('session/title', data)
    else Object.assign(session, { title: data.title, titleSource: data.source, titleSeqs: data.messageSeqs })
  }
  const service = {
    refreshed: [],
    registration: { provider: { id: 'fake' }, closing: false },
    get: (session) => {
      const event = eventsOf(session).filter((item) => item.type === 'session/title').at(-1)
      if (event !== undefined) return { title: event.data.title, source: event.data.source ?? { kind: 'user' }, messageSeqs: event.data.messageSeqs ?? [] }
      return typeof session.title === 'string'
        ? { title: session.title, source: session.titleSource ?? { kind: 'user' }, messageSeqs: session.titleSeqs ?? [] }
        : undefined
    },
    rename: (session, title) => {
      write(session, { title, messageSeqs: [], source: { kind: 'user' } })
      return service.get(session)
    },
    async refresh(session) {
      service.refreshed.push(session.id)
      if (service.registration === undefined) {
        const first = eventsOf(session).find((event) => event.type === 'user/message' && event.data?.source?.kind === 'user')
        const text = (first?.data.content ?? []).filter((block) => block.type === 'text').map((block) => block.text).join('\n')
        write(session, { title: text.split(/\s+/u).filter(Boolean).slice(0, 5).join(' '), messageSeqs: [first?.seq ?? 1], source: { kind: 'fallback' } })
        return service.get(session)
      }
      write(session, { title: session.nextGeneratedTitle ?? 'Generated task', messageSeqs: [1], source: { kind: 'provider', provider: 'fake' } })
      return service.get(session)
    },
  }
  return service
}

export function makeAgentModel(session, options = {}) {
  const same = (left, right) => left !== null && right !== null
    && left.provider === right.provider && left.model === right.model && left.reasoningEffort === right.reasoningEffort
  const recorded = () => {
    let lastUsed = null
    let pending = null
    for (const event of eventsOf(session)) {
      if (event.type === 'model/selection') pending = { ...event.data }
      if (event.type === 'request/header') {
        const { provider, model, reasoningEffort } = event.data.header.config
        lastUsed = { provider, model, ...(reasoningEffort === undefined ? {} : { reasoningEffort }) }
        if (same(pending, lastUsed)) pending = null
      }
    }
    return pending ?? lastUsed
  }
  return {
    current() {
      const found = recorded()
      if (found !== null) return { ...found }
      const { provider, model, reasoningEffort } = options
      return provider && model ? { provider, model, ...(reasoningEffort === undefined ? {} : { reasoningEffort }) } : undefined
    },
    select(selection) {
      const next = { provider: selection.provider, model: selection.model, ...(selection.reasoningEffort === undefined ? {} : { reasoningEffort: selection.reasoningEffort }) }
      if (same(recorded(), next)) return
      session.append('model/selection', next)
    },
  }
}
