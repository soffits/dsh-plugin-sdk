import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createStore, fraction, timeLeft } from '../src/store.js'

const MB = 1024 * 1024
const down = (key, more = {}) => ({ key, name: `${key}.zip`, direction: 'down', status: 'running', loaded: 0, total: 100 * MB, ...more })

function at(start = 0) {
  let time = start
  const store = createStore({ now: () => time })
  return { store, pass: (ms) => { time += ms } }
}

test('two feeds with the same key are two rows, and each feed only replaces its own', () => {
  const { store } = at()
  const files = store.feed()
  const sealed = store.feed()
  files.set([down('a')])
  sealed.set([down('a', { direction: 'up' })])
  assert.deepEqual(store.getSnapshot().map(row => row.direction), ['down', 'up'])
  files.set([])
  assert.deepEqual(store.getSnapshot().map(row => row.direction), ['up'])
})

test('time left follows the recent rate, and grows while nothing arrives', () => {
  const { store, pass } = at()
  const feed = store.feed()
  feed.set([down('a')])
  assert.equal(timeLeft(store.getSnapshot()), null)
  for (let i = 1; i <= 5; i += 1) {
    pass(1000)
    feed.set([down('a', { loaded: i * 10 * MB })])
  }
  assert.equal(Math.round(timeLeft(store.getSnapshot()) / 1000), 5)
  assert.equal(fraction(store.getSnapshot()), 0.5)
  pass(5000)
  store.tick(1000)
  assert.equal(Math.round(timeLeft(store.getSnapshot()) / 1000), 10)
})

test('a quick finished transfer leaves after a while, a long one stays until the next transfer starts', () => {
  const { store, pass } = at()
  const feed = store.feed()
  feed.set([down('quick'), down('long')])
  pass(2000)
  feed.set([down('quick', { status: 'done' }), down('long')])
  for (let i = 0; i < 10; i += 1) store.tick(1000)
  assert.equal(store.getSnapshot().length, 2, 'nothing leaves while something moves')
  pass(20_000)
  feed.set([down('long', { status: 'done' })])
  for (let i = 0; i < 10; i += 1) store.tick(1000)
  assert.deepEqual(store.getSnapshot().map(row => row.key), ['long'])
  feed.set([down('next')])
  assert.deepEqual(store.getSnapshot().map(row => row.key), ['next'])
})

test('a finished row outlives its feed dropping the job, an unfinished one does not', () => {
  const { store } = at()
  const feed = store.feed()
  feed.set([down('a', { status: 'done' }), down('b')])
  feed.set([])
  assert.deepEqual(store.getSnapshot().map(row => row.key), ['a'])
})

test('a dismissed failure stays away until its status changes, and its owner is told', () => {
  const { store } = at()
  const feed = store.feed()
  let told = 0
  const failed = down('a', { status: 'failed', actions: { dismiss: () => { told += 1 } } })
  feed.set([failed])
  store.dismiss(store.getSnapshot().map(row => row.id))
  assert.equal(told, 1)
  feed.set([failed])
  assert.equal(store.getSnapshot().length, 0)
  feed.set([down('a')])
  assert.equal(store.getSnapshot().length, 1)
})
