import { createElement as h, useSyncExternalStore } from 'react'
import { IconSparkleRegular } from '@deepseek-ai/dsh-client-ui-primitives'

export function createActionsStore() {
  let value = null
  const listeners = new Set()
  return {
    set(next) { value = next; for (const listener of listeners) listener() },
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener) } },
    get: () => value,
  }
}

export function createSuggested({ useWords, actionsStore }) {
  function Suggested({ actions, about, states, onPress }) {
    const { t } = useWords()
    const uiActions = useSyncExternalStore(actionsStore.subscribe, actionsStore.get)
    const steps = (actions ?? []).filter(action => action?.kind === 'step')
    if (uiActions === null || steps.length === 0) return null
    return h('div', { className: 'uk-suggested' },
      h('span', { className: 'uk-suggestedLabel' }, h(IconSparkleRegular, { size: 13 }), t('suggested')),
      h(uiActions.ActionBar, { actions: steps, part: 'steps', about, states, onPress }))
  }
  return { Suggested }
}
