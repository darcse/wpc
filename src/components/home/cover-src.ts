function isMzstaticHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  return host === 'mzstatic.com' || host.endsWith('.mzstatic.com')
}

export function resizeCoverSrc(src: string, width: number): string {
  const size = Math.max(1, Math.round(width))
  try {
    const url = new URL(src)
    if (url.protocol === 'https:' && isMzstaticHost(url.hostname)) {
      const parts = url.pathname.split('/')
      const last = parts[parts.length - 1] ?? ''
      const match = last.match(/^(\d+)x(\d+)(.*)\.(jpe?g|png|webp)$/i)
      if (match) {
        parts[parts.length - 1] = `${size}x${size}${match[3]}.${match[4]}`
        url.pathname = parts.join('/')
      }
      return url.toString()
    }
    if (url.hostname === 'cdn.sanity.io') {
      url.searchParams.set('w', String(size))
      url.searchParams.set('h', String(size))
      return url.toString()
    }
  } catch {
    return src
  }
  return src
}
