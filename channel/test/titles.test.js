import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chatName, chatTitle, requestChatName, syncChatTitle } from '../src/titles.js'
import { makeTitleService } from '../testing.js'

const BASE = chatTitle('Telegram', 'Ann', 'Support')

let sessions = 0

function chat({ header = {}, events = [], route = { config: { provider: 'p', model: 'm' } } } = {}) {
  return {
    id: `s${sessions += 1}`,
    header,
    events,
    snapshotEvents() { return this.events },
    requestHeader: () => route,
    append(type, data) { this.events.push({ type, data, seq: this.events.length + 1 }) },
  }
}

function say(session, text) {
  session.append('user/message', { source: { kind: 'user' }, content: [{ type: 'text', text }] })
}

function name(session, title) {
  session.append('session/title-llm-request', {})
  session.append('session/title', { title, messageSeqs: [1], source: { kind: 'provider', provider: 'llm' } })
}

const settle = () => new Promise((resolve) => setImmediate(resolve))

test('a chat without a title gets its base pinned', () => {
  const service = makeTitleService()
  const session = chat()
  assert.equal(syncChatTitle({ service, session, base: BASE }), 'Telegram-Ann-Support')
  assert.deepEqual(service.get(session), { title: 'Telegram-Ann-Support', messageSeqs: [], source: { kind: 'user' } })
})

test('the name goes behind the base once, and survives a restart', async () => {
  const service = makeTitleService()
  const session = chat()
  syncChatTitle({ service, session, base: BASE })
  say(session, 'the login test is flaky')
  requestChatName({ service, session, base: BASE })
  requestChatName({ service, session, base: BASE })
  await settle()
  assert.deepEqual(service.refreshed, [session.id])
  assert.equal(syncChatTitle({ service, session, base: BASE }), undefined)
  assert.equal(service.get(session).title, 'Telegram-Ann-Support-Generated task')
  assert.equal(service.get(session).source.kind, 'provider')

  const restarted = chat({ events: [...session.events] })
  requestChatName({ service, session: restarted, base: BASE })
  await settle()
  assert.equal(service.refreshed.length, 1)
})

test('a renamed place changes only its own part, dashes and all', () => {
  const service = makeTitleService()
  const session = chat()
  name(session, 'Fix the re-run - again')
  syncChatTitle({ service, session, base: BASE })
  syncChatTitle({ service, session, base: chatTitle('Telegram', 'Ann', 'Ops-2'), own: [BASE] })
  assert.equal(service.get(session).title, 'Telegram-Ann-Ops-2-Fix the re-run - again')
})

test('a stale base of the bridge is rewritten, a typed title is not', async () => {
  const service = makeTitleService()
  const session = chat()
  syncChatTitle({ service, session, base: BASE })
  syncChatTitle({ service, session, base: chatTitle('Telegram', 'Ann', 'Ops'), own: [BASE] })
  assert.equal(service.get(session).title, 'Telegram-Ann-Ops')

  service.rename(session, 'My own title')
  say(session, 'hello there')
  requestChatName({ service, session, base: BASE })
  await settle()
  assert.equal(syncChatTitle({ service, session, base: BASE }), undefined)
  assert.equal(service.get(session).title, 'My own title')
  assert.deepEqual(service.refreshed, [])
})

test('no name is asked for where none belongs', async () => {
  const service = makeTitleService()
  const skipped = [
    chat({ header: { isSeeded: true } }),
    chat({ header: { origin: 'subagent' } }),
    chat({ route: null }),
  ]
  skipped[2].requestHeader = () => undefined
  for (const session of skipped) say(session, 'hello')
  const silent = chat()
  silent.append('user/message', { source: { kind: 'user' }, content: [{ type: 'image' }] })
  const job = chat()
  job.append('user/message', { source: { kind: 'background' }, content: [{ type: 'text', text: 'run' }] })
  const failed = chat()
  say(failed, 'hello')
  failed.append('session/title-llm-request', {})
  for (const session of [...skipped, silent, job, failed]) requestChatName({ service, session, base: BASE })
  const idle = makeTitleService()
  idle.registration = undefined
  const plain = chat()
  say(plain, 'hello')
  requestChatName({ service: idle, session: plain, base: BASE })
  await settle()
  assert.deepEqual(service.refreshed, [])
  assert.deepEqual(idle.refreshed, [])
})

test('a failed name leaves the title and says so', async () => {
  const service = makeTitleService()
  const session = chat()
  syncChatTitle({ service, session, base: BASE })
  say(session, 'hello')
  service.refresh = async () => { throw new Error('over quota') }
  const warnings = []
  requestChatName({ service, session, base: BASE, warn: (text) => warnings.push(text) })
  await settle()
  assert.equal(service.get(session).title, BASE)
  assert.match(warnings[0], /over quota/u)
})

test('a chat without a place keeps the first words until the name arrives', () => {
  const service = makeTitleService()
  const session = chat()
  const base = chatTitle('Telegram', 'Ann')
  assert.equal(syncChatTitle({ service, session, base, pin: false }), undefined)
  assert.equal(service.get(session), undefined)
  session.append('session/title', { title: 'the login test is', messageSeqs: [1], source: { kind: 'fallback' } })
  syncChatTitle({ service, session, base, pin: false })
  assert.equal(service.get(session).title, 'Telegram-Ann-the login test is')
  syncChatTitle({ service, session, base, pin: false })
  assert.equal(service.get(session).title, 'Telegram-Ann-the login test is')
  name(session, 'Flaky login test')
  syncChatTitle({ service, session, base, pin: false })
  assert.equal(service.get(session).title, 'Telegram-Ann-Flaky login test')
})

test('a name another chat left behind is kept, and a place that says the name is not doubled', () => {
  const service = makeTitleService()
  const fork = chat()
  name(fork, 'Flaky login test')
  fork.append('session/title', { title: 'Telegram-Ann-Support-Flaky login test', messageSeqs: [1], source: { kind: 'provider' } })
  syncChatTitle({ service, session: fork, base: chatTitle('Telegram', 'Ann', 'Elsewhere') })
  assert.equal(service.get(fork).title, 'Telegram-Ann-Support-Flaky login test')

  for (const place of ['Flaky login test', 'Flaky login test (2)']) {
    const opened = chat()
    name(opened, 'Flaky login test')
    syncChatTitle({ service, session: opened, base: chatTitle('Telegram', 'Ann', place) })
    assert.equal(service.get(opened).title, `Telegram-Ann-${place}`)
  }
})

test('the name is the latest answer of the provider, never a composed title', () => {
  const session = chat()
  name(session, 'First')
  session.append('session/title', { title: 'Telegram-Ann-First', messageSeqs: [1], source: { kind: 'provider' } })
  assert.equal(chatName(session.events), 'First')
  name(session, 'Second')
  assert.equal(chatName(session.events), 'Second')
  assert.equal(chatName([]), undefined)

  const quiet = chat()
  for (const title of ['First', 'Telegram-Ann-First', 'Second']) {
    quiet.append('session/title', { title, messageSeqs: [1], source: { kind: 'provider' } })
  }
  assert.equal(chatName(quiet.events), 'Second')
})
