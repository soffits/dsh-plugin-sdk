export const PENDING_MS = 60_000

export const sameDraft = (a, b) => a.replace(/\s+/gu, ' ').trim() === b.replace(/\s+/gu, ' ').trim()

export function draftText(itemText, prompt = '') {
  const quote = itemText.split('\n').map(line => `> ${line}`).join('\n')
  return prompt.trim() === '' ? quote : `${quote}\n\n${prompt}`
}

export function createPending() {
  let requests = []
  return {
    add(request, now = Date.now()) {
      requests = [...requests.filter(row => now - row.at < PENDING_MS), { ...request, at: now }]
    },
    take(draft, now = Date.now()) {
      requests = requests.filter(row => now - row.at < PENDING_MS)
      const index = requests.findIndex(row => sameDraft(row.draft, draft))
      if (index < 0) return undefined
      const [request] = requests.splice(index, 1)
      return request
    },
    get size() { return requests.length },
  }
}
