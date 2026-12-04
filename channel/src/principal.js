export const MAX_PENDING_PRINCIPALS = 1024

export function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}

export function sendPrincipal(from) {
  const job = nonEmpty(from?.job)
  const jobId = nonEmpty(from?.jobId)
  const sessionId = nonEmpty(from?.sessionId)
  const label = nonEmpty(from?.label)
  if (job !== undefined || jobId !== undefined) {
    return {
      kind: 'cron-job',
      channel: 'cron',
      id: jobId ?? job,
      ...(job === undefined ? {} : { name: job }),
      ...(sessionId === undefined ? {} : { sessionId }),
    }
  }
  if (sessionId !== undefined) {
    return { kind: 'dsh-session', channel: 'dsh', id: sessionId, ...(label === undefined ? {} : { name: label }) }
  }
  if (label !== undefined) return { kind: 'external', channel: 'external', id: label, name: label }
  return undefined
}

export function senderSession(principal) {
  return principal?.kind === 'dsh-session' ? nonEmpty(principal.id) : undefined
}

export function withMetadata(message, { principal, envelope } = {}) {
  const addPrincipal = principal !== undefined && message.source.principal === undefined
  const addEnvelope = envelope !== undefined && message.source.envelope === undefined
  if (!addPrincipal && !addEnvelope) return message
  return Object.freeze({
    ...message,
    source: Object.freeze({
      ...message.source,
      ...(addPrincipal ? { principal: deepFreeze(principal) } : {}),
      ...(addEnvelope ? { envelope: deepFreeze(envelope) } : {}),
    }),
  })
}

function deepFreeze(value) {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}

export function createPrincipalTagger(limit = MAX_PENDING_PRINCIPALS) {
  const pending = new Map()
  return {
    remember(requestId, { principal, envelope } = {}) {
      if (typeof requestId !== 'string' || (principal === undefined && envelope === undefined)) return
      pending.delete(requestId)
      pending.set(requestId, { principal, envelope })
      if (pending.size > limit) pending.delete(pending.keys().next().value)
    },
    get size() {
      return pending.size
    },
    async preStep(_payload, next) {
      const decision = await next()
      if (decision?.kind !== 'enter' || !Array.isArray(decision.messages)) return decision
      let changed = false
      const messages = []
      for (const original of decision.messages) {
        let message = original
        const user = message?.source?.kind === 'user'
        const key = !user ? undefined : (typeof message.source.rpcId === 'string' && pending.has(message.source.rpcId) ? message.source.rpcId : message.id)
        const entry = typeof key === 'string' ? pending.get(key) : undefined
        if (entry !== undefined) pending.delete(key)
        if (entry !== undefined) {
          const tagged = withMetadata(message, entry)
          if (tagged !== message) changed = true
          message = tagged
        }
        messages.push(message)
      }
      return changed ? { ...decision, messages } : decision
    },
  }
}
