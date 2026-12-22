import { createElement as h, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import {
  Button, FileTypeIcon, fileSizeText, IconChevronDownOutlineRegular, IconChevronUpOutlineRegular, IconCloseOutlineRegular, Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { formatDuration } from '../../../ui/src/time.js'
import { roundedLeft } from '../round.js'
import { fraction, moving, timeLeft } from '../store.js'

const TICK = 1000
const NARROW = '(width <= 640px)'
const WAITS_FOR_PERSON = new Set(['paused', 'ready', 'failed'])
const PRIMARY = { ready: ['save', 'save'], failed: ['retry', 'retry'] }

const subscribeNarrow = (listener) => {
  const query = matchMedia(NARROW)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}
const useNarrow = () => useSyncExternalStore(subscribeNarrow, () => matchMedia(NARROW).matches)

const percentOf = row => (row.total > 0 ? Math.min(100, Math.floor((row.loaded / row.total) * 100)) : 0)

function Track({ part, status, label }) {
  return h('span', {
    className: 'tr-track', 'data-status': status, role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(part * 100),
  }, h('span', { style: { transform: `scaleX(${part.toFixed(4)})` } }))
}

export function createCard({ store, useWords }) {
  const useRows = () => useSyncExternalStore(store.subscribe, store.getSnapshot)

  function IconButton({ label, icon, onClick, ...rest }) {
    return h(Tooltip, { label, side: 'bottom', portal: true, delayMs: 500 },
      h(Button, { variant: 'ghost', size: 'sm', className: 'tr-icon', 'aria-label': label, icon: h(icon, null), onClick, ...rest }))
  }

  function statusText(row, { t, locale }) {
    const percent = percentOf(row)
    const size = fileSizeText(row.total ?? row.loaded)
    if (row.status === 'queued') return t('waiting')
    if (row.status === 'paused') return [t('pausedAt', { percent }), row.note].filter(Boolean).join(' · ')
    if (row.status === 'ready') return t('ready')
    if (row.status === 'failed') return row.note ?? t('failed')
    if (row.status === 'done') return `${row.direction === 'up' ? t('sent') : t('downloaded')} · ${size}`
    if (row.total === undefined) return row.note ?? (row.loaded > 0 ? size : t('starting'))
    const left = timeLeft([row])
    const after = row.note ?? (left === null ? null : t('left', { time: formatDuration(roundedLeft(left), locale, 1) }))
    return [`${percent}%`, `${fileSizeText(row.loaded)} / ${size}`, after].filter(Boolean).join(' · ')
  }

  function goingText(going, t) {
    const ups = going.filter(row => row.direction === 'up').length
    const n = going.length
    if (n === 1) return ups === 1 ? t('uploadingOne') : t('downloadingOne')
    return ups === 0 ? t('downloading', { n }) : ups === n ? t('uploading', { n }) : t('transferring', { n })
  }

  function folded(row, { t, locale }) {
    const left = row.status === 'running' && row.note === undefined ? timeLeft([row]) : null
    const state = left !== null ? t('left', { time: formatDuration(roundedLeft(left), locale, 1) })
      : row.status === 'running' ? row.note ?? `${percentOf(row)}%`
        : row.status === 'done' ? (row.direction === 'up' ? t('sent') : t('downloaded')) : statusText(row, { t, locale })
    return [h('span', { key: 'name' }, row.name), h('span', { key: 'state', className: 'tr-state' }, state)]
  }

  function headline(rows, open, { t, locale }) {
    const going = rows.filter(moving)
    if (going.length > 0) {
      const what = goingText(going, t)
      const left = open && rows.length === 1 ? null : timeLeft(going)
      return left === null ? what : `${what} · ${t('left', { time: formatDuration(roundedLeft(left), locale, 1) })}`
    }
    const count = status => rows.filter(row => row.status === status).length
    if (count('ready') > 0) return t('ready')
    if (count('failed') > 0) return t('failedCount', { n: count('failed') })
    if (count('paused') > 0) return t('pausedCount', { n: count('paused') })
    return rows.length > 1 ? t('doneCount', { n: rows.length }) : t('done')
  }

  function RowActions({ row, t }) {
    const { actions, status } = row
    const [name, word] = status === 'paused' ? (actions.resume ? ['resume', 'resume'] : ['pick', 'pick']) : PRIMARY[status] ?? []
    const stops = moving(row) || status === 'paused'
    return h('span', { className: 'tr-actions' },
      actions[name] && h(Button, { variant: status === 'ready' ? 'primary' : 'outline', size: 'sm', onClick: actions[name] }, t(word)),
      stops
        ? actions.cancel && h(IconButton, { label: t('cancel'), icon: IconCloseOutlineRegular, onClick: actions.cancel, 'data-transfer-cancel': true })
        : h(IconButton, { label: t('dismiss'), icon: IconCloseOutlineRegular, onClick: () => store.dismiss([row.id]) }))
  }

  function Row({ row, words }) {
    return h('li', { className: 'tr-row', 'data-transfer': row.status },
      h(FileTypeIcon, { path: row.name, className: 'tr-type', 'aria-hidden': true }),
      h('span', { className: 'tr-what' },
        h('span', { className: 'tr-name', title: row.name }, row.name),
        h('span', { className: 'tr-status' }, statusText(row, words)),
        (moving(row) || row.status === 'paused') && h(Track, { part: percentOf(row) / 100, status: row.status, label: row.name })),
      h(RowActions, { row, t: words.t }))
  }

  function Announcer({ rows, words }) {
    const seen = useRef(new Map())
    const [text, setText] = useState('')
    useEffect(() => {
      const next = new Map(rows.map(row => [row.id, row.status]))
      const said = rows.filter(row => row.status !== 'queued' && seen.current.get(row.id) !== row.status)
        .map(row => `${row.name}: ${row.status === 'running' ? goingText([row], words.t) : statusText(row, words)}`)
      seen.current = next
      if (said.length > 0) setText(said.join('. '))
    }, [rows])
    return h('span', { className: 'tr-said', role: 'status' }, text)
  }

  return function Transfers() {
    const rows = useRows()
    const words = useWords()
    const narrow = useNarrow()
    const [chosen, setChosen] = useState(null)
    const present = rows.length > 0
    useEffect(() => {
      if (!present) {
        setChosen(null)
        return undefined
      }
      const timer = setInterval(() => { if (document.visibilityState === 'visible') store.tick(TICK) }, TICK)
      return () => clearInterval(timer)
    }, [present])

    const { t } = words
    const open = chosen ?? (!narrow || rows.some(row => WAITS_FOR_PERSON.has(row.status)))
    const active = rows.some(moving)
    return createPortal(h('div', { className: 'tr-root' },
      h(Announcer, { rows, words }),
      present && h('section', { className: 'tr-card', 'aria-label': t('title'), 'data-open': open },
        h('div', { className: 'tr-head' },
          h('button', { type: 'button', className: 'tr-title', 'aria-expanded': open, onClick: () => setChosen(!open) },
            rows.length === 1 && !open ? folded(rows[0], words) : h('span', null, headline(rows, open, words)),
            h(open ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { 'aria-hidden': true })),
          !active && (rows.length > 1 || !open) && h(IconButton, { label: t('dismissAll'), icon: IconCloseOutlineRegular, onClick: () => store.dismiss(rows.map(row => row.id)) })),
        !open && active && h(Track, { part: fraction(rows), status: 'running', label: t('title') }),
        open && h('ul', { className: 'tr-rows' }, rows.map(row => h(Row, { key: row.id, row, words }))))), document.body)
  }
}
