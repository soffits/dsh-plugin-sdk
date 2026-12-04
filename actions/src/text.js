export function pickText(value, language = 'en') {
  if (typeof value === 'string') return value
  if (value === null || typeof value !== 'object') return ''
  const tags = Object.keys(value)
  const want = String(language).toLowerCase()
  const primary = want.split('-')[0]
  const found = tags.find(tag => tag.toLowerCase() === want)
    ?? tags.find(tag => tag.toLowerCase() === primary)
    ?? tags.find(tag => tag.toLowerCase().split('-')[0] === primary)
    ?? tags.find(tag => tag.toLowerCase() === 'en')
    ?? tags[0]
  return typeof value[found] === 'string' ? value[found] : ''
}
