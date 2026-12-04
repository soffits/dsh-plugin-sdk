import { createElement as h } from 'react'
import { Pill } from '@deepseek-ai/dsh-client-ui-primitives'
import icons from 'virtual:icons'
import { toneColor } from '../shapes.js'

export const ICON_NAMES = Object.freeze(Object.keys(icons))

export function Icon({ name, size = 16, tone, className }) {
  const nodes = icons[name]
  if (nodes === undefined) return null
  return h('svg', {
    className: className ? `uk-icon ${className}` : 'uk-icon',
    width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
    strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
    style: tone ? { color: toneColor(tone) } : undefined,
  }, nodes.map(([tag, attrs], i) => h(tag, { key: i, ...attrs })))
}

export function Tile({ icon, tone = 'muted', size = 30, className }) {
  return h('span', {
    className: className ? `uk-tile ${className}` : 'uk-tile',
    style: { '--uk-size': `${size}px`, color: toneColor(tone) },
    'aria-hidden': true,
  }, icon && h(Icon, { name: icon, size: Math.round(size * 0.53) }))
}

export function createChip({ TimeUntil }) {
  return function Chip({ icon, tone = 'muted', to, className, selectable = false, children }) {
    return h(Pill, { className: ['uk-chip', selectable && 'uk-selectable', className].filter(Boolean).join(' ') },
      icon && h(Icon, { name: icon, size: 14, tone }),
      h('span', { className: 'uk-chipText' }, children, to && ' ', to && h(TimeUntil, { to })))
  }
}
