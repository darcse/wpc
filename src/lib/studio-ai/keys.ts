export function newKey(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12)
}
