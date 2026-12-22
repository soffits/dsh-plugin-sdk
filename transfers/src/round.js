export function roundedLeft(ms) {
  if (ms < 60_000) return Math.max(1000, ms < 10_000 ? Math.ceil(ms / 1000) * 1000 : Math.min(55_000, Math.ceil(ms / 5000) * 5000))
  return Math.ceil(ms / 60_000) * 60_000
}
