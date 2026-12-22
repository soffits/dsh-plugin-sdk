import { useCallback, useSyncExternalStore } from 'react'

export const NS = 'dsh-ui-kit'

export function intlTag(active) {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(active).length > 0 ? active : 'en'
  } catch {
    return 'en'
  }
}

export function createWords(ctx, ns) {
  const t = ctx.locale.bind(ns)
  function useLanguage() {
    const subscribe = useCallback(listener => ctx.locale.subscribe(listener), [])
    return useSyncExternalStore(subscribe, () => ctx.locale.getSnapshot().active)
  }
  function useWords() {
    const active = useLanguage()
    return { t, locale: intlTag(active) }
  }
  return { t, useLanguage, useWords }
}
