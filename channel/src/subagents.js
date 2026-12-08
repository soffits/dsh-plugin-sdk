import { messageAnswer } from './answer.js'

const EDIT_DELAY_MS = 1500
const TICK_MS = 60_000
const MAX_DEPTH = 8
const LIST_LIMIT = 8
const FULL_LIMIT = 6
const LINE_CAP = 6
const NAME_MAX = 28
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

function isFailed(entry) {
  return entry.endedAt !== undefined && failed(entry.stopReason)
}

function isDone(entry) {
  return entry.endedAt !== undefined && !failed(entry.stopReason)
}

function boardLine(entry, now, withModel) {
  const indent = entry.depth > 1 ? `${'  '.repeat(entry.depth - 2)}↳ ` : ''
  const parts = [clip(entry.label, NAME_MAX)]
  if (withModel && entry.model) parts.push(entry.model)
  if (entry.endedAt === undefined) {
    parts.push(formatElapsed(now - entry.startedAt, false))
    return `${indent}⏳ ${parts.join(' · ')}`
  }
  parts.push(formatElapsed(entry.endedAt - entry.startedAt, true))
  if (failed(entry.stopReason)) parts.push(reasonText(entry.stopReason))
  return `${indent}${failed(entry.stopReason) ? '✗' : '✓'} ${parts.join(' · ')}`
}

export function boardText(entries, now, tr = (en) => en) {
  const running = entries.filter((entry) => entry.endedAt === undefined).length
  const failures = entries.filter(isFailed).length
  const total = entries.length
  const models = new Set(entries.map((entry) => entry.model).filter(Boolean))
  const sharedModel = models.size === 1 ? [...models][0] : ''
  const noun = tr(total === 1 ? 'subagent' : 'subagents', 'субагент(ов)', '个子代理')
  let head
  if (running > 0) head = `🤖 ${total} ${noun} · ${running} ${tr('running', 'работают', '运行中')}`
  else if (failures > 0) head = `🤖 ${total} ${noun} · ${tr('done', 'готово', '已结束')}, ${failures} ${tr('failed', 'с ошибкой', '失败')}`
  else head = `🤖 ${total} ${noun} · ${tr('all done', 'все готовы', '全部完成')}`
  if (sharedModel) head += ` · ${sharedModel}`
  const folded = total > FULL_LIMIT
  const listed = []
  entries.forEach((entry, index) => {
    if (!folded || !isDone(entry)) listed.push(index)
  })
  const foldedDone = total - listed.length
  let visible = listed
  if (listed.length > LINE_CAP) {
    const rank = (index) => (entries[index].endedAt === undefined ? 0 : 1)
    const keep = new Set([...listed].sort((left, right) => rank(left) - rank(right) || left - right).slice(0, LINE_CAP))
    visible = listed.filter((index) => keep.has(index))
  }
  const lines = visible.map((index) => boardLine(entries[index], now, !sharedModel))
  const hidden = listed.length - visible.length
  if (hidden > 0) lines.push(tr(`+${hidden} more`, `+${hidden} ещё`, `另有 ${hidden} 个`))
  if (foldedDone > 0 && listed.length > 0) lines.push(tr(`✓ ${foldedDone} done`, `✓ ${foldedDone} готово`, `✓ ${foldedDone} 个已完成`))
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
  if (minutes < 1) return tr('just now', 'только что', '刚刚')
  if (minutes < 60) return tr(`${minutes}m ago`, `${minutes} мин назад`, `${minutes} 分钟前`)
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return tr(`${hours}h ago`, `${hours} ч назад`, `${hours} 小时前`)
  const days = Math.floor(hours / 24)
  return tr(`${days}d ago`, `${days} дн назад`, `${days} 天前`)
}

const STATE_ICONS = { running: '⏳', done: '✓', failed: '✗', interrupted: '⚠️', idle: '•' }

export function agentsListText(rows, total, now, tr = (en) => en) {
  if (rows.length === 0) return tr('This session has started no subagents.', 'Эта сессия не запускала субагентов.', '这个会话还没有启动过子代理。')
  const head = total > rows.length
    ? tr(`🤖 Subagents (latest ${rows.length} of ${total}):`, `🤖 Субагенты (последние ${rows.length} из ${total}):`, `🤖 子代理（最近 ${rows.length} 个，共 ${total} 个）：`)
    : tr('🤖 Subagents:', '🤖 Субагенты:', '🤖 子代理：')
  const states = {
    running: tr('running', 'работает', '运行中'),
    done: tr('done', 'готово', '已完成'),
    failed: tr('failed', 'ошибка', '失败'),
    interrupted: tr('interrupted', 'прерван', '已中断'),
    idle: tr('idle', 'ожидает', '空闲'),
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
      label: tr(`subagent ${info.id.slice(0, 8)}`, `субагент ${info.id.slice(0, 8)}`, `子代理 ${info.id.slice(0, 8)}`),
      labelKnown: false,
      model: '',
      depth,
      runId: info.runId ?? info.id,
      startedAt: now(),
      endedAt: undefined,
      stopReason: undefined,
    }
    const earlier = board.entries.get(info.id)
    if (earlier !== undefined) {
      entry.label = earlier.label
      entry.labelKnown = earlier.labelKnown
      entry.model = earlier.model
    }
    board.entries.set(info.id, entry)
    schedule(board)
    const model = await Promise.resolve(modelOf(info.id)).catch(() => undefined)
    if (typeof model === 'string' && model.length > 0) entry.model = model
  }

  function onEnd(info) {
    for (const board of open.values()) {
      const entry = board.entries.get(info?.id)
      if (entry === undefined || entry.endedAt !== undefined) continue
      if (entry.runId !== (info.runId ?? info.id)) continue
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
      found.push({ id: child.id, label: childName(child), createdAt: child.createdAt, depth })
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

function childName(child) {
  for (const value of [child?.name, child?.label]) {
    if (typeof value === 'string' && value.trim().length > 0) return value.trim()
  }
  return undefined
}

async function readChildren(ctx, parentId) {
  const query = ctx.get('sessionQuery')
  if (typeof parentId !== 'string' || typeof query?.observeSession !== 'function') return []
  let observation
  try {
    observation = await query.observeSession(parentId)
    const catalog = observation?.projections?.values?.subagentCatalog
    return Array.isArray(catalog) ? [...catalog] : []
  } finally {
    observation?.[Symbol.dispose]?.()
  }
}

export async function subagentLabel(ctx, parentId, childId) {
  const children = await readChildren(ctx, parentId).catch(() => undefined)
  return childName(children?.find((child) => child.id === childId))
}

export async function subagentsText(ctx, sessionId, tr = (en) => en) {
  if (typeof ctx.get('sessionQuery')?.observeSession !== 'function') return undefined
  const agents = ctx.get('agents')
  const isRunning = (id) => agents?.get(id)?.status === 'running'
  const { rows, total } = await collectSubagents((id) => readChildren(ctx, id), sessionId, isRunning)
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
    return { ...row, label: row.label || tr(`subagent ${String(row.id).slice(0, 8)}`, `субагент ${String(row.id).slice(0, 8)}`, `子代理 ${String(row.id).slice(0, 8)}`), model, state, elapsedMs, report: reportOf(events) }
  }))
  return agentsListText(detailed, total, now, tr)
}
