import { randomUUID } from 'node:crypto'

export function controllerOf(ctx) {
  const controller = ctx.get('sessionController')
  return typeof controller?.create === 'function' && typeof controller?.resolveAgent === 'function' ? controller : undefined
}

export async function resolveAgent(ctx, sessionId, resumeOptions = {}) {
  const agents = ctx.get('agents')
  const live = agents?.get(sessionId)
  if (live !== undefined) return live
  const controller = controllerOf(ctx)
  if (controller !== undefined) {
    const found = await controller.resolveAgent(sessionId)
    if (found?.error !== undefined) throw found.error
    const agent = found?.agent ?? agents?.get(sessionId)
    if (agent === undefined) throw new Error(`session ${sessionId} has no live agent`)
    return agent
  }
  if (agents === undefined) throw new Error('dsh-agent is not mounted in this profile')
  const resumed = await agents.resume({ resumeSessionId: sessionId, ...resumeOptions })
  if (resumed?.agent === undefined) throw new Error(`session ${sessionId} could not be resumed`)
  return resumed.agent
}

export async function createSession(ctx, { cwd, preset, setup, agentOptions, warn }) {
  const controller = controllerOf(ctx)
  if (controller !== undefined) {
    try {
      const created = await controller.create({ cwd, ...(preset ? { agentPreset: preset } : {}) })
      return await resolveAgent(ctx, created.sessionId)
    } catch (error) {
      warn(`sessionController create failed, using the agent registry: ${error?.message ?? error}`)
    }
  }
  const agents = ctx.get('agents')
  if (agents === undefined) throw new Error('dsh-agent is not mounted in this profile')
  const meta = { cwd, ...(preset && ctx.get('agentPresets') !== undefined ? { agentPreset: preset } : {}) }
  const created = await agents.create({
    sessionId: `session-${randomUUID()}`,
    meta,
    ...(agentOptions === undefined ? {} : { agentOptions }),
    ...(setup === undefined ? {} : { setup }),
  })
  return created.agent
}

export async function claimSession(agent, { text, rpcPrefix }, waitMs = 10_000) {
  if (typeof agent?.followup !== 'function' || typeof agent?.ctx?.on !== 'function') return false
  const id = randomUUID()
  const dispose = agent.ctx.on('agent/pre-step', (payload, next) => {
    const messages = Array.isArray(payload?.messages) ? payload.messages : []
    if (messages.length > 0 && messages.every((message) => message?.id === id)) return Promise.resolve({ kind: 'reject' })
    return next()
  })
  agent.followup({ id, role: 'user', content: [{ type: 'text', text }], source: { kind: 'user', rpcId: `${rpcPrefix}:${id}` } })
  const idle = typeof agent.whenIdle === 'function' ? agent.whenIdle() : Promise.resolve()
  void idle.catch(() => undefined).finally(() => { if (typeof dispose === 'function') dispose() })
  let timer
  await Promise.race([
    idle.catch(() => undefined),
    new Promise((resolveWait) => { timer = setTimeout(resolveWait, waitMs) }),
  ])
  clearTimeout(timer)
  return true
}

export function workspaceDirectory(registry, workspace) {
  if (typeof workspace?.path === 'string') return workspace.path
  const environment = workspace?.defaultEnvironmentId
  return environment === undefined ? undefined : registry?.environments?.mainDirectory(environment)
}

export async function attachToWorkspace(ctx, sessionId, cwd, warn) {
  const registry = ctx.get('workspaceRegistry')
  if (registry === undefined) return
  try {
    let workspace = registry.list().find((entry) => workspaceDirectory(registry, entry) === cwd)
    if (workspace === undefined) workspace = await registry.create(cwd)
    await workspace.attachSession(sessionId)
  } catch (error) {
    warn(`workspace attach failed for ${sessionId}: ${error?.message ?? error}`)
  }
}

export async function unarchive(ctx, sessionId) {
  const registry = ctx.get('workspaceRegistry')
  if (registry?.archivedSessionIds?.includes(sessionId) !== true) return undefined
  if (typeof registry.unarchiveSession !== 'function') return 'unsupported'
  await registry.unarchiveSession(sessionId)
  return 'unarchived'
}

const requestMatcher = (requestId) => (message) => message?.source?.kind === 'user' && message.source.rpcId === requestId

export function inInbox(agent, requestId) {
  const matches = requestMatcher(requestId)
  const inbox = agent?.inbox
  return inbox?.nextTurn?.some?.(matches) === true || inbox?.nextStep?.some?.(matches) === true
}

export function hasRequest(agent, requestId) {
  if (inInbox(agent, requestId)) return true
  const matches = requestMatcher(requestId)
  const events = typeof agent?.session?.snapshotEvents === 'function' ? agent.session.snapshotEvents() : []
  return events.some((event) => event?.type === 'user/message' && matches(event.data))
}

export async function admitPrompt(ctx, agent, { requestId, text, attachments = [], mode, principal, envelope, clientTimeZone }, signal, tagger) {
  if (hasRequest(agent, requestId)) return 'known'
  const content = [...(text.trim().length === 0 ? [] : [{ type: 'text', text }]), ...attachments]
  if (content.length === 0) return 'empty'
  const zone = clientTimeZone === undefined ? {} : { clientTimeZone }
  const controller = ctx.get('sessionController')
  if (attachments.length === 0 && typeof controller?.prompt === 'function') {
    tagger?.remember(requestId, { principal, envelope })
    await controller.prompt({ sessionId: agent.session?.id ?? agent.id, requestId, mode, content, ...zone }, signal)
    return 'admitted'
  }
  const steer = mode === 'steer'
  const enter = steer ? agent?.steer : agent?.followup
  if (typeof enter !== 'function' && typeof agent?.send !== 'function') return 'unsupported'
  tagger?.remember(requestId, { principal, envelope })
  const message = {
    id: randomUUID(),
    role: 'user',
    content,
    source: { kind: 'user', rpcId: requestId, ...zone, ...(principal === undefined ? {} : { principal }), ...(envelope === undefined ? {} : { envelope }) },
  }
  if (typeof enter === 'function') enter.call(agent, message)
  else agent.send(message, steer ? 'next-step' : 'next-turn', true)
  return 'admitted'
}

export function removePending(agent, ours) {
  const inbox = agent?.inbox
  if (typeof inbox?.remove !== 'function') return 0
  const matches = (message) => message?.source?.kind === 'user' && typeof message.source.rpcId === 'string' && ours(message.source.rpcId)
  const pending = [...(inbox.nextStep ?? []), ...(inbox.nextTurn ?? [])].filter(matches)
  for (const message of pending) inbox.remove(message.id)
  return pending.length
}

export function hasPendingInput(agent) {
  const inbox = agent?.inbox
  if (inbox === undefined) return false
  if (typeof inbox.hasPending === 'boolean') return inbox.hasPending
  return (inbox.nextStep?.length ?? 0) > 0 || (inbox.nextTurn?.length ?? 0) > 0
}

const SURFACE_TYPES = new Set(['system/message', 'user/message', 'developer/message', 'assistant/message', 'tool/result'])

export function hasSystemHead(session) {
  try {
    const nodes = session.surface?.nodes
    if (nodes !== undefined) {
      if (nodes.length === 0) return false
      const event = typeof session.eventAt === 'function'
        ? session.eventAt(nodes[0])
        : session.snapshotEvents?.().find((item) => item.seq === nodes[0])
      return event?.type === 'system/message'
    }
    const events = typeof session.snapshotEvents === 'function' ? session.snapshotEvents() : session.events
    if (!Array.isArray(events)) return false
    return events.find((event) => SURFACE_TYPES.has(event.type))?.type === 'system/message'
  } catch {
    return false
  }
}

export function recordMessage(agent, message) {
  if (agent.status === 'idle' && typeof agent.session?.append === 'function' && hasSystemHead(agent.session)) {
    agent.session.append('user/message', message, { surfaceOp: 'append' })
  } else if (typeof agent.inject === 'function') {
    agent.inject(message)
  } else if (typeof agent.send === 'function') {
    agent.send(message, 'next-step', false)
  } else {
    throw new Error('The session cannot record messages.')
  }
}

export async function storedTitle(ctx, sessionId) {
  try {
    const snapshot = await ctx.get('sessionQuery')?.readTitleSnapshot(sessionId)
    const title = snapshot?.title?.title
    return typeof title === 'string' && title.trim().length > 0 ? title.trim() : undefined
  } catch {
    return undefined
  }
}

export async function recentAssistantTexts(ctx, sessionId, limit) {
  const texts = []
  try {
    const surface = await ctx.get('sessionQuery')?.readSurface(sessionId)
    const events = surface?.events ?? []
    for (let index = events.length - 1; index >= 0 && texts.length < limit; index -= 1) {
      const event = events[index]
      if (event?.type !== 'assistant/message') continue
      const message = event.data?.message ?? event.data
      const content = Array.isArray(message?.content) ? message.content : []
      const text = content.filter((block) => block?.type === 'text').map((block) => block.text).join('\n').trim()
      if (text.length > 0) texts.push(text)
    }
  } catch {
  }
  return texts
}

export function listWorkspaces(ctx) {
  try {
    const registry = ctx.get('workspaceRegistry')
    return (registry?.list() ?? []).map((workspace) => ({
      id: workspace.id,
      title: workspace.title,
      path: workspaceDirectory(registry, workspace),
      sessionIds: workspace.sessionIds,
    }))
  } catch {
    return []
  }
}

export async function sessionsInWorkspace(ctx, workspace, limit, signal) {
  const query = ctx.get('sessionQuery')
  if (query === undefined) return []
  const registry = ctx.get('workspaceRegistry')
  const archived = new Set(registry?.archivedSessionIds ?? [])
  const directory = workspace === undefined ? undefined : workspaceDirectory(registry, workspace)
  const records = await query.listSessions(signal)
  return records
    .filter((record) => !archived.has(record.header.id))
    .filter((record) => record.header?.origin !== 'subagent')
    .filter((record) => workspace === undefined
      || (workspace.sessionIds ?? []).includes(record.header.id)
      || (directory !== undefined && record.header.cwd === directory))
    .sort((left, right) => (right.header.createdAt ?? 0) - (left.header.createdAt ?? 0))
    .slice(0, limit)
}

const ACCESS_MODES = {
  'workspace-write': ['workspace-write', 'ask'],
  'danger-full-access': ['danger-full-access', 'never'],
  'read-only': ['read-only', 'ask'],
}

export function appendAccessMode(session, value) {
  const spec = ACCESS_MODES[value]
  if (spec === undefined) return false
  session.append('permission/preset', { preset: value })
  session.append('sandbox/mode', { mode: spec[0] })
  session.append('approval/policy', { policy: spec[1] })
  return true
}
