import { createElement as h } from 'react'
import { SEGMENT_STATES } from '../shapes.js'

export const TOUCH = 'uk-touch'

export function Surface({ backdrop, as = 'div', className, children, ...rest }) {
  const classes = ['uk-surface', backdrop ? 'uk-surfaceBackdropped' : '', className ?? ''].filter(Boolean).join(' ')
  return h(as, { ...rest, className: classes },
    backdrop && h('span', { className: 'uk-surfaceBackdrop', 'aria-hidden': true, style: { backgroundImage: `url(${JSON.stringify(backdrop)})` } }),
    children)
}

export function Segments({ items, end, label }) {
  const strip = h('span', { className: 'uk-segments', role: label ? 'img' : undefined, 'aria-label': label },
    (items ?? []).map((item, i) => {
      const { state, title } = typeof item === 'string' ? { state: item } : item
      return h('span', { key: i, className: 'uk-segment', 'data-state': SEGMENT_STATES.includes(state) ? state : 'todo', title })
    }))
  if (end === undefined) return strip
  return h('span', { className: 'uk-segmentsLabelled' }, strip, h('span', { className: 'uk-segmentsEnd' }, end))
}
