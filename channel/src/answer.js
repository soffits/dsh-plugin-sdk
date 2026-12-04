export const SILENT_REPLY = '[SILENT]'

export function messageAnswer(message) {
  const content = Array.isArray(message?.content) ? message.content : []
  if (content.some((block) => block?.type === 'tool-call')) return ''
  const texts = content
    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text.trim())
    .filter((text) => text.length > 0)
  return texts.at(-1) ?? ''
}

export function isInterjection(message) {
  const kind = message?.source?.kind
  return kind === 'user' || kind === 'schedule'
}

export function answerSegments(events, turn) {
  const segments = [[]]
  if (!Array.isArray(events) || turn === undefined) return ['']
  let replied = false
  for (const event of events) {
    if (event?.type === 'turn/end' && event.data?.turn === turn) break
    if (event?.type === 'assistant/message') {
      if (event.data?.turn !== turn) {
        if (replied) break
        continue
      }
      replied = true
      const answer = messageAnswer(event.data?.message ?? event.data)
      if (answer.length > 0) segments.at(-1).push(answer)
      continue
    }
    if (replied && event?.type === 'user/message' && isInterjection(event.data)) segments.push([])
  }
  return segments.map((answers) => answers.join('\n\n'))
}

export function turnAnswer(events, turn) {
  return answerSegments(events, turn).at(-1)
}

export function cutSilent(text, { streaming = false } = {}) {
  const trimmed = String(text ?? '').trim()
  if (trimmed.endsWith(SILENT_REPLY)) return { text: trimmed.slice(0, -SILENT_REPLY.length).trim(), silent: true }
  if (streaming) {
    const start = trimmed.lastIndexOf('[')
    if (start !== -1 && SILENT_REPLY.startsWith(trimmed.slice(start))) return { text: trimmed.slice(0, start).trim(), silent: false }
  }
  return { text: trimmed, silent: false }
}
