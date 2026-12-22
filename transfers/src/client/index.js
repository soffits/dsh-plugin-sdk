import locales from 'virtual:locales'
import { createWords } from '../../../ui/src/client/words.js'
import { createStore, moving } from '../store.js'
import { createCard } from './card.js'
import { CSS, STYLE_ID } from './look.js'

export const NS = 'dsh-transfers'
export const name = 'transfers'
export const inject = ['slots', 'locale']

export function apply(ctx) {
  ctx.effect(() => {
    const disposers = Object.entries(locales).map(([tag, file]) => ctx.locale.register(NS, tag, file.ui))
    return () => { for (const dispose of disposers) dispose() }
  }, 'transfers: words')

  ctx.effect(() => {
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.dataset.plugin = '@soffits/dsh-plugin-sdk'
    style.textContent = CSS
    document.head.appendChild(style)
    return () => style.remove()
  }, 'transfers: styles')

  const store = createStore()

  ctx.effect(() => {
    const leaving = (event) => {
      if (store.getSnapshot().some(row => row.lostOnLeave && (moving(row) || row.status === 'ready'))) event.preventDefault()
    }
    window.addEventListener('beforeunload', leaving)
    return () => window.removeEventListener('beforeunload', leaving)
  }, 'transfers: leaving')

  ctx.provide('transfers', Object.freeze({ feed: store.feed }))

  const Transfers = createCard({ store, useWords: createWords(ctx, NS).useWords })
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'transfers' }, Transfers))
}
