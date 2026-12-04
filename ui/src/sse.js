export function createSseParser(onData) {
  let buffer = ''
  let data = []
  const line = text => {
    if (text === '') {
      if (data.length > 0) onData(data.join('\n'))
      data = []
      return
    }
    if (text.startsWith(':')) return
    const colon = text.indexOf(':')
    const field = colon === -1 ? text : text.slice(0, colon)
    if (field !== 'data') return
    let value = colon === -1 ? '' : text.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    data.push(value)
  }
  return {
    feed(chunk) {
      buffer += chunk
      let at
      while ((at = buffer.search(/\r\n|\r|\n/)) !== -1) {
        const end = buffer[at] === '\r' && buffer[at + 1] === '\n' ? at + 2 : at + 1
        line(buffer.slice(0, at))
        buffer = buffer.slice(end)
      }
    },
  }
}

export function backoff(attempt, random = Math.random) {
  return Math.min(30, 2 ** attempt) * (0.8 + random() * 0.4)
}
