import { createElement as h, useLayoutEffect, useState } from 'react'
import { share, sparkPath, toneColor } from '../shapes.js'
import { toTime } from '../time.js'

export function useWidth() {
  const [element, setElement] = useState(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!element) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [setElement, width]
}

export function Ring({ value, max, size = 54, stroke, tone = 'accent', label, children }) {
  const width = stroke ?? Math.max(3, Math.round(size / 9))
  const r = (size - width) / 2
  const length = 2 * Math.PI * r
  const centre = size / 2
  return h('span', { className: 'uk-ring', style: { width: size, height: size }, role: label ? 'img' : undefined, 'aria-label': label },
    h('svg', { width: size, height: size, 'aria-hidden': true },
      h('circle', { cx: centre, cy: centre, r, className: 'uk-ringTrack', strokeWidth: width }),
      share(value, max) > 0 && h('circle', {
        cx: centre, cy: centre, r, strokeWidth: width, fill: 'none', stroke: toneColor(tone), strokeLinecap: 'round',
        strokeDasharray: `${(length * share(value, max)).toFixed(2)} ${length.toFixed(2)}`, transform: `rotate(-90 ${centre} ${centre})`,
      })),
    children !== undefined && h('span', { className: 'uk-ringText' }, children))
}

export function Spark({ values, tone = 'accent', height = 24, width, area = false, dot = true, min, max, label }) {
  const [ref, measured] = useWidth()
  const w = width ?? measured
  const color = toneColor(tone)
  const path = sparkPath(values ?? [], w, height, { pad: dot ? 3 : 1.5, min, max })
  return h('span', { ref: width === undefined ? ref : undefined, className: 'uk-spark', style: { height, ...(width === undefined ? {} : { width }) }, role: label ? 'img' : undefined, 'aria-label': label },
    w > 0 && path.last && h('svg', { width: w, height, 'aria-hidden': true },
      area && h('path', { d: path.area, fill: color, fillOpacity: 0.12, stroke: 'none' }),
      h('path', { d: path.line, fill: 'none', stroke: color, strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' }),
      dot && h('circle', { cx: path.last[0], cy: path.last[1], r: 2.6, fill: color, className: 'uk-sparkDot' })))
}

function Bar({ part, tone, start, end, label }) {
  const bar = h('span', { className: 'uk-progressTrack', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(part * 100) },
    h('span', { className: 'uk-progressFill', style: { width: `${(part * 100).toFixed(1)}%`, background: toneColor(tone) } }))
  if (start === undefined && end === undefined) return h('span', { className: 'uk-progress' }, bar)
  return h('span', { className: 'uk-progress uk-progressLabelled' },
    start !== undefined && h('span', { className: 'uk-progressLabel' }, start), bar,
    end !== undefined && h('span', { className: 'uk-progressLabel' }, end))
}

export function createProgress({ useNow }) {
  function TimedBar({ from, to, ...rest }) {
    const now = useNow(60_000)
    return h(Bar, { ...rest, part: share(now - toTime(from), toTime(to) - toTime(from)) })
  }

  function Progress({ value, max, from, to, tone = 'accent', start, end, label }) {
    if (from !== undefined && to !== undefined) return h(TimedBar, { from, to, tone, start, end, label })
    return h(Bar, { part: share(value, max), tone, start, end, label })
  }
  return { Progress }
}
