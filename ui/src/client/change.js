import { createElement as h, useEffect, useRef, useState } from 'react'

export const WASH_MS = 2000

export function useWash(version, key) {
  const seen = useRef({ version, key })
  const [washing, setWashing] = useState(0)
  useEffect(() => {
    const before = seen.current
    seen.current = { version, key }
    if (before.version === version || before.key !== key) return undefined
    setWashing(count => count + 1)
    const timer = setTimeout(() => setWashing(0), WASH_MS)
    return () => clearTimeout(timer)
  }, [version, key])
  return washing === 0 ? '' : washing % 2 === 1 ? 'uk-wash' : 'uk-wash uk-washAgain'
}

export function Wash({ version, washKey, as = 'div', className, children, ...rest }) {
  const wash = useWash(version, washKey)
  return h(as, { ...rest, className: [className, wash].filter(Boolean).join(' ') || undefined }, children)
}

export function createChange({ useWords }) {
  function JustNow() {
    const { t } = useWords()
    return h('span', { className: 'uk-justNow' }, t('justNow'))
  }

  function NewDot() {
    const { t } = useWords()
    return h('span', { className: 'uk-newDot', role: 'img', 'aria-label': t('newSince'), title: t('newSince') })
  }

  return { JustNow, NewDot }
}
