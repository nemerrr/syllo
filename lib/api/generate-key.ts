const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

export function generateApiKey(): { key: string; prefix: string } {
  const randomPart = Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map(b => CHARS[b % CHARS.length])
    .join('')

  const key = `syllo_live_${randomPart}`
  const prefix = key.slice(0, 20) + '...' // "syllo_live_AbCdEfGh..."

  return { key, prefix }
}
