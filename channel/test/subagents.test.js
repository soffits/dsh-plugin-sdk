import assert from 'node:assert/strict'
import test from 'node:test'
import { agentsListText, boardText, childState, collectSubagents, createAgentBoards, formatElapsed, reportOf, runningSubagents, subagentLabel, subagentProgress, subagentsText } from '../src/subagents.js'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

test('elapsed times: whole minutes while running, seconds once finished', () => {
  assert.equal(formatElapsed(20_000, false), '<1m')
  assert.equal(formatElapsed(185_000, false), '3m')
  assert.equal(formatElapsed(20_000, true), '20s')
  assert.equal(formatElapsed(134_000, true), '2m 14s')
  assert.equal(formatElapsed(3_900_000, true), '1h 5m')
})

const kid = (label, extra = {}) => ({ label, model: '', depth: 1, startedAt: 0, endedAt: undefined, stopReason: undefined, ...extra })

test('the board lists each subagent with time, and marks failures; a shared model is named once', () => {
  const start = 1_000_000
  const entries = [
    kid('Research prices', { model: 'claude-opus-5-5', startedAt: start, endedAt: start + 134_000, stopReason: 'completed' }),
    kid('Check stock', { model: 'claude-opus-5-5', depth: 2, startedAt: start, endedAt: start + 20_000, stopReason: 'max_tokens' }),
    kid('Compare reviews', { model: 'claude-opus-5-5', startedAt: start }),
  ]
  assert.equal(boardText(entries, start + 185_000), [
    '🤖 3 subagents · 1 running · claude-opus-5-5',
    '✓ Research prices · 2m 14s',
    '↳ ✗ Check stock · 20s · max tokens',
    '⏳ Compare reviews · 3m',
  ].join('\n'))
  entries[2].endedAt = start + 200_000
  entries[2].stopReason = 'completed'
  assert.equal(boardText(entries, start + 300_000).split('\n')[0], '🤖 3 subagents · done, 1 failed · claude-opus-5-5')
  assert.equal(boardText([{ ...entries[0], model: '' }], start), '🤖 1 subagent · all done\n✓ Research prices · 2m 14s')
})

test('lines carry their own model when the subagents run on different ones', () => {
  const entries = [kid('One', { model: 'model-a' }), kid('Two', { model: 'model-b' })]
  assert.equal(boardText(entries, 0), '🤖 2 subagents · 2 running\n⏳ One · model-a · <1m\n⏳ Two · model-b · <1m')
})

test('many subagents fold the finished ones into one line and keep running and failed lines', () => {
  const entries = Array.from({ length: 12 }, (_, index) => kid(`job ${index}`, { model: 'm', endedAt: 1000, stopReason: 'completed' }))
  entries[3] = kid('job 3', { model: 'm' })
  entries[7] = kid('job 7', { model: 'm', endedAt: 1000, stopReason: 'cancelled' })
  assert.equal(boardText(entries, 61_000), [
    '🤖 12 subagents · 1 running · m',
    '⏳ job 3 · 1m',
    '✗ job 7 · 1s · cancelled',
    '✓ 10 done',
  ].join('\n'))
})

test('a finished crowd is just the header, so the card stays small', () => {
  const entries = Array.from({ length: 9 }, (_, index) => kid(`job ${index}`, { model: 'm', endedAt: 1000, stopReason: 'completed' }))
  assert.equal(boardText(entries, 5000), '🤖 9 subagents · all done · m')
})

test('the card shows at most six lines, running ones first, and says how many are left out', () => {
  const entries = Array.from({ length: 10 }, (_, index) => kid(`job ${index}`, { endedAt: index < 3 ? 1000 : undefined, stopReason: index < 3 ? 'error' : undefined }))
  const lines = boardText(entries, 1000).split('\n')
  assert.equal(lines.length, 1 + 6 + 1)
  assert.equal(lines[0], '🤖 10 subagents · 7 running')
  assert.deepEqual(lines.slice(1, 7), ['3', '4', '5', '6', '7', '8'].map((n) => `⏳ job ${n} · <1m`))
  assert.equal(lines.at(-1), '+4 more')
})

test('long names are clipped and the card speaks all three bot languages', () => {
  const entries = [kid('a-very-long-agent-name-that-would-wrap-on-a-phone-screen', { startedAt: 0 }), kid('b', { endedAt: 5000, stopReason: 'error' })]
  const english = boardText(entries, 0)
  assert.match(english.split('\n')[1], /^⏳ .{27}… · <1m$/u)
  const russian = boardText(entries, 0, (_en, ru) => ru)
  assert.match(russian.split('\n')[0], /^🤖 2 субагент\(ов\) · 1 работают$/u)
  const chinese = boardText(entries, 0, (en, _ru, zh) => zh ?? en)
  assert.equal(chinese.split('\n')[0], '🤖 2 个子代理 · 1 运行中')
  const crowd = Array.from({ length: 9 }, (_, index) => kid(`j${index}`, { endedAt: index === 0 ? undefined : 1, stopReason: 'completed' }))
  assert.equal(boardText(crowd, 0, (en, _ru, zh) => zh ?? en).split('\n').at(-1), '✓ 8 个已完成')
  assert.equal(boardText(crowd, 0, (_en, ru) => ru).split('\n').at(-1), '✓ 8 готово')
})

test('the last report is the newest message sent to the parent or tool-free answer', () => {
  const sendCall = (message) => ({ type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Reporting now.' }, { type: 'tool-call', name: 'send_message', arguments: JSON.stringify({ agent_id: 'p', message }) }] } } })
  const answer = (text) => ({ type: 'assistant/message', data: { message: { content: [{ type: 'text', text }] } } })
  const toolOnly = { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Reading files.' }, { type: 'tool-call', name: 'bash', arguments: '{}' }] } } }
  assert.equal(reportOf([answer('early answer'), sendCall('Found three stores.'), toolOnly]), 'Found three stores.')
  assert.equal(reportOf([sendCall('progress'), answer('Final: all done.')]), 'Final: all done.')
  assert.equal(reportOf([{ type: 'assistant/message', data: { message: { content: [{ type: 'tool-call', name: 'mcp__dsh__send_message', arguments: { message: 'prefixed tool' } }] } } }]), 'prefixed tool')
  assert.equal(reportOf([toolOnly]), '')
})

test('a listed subagent is running, done, failed, or interrupted by a restart', () => {
  const now = 10_000_000
  assert.deepEqual(childState({ status: 'running', timing: { settledMs: 1000, active: { since: now - 60_000, through: now } } }, now), { state: 'running', elapsedMs: 61_000 })
  assert.deepEqual(childState({ status: undefined, timing: { settledMs: 90_000, lastTurnCompleted: true } }, now), { state: 'done', elapsedMs: 90_000 })
  assert.deepEqual(childState({ status: 'idle', timing: { settledMs: 5000, lastTurnCompleted: false } }, now), { state: 'failed', elapsedMs: 5000 })
  assert.deepEqual(childState({ status: undefined, timing: { settledMs: 0, active: { since: now - 300_000, through: now - 120_000 } } }, now), { state: 'interrupted', elapsedMs: 180_000 })
})

test('/agents collects nested subagents, newest first, and always keeps running ones', async () => {
  const catalogs = new Map([
    ['root', Array.from({ length: 12 }, (_, index) => ({ id: `c${index}`, label: `child ${index}`, createdAt: 1000 + index, mode: 'one-shot' }))],
    ['c11', [{ id: 'g1', label: 'grandchild', createdAt: 2000, mode: 'one-shot' }]],
  ])
  const { rows, total } = await collectSubagents(async (id) => catalogs.get(id) ?? [], 'root', (id) => id === 'c0', 4)
  assert.equal(total, 13)
  assert.deepEqual(rows.map((row) => row.id), ['g1', 'c11', 'c10', 'c0'])
  assert.equal(rows[0].depth, 2)
})

test('/agents text shows state, model, time, age and the start of the report', () => {
  const now = 10_000_000
  const text = agentsListText([
    { label: 'Research prices', model: 'claude-opus-5-5', depth: 1, state: 'running', elapsedMs: 240_000, createdAt: now - 300_000, report: '' },
    { label: 'Check stock', model: 'deepseek-flash', depth: 2, state: 'done', elapsedMs: 75_000, createdAt: now - 7_200_000, report: `Found 3 stores\nwith it. ${'x'.repeat(400)}` },
  ], 12, now)
  const lines = text.split('\n')
  assert.equal(lines[0], '🤖 Subagents (latest 2 of 12):')
  assert.equal(lines[2], '⏳ Research prices')
  assert.equal(lines[3], '   running · claude-opus-5-5 · 4m · 5m ago')
  assert.equal(lines[5], '↳ ✓ Check stock')
  assert.equal(lines[6], '   done · deepseek-flash · 1m 15s · 2h ago')
  assert.match(lines[7], /^ {3}“Found 3 stores with it\. x+…”$/u)
  assert.ok(lines[7].length < 260)
  assert.equal(agentsListText([], 0, now), 'This session has started no subagents.')
})

function makeBoards({ delayMs = 20, tickMs = 60_000, edit, running = [], progress = new Map(), saved = new Map() } = {}) {
  const parents = new Map()
  const topics = new Map()
  const labels = new Map()
  const posts = []
  const edits = []
  const removed = []
  let clock = 1_000_000
  let nextId = 500
  const boards = createAgentBoards({
    parentOf: (id) => parents.get(id),
    topicOf: (id) => topics.get(id),
    showsTurn: (topic) => topic.busy,
    labelOf: async (_parent, child) => labels.get(child),
    modelOf: async () => 'claude-opus-5-5',
    post: async (topic, text) => {
      nextId += 10
      posts.push({ topic: topic.key, id: nextId, text })
      return nextId
    },
    edit: async (topic, messageId, text) => {
      const outcome = edit?.(messageId, text) ?? 'ok'
      edits.push({ topic: topic.key, id: messageId, text, outcome })
      return outcome
    },
    remove: async (topic, messageId) => { removed.push({ topic: topic.key, id: messageId }) },
    reportError: (scope, error) => { throw new Error(`${scope}: ${error}`) },
    runningOf: async (id) => (id === 'root' ? running : []),
    progressOf: async (id) => progress.get(id),
    save: (topic, card) => { if (card === undefined) saved.delete(topic.key); else saved.set(topic.key, structuredClone(card)) },
    now: () => clock,
    delayMs,
    tickMs,
  })
  const topic = { key: '100:7001', busy: true, turn: 1 }
  topics.set('root', topic)
  return {
    boards, parents, topics, labels, posts, edits, removed, topic, running, progress, saved,
    advance: (ms) => { clock += ms },
    child: (id, parent, label) => { parents.set(id, parent); if (label) labels.set(id, label) },
  }
}

test('subagents share one status card, edited as they start and finish', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root', 'Research prices')
    t.child('b', 'root', 'Check stock')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await t.boards.onStart({ runId: 'r2', id: 'b' })
    await wait(60)
    assert.equal(t.posts.length, 1, 'starts close together share one message')
    assert.equal(t.posts[0].text, '🤖 2 subagents · 2 running · claude-opus-5-5\n⏳ Research prices · <1m\n⏳ Check stock · <1m')
    t.advance(30_000)
    t.boards.onEnd({ runId: 'r1', id: 'a', stopReason: 'completed' })
    await wait(60)
    assert.equal(t.edits.length, 1)
    assert.equal(t.edits[0].id, t.posts[0].id)
    assert.equal(t.edits[0].text, '🤖 2 subagents · 1 running · claude-opus-5-5\n✓ Research prices · 30s\n⏳ Check stock · <1m')
    t.boards.onEnd({ runId: 'r2', id: 'b', stopReason: 'cancelled' })
    await wait(60)
    assert.equal(t.edits.at(-1).text, '🤖 2 subagents · done, 1 failed · claude-opus-5-5\n✓ Research prices · 30s\n✗ Check stock · 30s · cancelled')
    assert.equal(t.boards.boards.size, 0, 'a finished card is frozen')
    t.child('c', 'root', 'Summarize')
    await t.boards.onStart({ runId: 'r3', id: 'c' })
    await wait(60)
    assert.equal(t.posts.length, 2)
    assert.equal(t.edits.length, 2, 'the frozen message is not touched again')
  } finally {
    t.boards.dispose()
  }
})

test('nested subagents join their ancestor\'s board, even after the turn ended', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root', 'Plan the trip')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await wait(60)
    t.topic.busy = false
    t.child('g', 'a', 'Find flights')
    await t.boards.onStart({ runId: 'r2', id: 'g' })
    await wait(60)
    assert.equal(t.posts.length, 1)
    assert.equal(t.edits.at(-1).text, '🤖 2 subagents · 2 running · claude-opus-5-5\n⏳ Plan the trip · <1m\n↳ ⏳ Find flights · <1m')
  } finally {
    t.boards.dispose()
  }
})

test('subagents of unbound sessions or of turns the topic is not showing stay quiet', async () => {
  const t = makeBoards()
  try {
    t.child('x', 'elsewhere', 'Other work')
    await t.boards.onStart({ runId: 'r1', id: 'x' })
    t.topic.busy = false
    t.child('y', 'root', 'Web turn work')
    await t.boards.onStart({ runId: 'r2', id: 'y' })
    await wait(60)
    assert.equal(t.posts.length, 0)
    assert.equal(t.boards.boards.size, 0)
  } finally {
    t.boards.dispose()
  }
})

test('subagents started in later turns join the running card instead of opening another', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root', 'Long research')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await wait(60)
    t.topic.turn = 2
    t.child('b', 'root', 'Quick check')
    await t.boards.onStart({ runId: 'r2', id: 'b' })
    await wait(60)
    assert.equal(t.posts.length, 1, 'one card per topic')
    assert.equal(t.edits.at(-1).text, '🤖 2 subagents · 2 running · claude-opus-5-5\n⏳ Long research · <1m\n⏳ Quick check · <1m')
    t.topic.busy = false
    t.child('c', 'root', 'Background sweep')
    await t.boards.onStart({ runId: 'r3', id: 'c' })
    await wait(60)
    assert.equal(t.posts.length, 1)
    assert.match(t.edits.at(-1).text, /^🤖 3 subagents · 3 running · claude-opus-5-5\n/u)
  } finally {
    t.boards.dispose()
  }
})

test('a running card follows new messages to the bottom of the topic, once per burst', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root', 'Research prices')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await wait(60)
    const first = t.posts[0].id
    t.boards.noteMessage(t.topic.key, first - 3)
    t.boards.noteMessage('100:9999', first + 50)
    t.boards.noteMessage(t.topic.key, first)
    await wait(60)
    assert.equal(t.posts.length, 1)
    t.boards.noteMessage(t.topic.key, first + 1)
    t.boards.noteMessage(t.topic.key, first + 2)
    await wait(60)
    assert.equal(t.posts.length, 2)
    assert.equal(t.posts[1].text, t.posts[0].text)
    assert.deepEqual(t.removed, [{ topic: t.topic.key, id: first }])
    assert.equal(t.edits.length, 0, 'moving is a new message, not an edit')
    t.boards.onEnd({ runId: 'r1', id: 'a', stopReason: 'completed' })
    await wait(60)
    assert.equal(t.edits.at(-1).id, t.posts[1].id)
  } finally {
    t.boards.dispose()
  }
})

test('a finished card stays where it is as the final state', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root', 'Research prices')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await wait(60)
    t.boards.onEnd({ runId: 'r1', id: 'a', stopReason: 'completed' })
    t.boards.noteMessage(t.topic.key, t.posts[0].id + 1)
    await wait(60)
    assert.equal(t.posts.length, 1)
    assert.equal(t.removed.length, 0)
    assert.match(t.edits.at(-1).text, /^🤖 1 subagent · all done · claude-opus-5-5\n✓ Research prices/u)
    t.boards.noteMessage(t.topic.key, t.posts[0].id + 2)
    await wait(60)
    assert.equal(t.posts.length, 1)
    assert.equal(t.boards.boards.size, 0)
  } finally {
    t.boards.dispose()
  }
})

test('a nested subagent is listed right under its parent, indented', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root', 'Plan the trip')
    t.child('b', 'root', 'Check the budget')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await t.boards.onStart({ runId: 'r2', id: 'b' })
    t.child('g', 'a', 'Find flights')
    t.child('h', 'g', 'Compare fares')
    await t.boards.onStart({ runId: 'r3', id: 'g' })
    await t.boards.onStart({ runId: 'r4', id: 'h' })
    await wait(60)
    assert.equal(t.posts.at(-1).text, [
      '🤖 4 subagents · 4 running · claude-opus-5-5',
      '⏳ Plan the trip · <1m',
      '↳ ⏳ Find flights · <1m',
      '  ↳ ⏳ Compare fares · <1m',
      '⏳ Check the budget · <1m',
    ].join('\n'))
  } finally {
    t.boards.dispose()
  }
})

test('a running board is refreshed by its tick only when the shown time changes', async () => {
  const t = makeBoards({ tickMs: 40 })
  try {
    t.child('a', 'root', 'Research prices')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await wait(30)
    assert.equal(t.posts.length, 1)
    await wait(110)
    assert.equal(t.edits.length, 0, 'same minute, no edit')
    t.advance(120_000)
    await wait(110)
    assert.equal(t.edits.length, 1)
    assert.match(t.edits[0].text, /· 2m$/u)
  } finally {
    t.boards.dispose()
  }
})

test('a deleted status message is replaced; a failed edit waits for the next change', async () => {
  let outcome = 'failed'
  const t = makeBoards({ edit: () => outcome })
  try {
    t.child('a', 'root', 'One')
    t.child('b', 'root', 'Two')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await wait(60)
    await t.boards.onStart({ runId: 'r2', id: 'b' })
    await wait(60)
    assert.equal(t.posts.length, 1, 'a failed edit sends nothing new')
    outcome = 'gone'
    t.boards.onEnd({ runId: 'r1', id: 'a', stopReason: 'completed' })
    await wait(60)
    assert.equal(t.posts.length, 2, 'a message that is gone is sent again')
    assert.match(t.posts[1].text, /✓ One/u)
  } finally {
    t.boards.dispose()
  }
})

test('a subagent that runs again keeps one line, with the time of its current run', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root', 'burrow')
    t.child('b', 'root', 'nx2a-mac')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await t.boards.onStart({ runId: 'r2', id: 'b' })
    t.advance(120_000)
    t.boards.onEnd({ runId: 'r1', id: 'a', stopReason: 'completed' })
    await wait(60)
    t.advance(60_000)
    await t.boards.onStart({ runId: 'r3', id: 'a' })
    await wait(60)
    assert.equal(t.posts.length, 1)
    assert.equal(t.edits.at(-1).text, '🤖 2 subagents · 2 running · claude-opus-5-5\n⏳ burrow · <1m\n⏳ nx2a-mac · 3m')
    t.boards.onEnd({ runId: 'r1', id: 'a', stopReason: 'cancelled' })
    t.advance(30_000)
    t.boards.onEnd({ runId: 'r3', id: 'a', stopReason: 'completed' })
    await wait(60)
    assert.equal(t.edits.at(-1).text, '🤖 2 subagents · 1 running · claude-opus-5-5\n✓ burrow · 30s\n⏳ nx2a-mac · 3m')
  } finally {
    t.boards.dispose()
  }
})

test('sixteen runs of five subagents are still five lines', async () => {
  const t = makeBoards()
  try {
    const names = ['burrow', 'nx2a-mac', 'prices', 'stock', 'reviews']
    names.forEach((name, index) => t.child(`k${index}`, 'root', name))
    await t.boards.onStart({ runId: 'anchor', id: 'k4' })
    for (let run = 0; run < 4; run += 1) {
      for (let index = 0; index < 4; index += 1) {
        await t.boards.onStart({ runId: `r${run}-${index}`, id: `k${index}` })
        t.boards.onEnd({ runId: `r${run}-${index}`, id: `k${index}`, stopReason: 'completed' })
        await wait(5)
      }
    }
    await t.boards.onStart({ runId: 'last', id: 'k0' })
    await wait(60)
    const lines = (t.edits.at(-1)?.text ?? t.posts.at(-1).text).split('\n')
    assert.equal(lines.length, 1 + 5)
    assert.equal(lines[0], '🤖 5 subagents · 2 running · claude-opus-5-5')
    assert.equal(lines.filter((line) => line.includes('burrow')).length, 1)
  } finally {
    t.boards.dispose()
  }
})

test('a label missing at start is read again before the next edit', async () => {
  const t = makeBoards()
  try {
    t.child('a', 'root')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await wait(60)
    assert.match(t.posts[0].text, /⏳ subagent a · /u)
    t.labels.set('a', 'Named later')
    t.boards.onEnd({ runId: 'r1', id: 'a', stopReason: 'completed' })
    await wait(60)
    assert.match(t.edits.at(-1).text, /✓ Named later · /u)
  } finally {
    t.boards.dispose()
  }
})

test('a subagent is shown by the name it was created with, else its task label, else its id', async () => {
  const catalogs = { root: [
    { id: 'kid-1', mode: 'continuable', name: 'nx2a-mac', label: 'Check the mac build', createdAt: 1 },
    { id: 'kid-2', mode: 'one-shot', label: ' Check prices ', createdAt: 2 },
    { id: 'kid-3', mode: 'one-shot', createdAt: 3 },
  ] }
  const disposed = []
  const ctx = {
    get: (name) => ({
      sessionQuery: {
        observeSession: async (id) => ({ projections: { values: { subagentCatalog: catalogs[id] ?? [] } }, [Symbol.dispose]() { disposed.push(id) } }),
      },
    })[name],
  }
  assert.equal(await subagentLabel(ctx, 'root', 'kid-1'), 'nx2a-mac')
  assert.equal(await subagentLabel(ctx, 'root', 'kid-2'), 'Check prices')
  assert.equal(await subagentLabel(ctx, 'root', 'kid-3'), undefined)
  assert.equal(await subagentLabel(ctx, 'root', 'unknown'), undefined)
  assert.equal(await subagentLabel(ctx, undefined, 'kid-1'), undefined)
  assert.equal(await subagentLabel({ get: () => undefined }, 'root', 'kid-1'), undefined)
  assert.deepEqual(disposed, ['root', 'root', 'root', 'root'])
})

test('/agents reads names, state, model and the last report from the Host', async () => {
  const children = { root: [{ id: 'kid-1', mode: 'continuable', name: 'burrow', label: ' Check prices ', createdAt: 1 }, { id: 'kid-2', mode: 'one-shot', label: '', createdAt: 2 }] }
  const surfaces = { 'kid-1': [{ type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Found three offers.' }] } } }] }
  const ctx = {
    get: (name) => ({
      agents: { get: (id) => (id === 'kid-2' ? { status: 'running', model: { current: () => ({ model: 'model-b' }) } } : undefined) },
      sessionQuery: {
        observeSession: async (id) => ({ projections: { values: id === 'kid-1' ? { subagentTiming: { settledMs: 65_000, lastTurnCompleted: true }, modelSelection: { lastUsed: { model: 'model-a' } } } : id === 'root' ? { subagentCatalog: children.root } : {} }, [Symbol.dispose]() {} }),
        readSurface: async (id) => ({ events: surfaces[id] ?? [] }),
      },
    })[name],
  }
  const text = await subagentsText(ctx, 'root')
  assert.match(text, /⏳ subagent kid-2\n {3}running · model-b/u)
  assert.match(text, /✓ burrow\n {3}done · model-a · 1m 5s · .*\n {3}“Found three offers\.”/u)
  assert.equal(await subagentsText({ get: () => undefined }, 'root'), undefined)
})

const live = (id, extra = {}) => ({ id, parentId: 'root', depth: 1, startedAt: 1_000_000, ...extra })

test('a shown turn lists helpers that are already running, though none starts', async () => {
  const t = makeBoards({ running: [live('a', { startedAt: 1_000_000 - 120_000 })] })
  try {
    t.labels.set('a', 'friend-qr')
    await t.boards.sync('root')
    await wait(60)
    assert.equal(t.posts.length, 1)
    assert.equal(t.posts[0].text, '🤖 1 subagent · 1 running · claude-opus-5-5\n⏳ friend-qr · 2m')
    await t.boards.sync('root')
    t.boards.onEnd({ runId: 'whatever', id: 'a', stopReason: 'completed' })
    await wait(60)
    assert.equal(t.posts.length, 1)
    assert.match(t.edits.at(-1).text, /✓ friend-qr/u)
  } finally {
    t.boards.dispose()
  }
})

test('a helper resumed before the topic shows a turn is on the card once it does', async () => {
  const running = []
  const t = makeBoards({ running })
  try {
    t.topic.busy = false
    t.child('a', 'root', 'friend-qr')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    running.push(live('a'))
    await t.boards.sync('root')
    await wait(60)
    assert.equal(t.posts.length, 0, 'the topic shows nothing')
    t.topic.busy = true
    await t.boards.sync('root')
    await wait(60)
    assert.match(t.posts[0].text, /⏳ friend-qr/u)
  } finally {
    t.boards.dispose()
  }
})

test('after a restart the old message is taken over, and resumed helpers come back on it', async () => {
  const saved = new Map()
  const before = makeBoards({ saved })
  before.child('a', 'root', 'burrow')
  before.child('b', 'root', 'nx2a')
  await before.boards.onStart({ runId: 'r1', id: 'a' })
  await before.boards.onStart({ runId: 'r2', id: 'b' })
  before.advance(180_000)
  before.boards.onEnd({ runId: 'r2', id: 'b', stopReason: 'completed' })
  await wait(60)
  before.boards.dispose()
  const card = saved.get('100:7001')
  assert.equal(card.messageId, 510)

  const running = []
  const t = makeBoards({ saved, running })
  try {
    t.topic.busy = false
    t.advance(240_000)
    await t.boards.restore(t.topic, card, 'root')
    await wait(60)
    assert.equal(t.posts.length, 0)
    assert.equal(t.edits.at(-1).id, 510)
    assert.equal(t.edits.at(-1).text, '🤖 2 subagents · done, 1 interrupted · claude-opus-5-5\n⚠️ burrow · 3m 0s · interrupted\n✓ nx2a · 3m 0s')
    t.child('a', 'root', 'burrow')
    await t.boards.onStart({ runId: 'r3', id: 'a' })
    await wait(60)
    assert.equal(t.posts.length, 0)
    assert.equal(t.edits.at(-1).id, 510)
    assert.equal(t.edits.at(-1).text, '🤖 2 subagents · 1 running · claude-opus-5-5\n⏳ burrow · <1m\n✓ nx2a · 3m 0s')
    t.boards.onEnd({ runId: 'r3', id: 'a', stopReason: 'completed' })
    await wait(60)
    assert.equal(t.boards.boards.size, 0)
    assert.equal(saved.size, 0, 'a finished card is forgotten')
  } finally {
    t.boards.dispose()
  }
})

test('helpers that already run when the old card is taken over are listed at once', async () => {
  const t = makeBoards({ running: [live('a', { startedAt: 1_000_000 })] })
  try {
    t.topic.busy = false
    await t.boards.restore(t.topic, { messageId: 40, savedAt: 1_000_000, entries: [{ id: 'a', parentId: 'root', depth: 1, label: 'burrow', model: '', startedAt: 940_000 }] }, 'root')
    await wait(60)
    assert.equal(t.edits.at(-1).text, '🤖 1 subagent · 1 running · claude-opus-5-5\n⏳ burrow · <1m')
  } finally {
    t.boards.dispose()
  }
})

test('a taken-over card with nothing resumed is frozen at the next shown turn', async () => {
  const saved = new Map([['100:7001', { messageId: 40 }]])
  const t = makeBoards({ saved })
  try {
    t.topic.busy = false
    await t.boards.restore(t.topic, { messageId: 40, savedAt: 1_060_000, entries: [{ id: 'a', parentId: 'root', depth: 1, label: 'burrow', model: '', startedAt: 1_000_000 }] }, 'root')
    await wait(60)
    assert.equal(t.boards.boards.size, 1, 'it waits for the helper to come back')
    t.topic.busy = true
    await t.boards.sync('root')
    await wait(60)
    assert.equal(t.boards.boards.size, 0)
    assert.equal(saved.size, 0)
    assert.equal(t.edits.length, 1)
  } finally {
    t.boards.dispose()
  }
})

test('a line says how far a helper with a todo list is, and nothing for one without', async () => {
  const progress = new Map([['a', { done: 3, total: 5, step: 'compiling the whole project on the Mac' }]])
  const t = makeBoards({ progress, tickMs: 40 })
  try {
    t.child('a', 'root', 'friend-qr')
    t.child('b', 'root', 'plain')
    await t.boards.onStart({ runId: 'r1', id: 'a' })
    await t.boards.onStart({ runId: 'r2', id: 'b' })
    await wait(60)
    assert.equal(t.posts[0].text, '🤖 2 subagents · 2 running · claude-opus-5-5\n⏳ friend-qr · <1m · 3/5 · compiling the whole project o…\n⏳ plain · <1m')
    await wait(100)
    assert.equal(t.edits.length, 0, 'nothing moved, no edit')
    progress.set('a', { done: 4, total: 5, step: '' })
    await wait(100)
    assert.equal(t.edits.length, 1)
    assert.match(t.edits[0].text, /⏳ friend-qr · <1m · 4\/5\n/u)
  } finally {
    t.boards.dispose()
  }
})

test('running helpers of a session come from the live agents, with their depth', async () => {
  const agent = (id, parentSession, status, origin = 'subagent', createdAt = 0) => ({ id, status, session: { header: { origin, parentSession, createdAt } } })
  const all = [
    agent('root', undefined, 'idle', undefined),
    agent('b', 'root', 'running', 'subagent', 2),
    agent('a', 'root', 'idle', 'subagent', 1),
    agent('g', 'a', 'running', 'subagent', 3),
    agent('side', 'root', 'running', 'rewind'),
    agent('other', 'elsewhere', 'running'),
  ]
  const ctx = {
    get: (name) => ({
      agents: { list: () => all, get: (id) => all.find((item) => item.id === id) },
      sessionQuery: { observeSession: async (id) => ({ projections: { values: id === 'b' ? { subagentTiming: { settledMs: 0, active: { since: 5000 } } } : {} }, [Symbol.dispose]() {} }) },
    })[name],
  }
  assert.deepEqual(await runningSubagents(ctx, 'root'), [
    { id: 'b', parentId: 'root', depth: 1, startedAt: 5000 },
    { id: 'g', parentId: 'a', depth: 2, startedAt: undefined },
  ])
})

test('progress counts a todo list and names the step being worked', async () => {
  const lists = {
    a: [{ content: 'read', status: 'completed' }, { content: 'compile\non the Mac', status: 'in_progress' }, { content: 'ship', status: 'pending' }],
    b: null,
  }
  const ctx = { get: () => ({ observeSession: async (id) => ({ projections: { values: { todos: lists[id] } }, [Symbol.dispose]() {} }) }) }
  assert.deepEqual(await subagentProgress(ctx, 'a'), { done: 1, total: 3, step: 'compile on the Mac' })
  assert.equal(await subagentProgress(ctx, 'b'), undefined)
  assert.equal(await subagentProgress({ get: () => undefined }, 'a'), undefined)
})
