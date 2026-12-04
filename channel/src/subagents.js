import { messageAnswer } from './answer.js'

const EDIT_DELAY_MS = 1500
const TICK_MS = 60_000
const MAX_DEPTH = 8
const LIST_LIMIT = 8
const MAX_LINES = 25
const LABEL_MAX = 60
const REPORT_MAX = 240

function clip(text, max) {
  const value = String(text ?? '')
  return value.length <= max ? value : `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`
}

export function formatElapsed(ms, precise) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  if (hours > 0) return `${hours}h ${minutes % 60}m`
  if (!precise) return minutes < 1 ? '<1m' : `${minutes}m`
  if (minutes < 1) return `${seconds}s`
  return `${minutes}m ${seconds % 60}s`
}

function failed(stopReason) {
  return stopReason !== undefined && stopReason !== 'completed'
}

function reasonText(stopReason) {
  return String(stopReason).replace(/[_-]+/gu, ' ')
}

export function boardText(entries, now, tr = (en) => en) {
  const running = entries.filter((entry) => entry.endedAt === undefined).length
  const failures = entries.filter((entry) => entry.endedAt !== undefined && failed(entry.stopReason)).length
  const total = entries.length
  const noun = tr(total === 1 ? 'subagent' : 'subagents', 'субагент(ов)')
  let head
  if (running > 0) head = `🤖 ${total} ${noun} · ${running} ${tr('running', 'работают')}`
  else if (failures > 0) head = `🤖 ${total} ${noun} · ${tr('done', 'готово')}, ${failures} ${tr('failed', 'с ошибкой')}`
  else head = `🤖 ${total} ${noun} · ${tr('all done', 'все готовы')}`
  const lines = entries.map((entry) => {
    const indent = entry.depth > 1 ? `${'  '.repeat(entry.depth - 2)}↳ ` : ''
    const parts = [clip(entry.label, LABEL_MAX)]
    if (entry.model) parts.push(entry.model)
    if (entry.endedAt === undefined) {
      parts.push(formatElapsed(now - entry.startedAt, false))
      return `${indent}⏳ ${parts.join(' · ')}`
    }
    parts.push(formatElapsed(entry.endedAt - entry.startedAt, true))
    if (failed(entry.stopReason)) parts.push(reasonText(entry.stopReason))
    return `${indent}${failed(entry.stopReason) ? '✗' : '✓'} ${parts.join(' · ')}`
  })
  if (lines.length > MAX_LINES) {
    const keep = new Set()
    entries.forEach((entry, index) => { if (entry.endedAt === undefined) keep.add(index) })
    for (let index = entries.length - 1; index >= 0 && keep.size < MAX_LINES - 1; index -= 1) keep.add(index)
    const folded = lines.length - keep.size
    const shown = lines.filter((_line, index) => keep.has(index))
    return [head, `… ${folded} ${tr('earlier finished', 'завершённых ранее')}`, ...shown].join('\n')
  }
  return [head, ...lines].join('\n')
}

function isReportTool(name) {
  return typeof name === 'string' && (name === 'send_message' || name.endsWith('__send_message'))
}

function reportArgument(block) {
  let args = block?.arguments ?? block?.input
  if (typeof args === 'string') {
    try {
      args = JSON.parse(args)
    } catch {
      return ''
    }
  }
  return typeof args?.message === 'string' ? args.message.trim() : ''
}

export function reportOf(events) {
  if (!Array.isArray(events)) return ''
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index]
    if (event?.type !== 'assistant/message') continue
    const message = event.data?.message ?? event.data
    const content = Array.isArray(message?.content) ? message.content : []
    for (let block = content.length - 1; block >= 0; block -= 1) {
      const item = content[block]
      if (item?.type === 'tool-call' && isReportTool(item.name)) {
        const text = reportArgument(item)
        if (text.length > 0) return text
      }
    }
    const answer = messageAnswer(message)
    if (answer.length > 0) return answer
  }
  return ''
}

export function childState({ status, timing }, now) {
  const settled = Number.isFinite(timing?.settledMs) ? timing.settledMs : 0
  const active = timing?.active
  if (status === 'running') {
    return { state: 'running', elapsedMs: active === undefined ? settled : settled + Math.max(0, now - active.since) }
  }
  if (active !== undefined) {
    return { state: status === undefined ? 'interrupted' : 'running', elapsedMs: settled + Math.max(0, (status === undefined ? active.through : now) - active.since) }
  }
  if (timing?.lastTurnCompleted === false) return { state: 'failed', elapsedMs: settled }
  if (timing?.lastTurnCompleted === true) return { state: 'done', elapsedMs: settled }
  return { state: 'idle', elapsedMs: settled }
}

function ageText(createdAt, now, tr = (en) => en) {
  if (!Number.isFinite(createdAt)) return ''
  const minutes = Math.max(0, Math.floor((now - createdAt) / 60_000))
  if (minutes < 1) return tr('just now', 'только что')
  if (minutes < 60) return tr(`${minutes}m ago`, `${minutes} мин назад`)
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return tr(`${hours}h ago`, `${hours} ч назад`)
  return tr(`${Math.floor(hours / 24)}d ago`, `${Math.floor(hours / 24)} дн назад`)
}

const STATE_ICONS = { running: '⏳', done: '✓', failed: '✗', interrupted: '⚠️', idle: '•' }

export function agentsListText(rows, total, now, tr = (en) => en) {
  if (rows.length === 0) return tr('This session has started no subagents.', 'Эта сессия не запускала субагентов.')
  const head = total > rows.length
    ? tr(`🤖 Subagents (latest ${rows.length} of ${total}):`, `🤖 Субагенты (последние ${rows.length} из ${total}):`)
    : tr('🤖 Subagents:', '🤖 Субагенты:')
  const states = {
    running: tr('running', 'работает'),
    done: tr('done', 'готово'),
    failed: tr('failed', 'ошибка'),
    interrupted: tr('interrupted', 'прерван'),
    idle: tr('idle', 'ожидает'),
  }
  const blocks = rows.map((row) => {
    const indent = row.depth > 1 ? '↳ ' : ''
    const facts = [states[row.state] ?? row.state]
    if (row.model) facts.push(row.model)
    if (row.elapsedMs > 0 || row.state === 'running') facts.push(formatElapsed(row.elapsedMs, row.state !== 'running'))
    const age = ageText(row.createdAt, now, tr)
    if (age) facts.push(age)
    const lines = [`${indent}${STATE_ICONS[row.state] ?? '•'} ${clip(row.label, LABEL_MAX)}`, `   ${facts.join(' · ')}`]
    const report = clip(String(row.report ?? '').replace(/\s+/gu, ' ').trim(), REPORT_MAX)
    if (report) lines.push(`   “${report}”`)
    return lines.join('\n')
  })
  return [head, '', blocks.join('\n\n')].join('\n')
}

export function createAgentBoards(deps) {
  const {
    parentOf, topicOf, showsTurn, labelOf, modelOf, post, edit, remove, reportError,
    tr = (en) => en, now = Date.now, delayMs = EDIT_DELAY_MS, tickMs = TICK_MS,
  } = deps
  const open = new Map()
  let disposed = false

  function closeBoard(board) {
    if (open.get(board.topic.key) === board) open.delete(board.topic.key)
    if (board.tick !== undefined) clearInterval(board.tick)
    board.tick = undefined
  }

  function schedule(board) {
    if (disposed || board.timer !== undefined) return
    board.timer = setTimeout(() => {
      board.timer = undefined
      board.chain = board.chain
        .then(() => publish(board))
        .catch((error) => reportError('subagent status', error))
    }, delayMs)
    board.timer.unref?.()
  }

  async function fillLabels(board) {
    await Promise.all([...board.entries.values()].filter((entry) => !entry.labelKnown).map(async (entry) => {
      const label = await Promise.resolve(labelOf(entry.parentId, entry.id)).catch(() => undefined)
      if (typeof label === 'string' && label.trim()) {
        entry.label = label.trim()
        entry.labelKnown = true
      }
    }))
  }

  function displayOrder(board) {
    const entries = [...board.entries.values()]
    const ids = new Set(entries.map((entry) => entry.id))
    const children = new Map()
    for (const entry of entries) {
      const parent = ids.has(entry.parentId) ? entry.parentId : undefined
      if (!children.has(parent)) children.set(parent, [])
      children.get(parent).push(entry)
    }
    const ordered = []
    const seen = new Set()
    const walk = (parent) => {
      for (const entry of children.get(parent) ?? []) {
        if (seen.has(entry)) continue
        seen.add(entry)
        ordered.push(entry)
        walk(entry.id)
      }
    }
    walk(undefined)
    for (const entry of entries) if (!seen.has(entry)) ordered.push(entry)
    return ordered
  }

  function buried(board) {
    return board.messageId !== undefined && board.latestSeen > board.messageId
  }

  async function publish(board) {
    if (disposed) return
    await fillLabels(board)
    const entries = displayOrder(board)
    const done = entries.every((entry) => entry.endedAt !== undefined)
    if (done) closeBoard(board)
    const text = boardText(entries, now(), tr)
    if (!done && buried(board)) {
      await repost(board, text)
      return
    }
    if (text === board.lastText) return
    if (board.messageId !== undefined) {
      const outcome = await edit(board.topic, board.messageId, text)
      if (outcome === 'ok') {
        board.lastText = text
        return
      }
      if (outcome !== 'gone') {
        if (done) {
          await new Promise((resolve) => { setTimeout(resolve, delayMs * 4).unref?.() })
          if (!disposed && (await edit(board.topic, board.messageId, text)) === 'ok') board.lastText = text
        }
        return
      }
      board.messageId = undefined
    }
    await repost(board, text)
  }

  async function repost(board, text) {
    const previous = board.messageId
    const messageId = await post(board.topic, text)
    if (messageId === undefined) return
    board.messageId = messageId
    board.lastText = text
    board.latestSeen = Math.max(board.latestSeen, messageId)
    if (previous !== undefined) await Promise.resolve(remove(board.topic, previous)).catch(() => {})
    if (buried(board) && open.get(board.topic.key) === board) schedule(board)
  }

  async function onStart(info) {
    if (disposed || typeof info?.id !== 'string') return
    const parentId = parentOf(info.id)
    let topic
    let depth = 1
    let current = parentId
    for (let hop = 0; hop < MAX_DEPTH && typeof current === 'string'; hop += 1) {
      topic = topicOf(current)
      if (topic !== undefined) break
      depth += 1
      current = parentOf(current)
    }
    if (topic === undefined) return
    let board = open.get(topic.key)
    if (board === undefined) {
      if (depth === 1 && !showsTurn(topic)) return
      board = { topic, entries: new Map(), messageId: undefined, lastText: undefined, latestSeen: 0, timer: undefined, tick: undefined, chain: Promise.resolve() }
      open.set(topic.key, board)
      board.tick = setInterval(() => schedule(board), tickMs)
      board.tick.unref?.()
    }
    const entry = {
      id: info.id,
      parentId,
      label: tr(`subagent ${info.id.slice(0, 8)}`, `субагент ${info.id.slice(0, 8)}`),
      labelKnown: false,
      model: '',
      depth,
      startedAt: now(),
      endedAt: undefined,
      stopReason: undefined,
    }
    board.entries.set(info.runId ?? info.id, entry)
    schedule(board)
    const model = await Promise.resolve(modelOf(info.id)).catch(() => undefined)
    if (typeof model === 'string' && model.length > 0) entry.model = model
  }

  function onEnd(info) {
    const key = info?.runId ?? info?.id
    for (const board of open.values()) {
      const entry = board.entries.get(key)
      if (entry === undefined || entry.endedAt !== undefined) continue
      entry.endedAt = now()
      entry.stopReason = info.stopReason
      schedule(board)
      return
    }
  }

  function noteMessage(topicKey, messageId) {
    const board = open.get(topicKey)
    if (board === undefined || !Number.isSafeInteger(messageId)) return
    board.latestSeen = Math.max(board.latestSeen, messageId)
    if (buried(board)) schedule(board)
  }

  function dispose() {
    disposed = true
    for (const board of open.values()) {
      if (board.timer !== undefined) clearTimeout(board.timer)
      if (board.tick !== undefined) clearInterval(board.tick)
    }
    open.clear()
  }

  return { onStart, onEnd, noteMessage, dispose, boards: open }
}

export async function collectSubagents(listChildren, rootId, isRunning, limit = LIST_LIMIT) {
  const found = []
  const seen = new Set([rootId])
  let budget = limit * 4
  const walk = async (parentId, depth) => {
    let children
    try {
      children = await listChildren(parentId)
    } catch {
      return
    }
    if (!Array.isArray(children)) return
    const recent = [...children].sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0))
    for (const child of recent) {
      if (seen.has(child.id)) continue
      seen.add(child.id)
      found.push({ id: child.id, label: child.label, createdAt: child.createdAt, depth })
    }
    for (const child of recent) {
      if (child.mode === 'external' || depth >= MAX_DEPTH) continue
      if (budget <= 0 && !isRunning(child.id)) continue
      budget -= 1
      await walk(child.id, depth + 1)
    }
  }
  await walk(rootId, 1)
  found.sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0))
  const running = found.filter((row) => isRunning(row.id))
  const rows = [...running, ...found.filter((row) => !isRunning(row.id)).slice(0, Math.max(0, limit - running.length))]
  rows.sort((left, right) => (right.createdAt ?? 0) - (left.createdAt ?? 0))
  return { rows, total: found.length }
}

export async function subagentLabel(ctx, parentId, childId) {
  if (typeof parentId !== 'string') return undefined
  const children = await ctx.get('subagents')?.listChildren(parentId).catch(() => undefined)
  const label = Array.isArray(children) ? children.find((child) => child.id === childId)?.label : undefined
  return typeof label === 'string' && label.trim().length > 0 ? label.trim() : undefined
}

export async function subagentsText(ctx, sessionId, tr = (en) => en) {
  const subagents = ctx.get('subagents')
  if (typeof subagents?.listChildren !== 'function') return undefined
  const agents = ctx.get('agents')
  const isRunning = (id) => agents?.get(id)?.status === 'running'
  const { rows, total } = await collectSubagents((id) => subagents.listChildren(id), sessionId, isRunning)
  const now = Date.now()
  const query = ctx.get('sessionQuery')
  const detailed = await Promise.all(rows.map(async (row) => {
    let timing
    let model
    let observation
    try {
      observation = await query?.observeSession(row.id)
      const values = observation?.projections?.values
      timing = values?.subagentTiming
      const selection = values?.modelSelection
      model = (selection?.next ?? selection?.pending ?? selection?.lastUsed)?.model
    } catch {
    } finally {
      observation?.[Symbol.dispose]?.()
    }
    const live = agents?.get(row.id)
    if (typeof live?.model?.current === 'function') model = live.model.current()?.model ?? model
    let events = []
    try {
      events = (await query?.readSurface(row.id))?.events ?? []
    } catch {
    }
    const { state, elapsedMs } = childState({ status: live?.status, timing }, now)
    return { ...row, label: (typeof row.label === 'string' ? row.label.trim() : '') || `subagent ${String(row.id).slice(0, 8)}`, model, state, elapsedMs, report: reportOf(events) }
  }))
  return agentsListText(detailed, total, now, tr)
}
