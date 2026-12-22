# Transfers card, `ctx.transfers`

Part of [@soffits/dsh-plugin-sdk](../README.md): the SDK's browser half (service `transfers`).

One card on the page for everything that is being uploaded or downloaded, whichever plugin does it: name, progress, time left, cancel, retry, and whether it finished. A plugin moves the bytes and says how far it is; the card does the rest.

```json
"dsh": { "client": { "platform": "web", "inject": ["@soffits/dsh-plugin-sdk"] } }
```

```js
ctx.inject(['transfers'], (scope) => {
  scope.effect(() => {
    const feed = scope.transfers.feed()
    feed.set([{
      key: 'report', name: 'report.zip', direction: 'down', status: 'running', loaded: 4_194_304, total: 31_457_280,
      actions: { cancel, retry },
    }])
    return () => feed.dispose()
  })
})
```

`feed.set(jobs)` replaces the feed's whole list; call it on every change. Feeds don't see each other.

| Field | Meaning |
|---|---|
| `key` | Stable within the feed. |
| `name` | File name, also picks the icon. |
| `direction` | `down` or `up`. |
| `status` | `queued`, `running`, `paused`, `ready` (needs a tap to save), `failed`, `done`. |
| `loaded`, `total` | Bytes. Leave `total` out while it isn't known. |
| `note` | Short localized text: the reason of a failure, or in place of the time left ("Reconnecting…"). |
| `lostOnLeave` | Closing the page loses it, so the browser asks first. |
| `actions` | Functions, drawn when they fit the status: `cancel`, `retry` (failed), `resume` or `pick` (paused), `save` (ready), and `dismiss`, called when the person closes the row. |

A finished row stays even when the feed drops the job: a quick one leaves after a few seconds, a long one waits until it is closed or the next transfer starts. Leave transfers that end within half a second out of the feed, and the card never flashes.
