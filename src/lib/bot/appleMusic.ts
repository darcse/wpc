const LOOKUP_TIMEOUT_MS = 5_000
const COVER_CHECK_TIMEOUT_MS = 5_000
const MAX_REDIRECTS = 3
const STOREFRONT_RE = /^[a-z]{2}$/i
const FALLBACK_COUNTRIES = ['KR', 'US', 'JP'] as const
const PRIVATE_HOST =
  /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|\[?f[cd])/i

export type AppleAlbumRef = {
  albumId: string
  storefront: string | null
}

export type AppleAlbumInfo = {
  artistName: string
  collectionName: string
  releaseDate: string | null
}

export type AppleCoverLookup =
  | {ok: true; albumId: string; coverUrl: string; apple: AppleAlbumInfo}
  | {ok: false; albumId: string; apple?: AppleAlbumInfo; warning: string}

type ItunesLookupAlbum = {
  wrapperType?: unknown
  collectionType?: unknown
  collectionId?: unknown
  artistName?: unknown
  collectionName?: unknown
  artworkUrl100?: unknown
  releaseDate?: unknown
}

export function isHttpsMzstaticUrl(value: string): boolean {
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    return (
      url.protocol === 'https:' &&
      (host === 'mzstatic.com' || host.endsWith('.mzstatic.com'))
    )
  } catch {
    return false
  }
}

export function extractAppleMusicAlbumRef(raw: string): AppleAlbumRef | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    if (host !== 'music.apple.com') return null
    const parts = url.pathname.split('/').filter(Boolean)
    let storefront: string | null = null
    let albumIndex = -1
    if (parts[0]?.toLowerCase() === 'album') {
      albumIndex = 0
    } else if (parts[1]?.toLowerCase() === 'album' && STOREFRONT_RE.test(parts[0] ?? '')) {
      storefront = parts[0]!.toLowerCase()
      albumIndex = 1
    } else {
      return null
    }
    const afterAlbum = parts.slice(albumIndex + 1)
    if (afterAlbum.length !== 1 && afterAlbum.length !== 2) return null
    const idToken = afterAlbum[afterAlbum.length - 1]
    if (!idToken || !/^\d+$/.test(idToken)) return null
    return {albumId: idToken, storefront}
  } catch {
    return null
  }
}

export function parseAppleMusicAlbumUrl(
  raw: string,
): {ok: true; url: string; albumId: string; storefront: string | null} | {ok: false} {
  const trimmed = raw.trim()
  if (!trimmed) return {ok: false}
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return {ok: false}
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    if (host !== 'music.apple.com') return {ok: false}
    url.protocol = 'https:'
    url.hostname = 'music.apple.com'
    url.search = ''
    url.hash = ''
    const cleaned = url.toString().replace(/\/$/, '')
    const ref = extractAppleMusicAlbumRef(cleaned)
    if (!ref) return {ok: false}
    return {ok: true, url: cleaned, albumId: ref.albumId, storefront: ref.storefront}
  } catch {
    return {ok: false}
  }
}

export function lookupCountriesForStorefront(storefront: string | null): string[] {
  const preferred = storefront?.toUpperCase() ?? null
  if (!preferred || !STOREFRONT_RE.test(preferred)) return [...FALLBACK_COUNTRIES]
  return [preferred, ...FALLBACK_COUNTRIES.filter((code) => code !== preferred)]
}

function appleMusicReleaseDateYmd(releaseDate: string | null | undefined): string | null {
  if (!releaseDate) return null
  const match = releaseDate.trim().match(/^(\d{4}-\d{2}-\d{2})/)
  return match?.[1] ?? null
}

function upscaleAppleArtworkUrl(artworkUrl: string, size: number): string | null {
  const trimmed = artworkUrl.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    const host = url.hostname.toLowerCase()
    if (host !== 'mzstatic.com' && !host.endsWith('.mzstatic.com')) return null
    url.protocol = 'https:'
    url.pathname = url.pathname.replace(/\d+x\d+([a-z]*)(\.[a-z]+)?$/i, `${size}x${size}$1$2`)
    const href = url.toString()
    return isHttpsMzstaticUrl(href) ? href : null
  } catch {
    return null
  }
}

function hostAllowed(hostname: string, kind: 'itunes' | 'mzstatic'): boolean {
  const host = hostname.toLowerCase()
  if (kind === 'itunes') return host === 'itunes.apple.com'
  return host === 'mzstatic.com' || host.endsWith('.mzstatic.com')
}

async function fetchGuarded(
  start: string,
  kind: 'itunes' | 'mzstatic',
  timeoutMs: number,
  init: RequestInit = {},
): Promise<Response | null> {
  const signal = AbortSignal.timeout(timeoutMs)
  let parsed: URL
  try {
    parsed = new URL(start)
  } catch {
    return null
  }
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (parsed.protocol !== 'https:') return null
    if (PRIVATE_HOST.test(parsed.hostname) || !hostAllowed(parsed.hostname, kind)) return null
    let res: Response
    try {
      res = await fetch(parsed, {...init, signal, cache: 'no-store', redirect: 'manual'})
    } catch {
      return null
    }
    if (res.status < 300 || res.status >= 400) return res
    await res.body?.cancel()
    const location = res.headers.get('location')
    if (!location || hop === MAX_REDIRECTS) return null
    try {
      parsed = new URL(location, parsed)
    } catch {
      return null
    }
  }
  return null
}

async function isReachableImageUrl(imageUrl: string): Promise<boolean> {
  if (!isHttpsMzstaticUrl(imageUrl)) return false
  const head = await fetchGuarded(imageUrl, 'mzstatic', COVER_CHECK_TIMEOUT_MS, {method: 'HEAD'})
  if (head?.ok) {
    const contentType = (head.headers.get('content-type') ?? '').split(';')[0]?.trim() ?? ''
    await head.body?.cancel()
    if (!contentType || contentType.startsWith('image/')) return true
  } else {
    await head?.body?.cancel()
  }
  const res = await fetchGuarded(imageUrl, 'mzstatic', COVER_CHECK_TIMEOUT_MS, {
    method: 'GET',
    headers: {Range: 'bytes=0-0'},
  })
  if (!res || !(res.ok || res.status === 206)) {
    await res?.body?.cancel()
    return false
  }
  const contentType = (res.headers.get('content-type') ?? '').split(';')[0]?.trim() ?? ''
  await res.body?.cancel()
  return !contentType || contentType.startsWith('image/')
}

async function resolveCoverImageUrl(artworkUrl: string): Promise<string | null> {
  for (const size of [1000, 600] as const) {
    const candidate = upscaleAppleArtworkUrl(artworkUrl, size)
    if (!candidate) continue
    if (await isReachableImageUrl(candidate)) return candidate
  }
  return null
}

function collectionIdOf(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(Math.trunc(value))
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return value.trim()
  return null
}

function findLookupAlbum(results: unknown[], albumId: string): ItunesLookupAlbum | null {
  for (const item of results) {
    if (!item || typeof item !== 'object') continue
    const row = item as ItunesLookupAlbum
    if (collectionIdOf(row.collectionId) !== albumId) continue
    if (typeof row.collectionName !== 'string' || !row.collectionName.trim()) continue
    if (row.wrapperType === 'collection') return row
    if (typeof row.collectionType === 'string' && row.collectionType.length > 0) return row
  }
  return null
}

async function fetchLookupAlbum(albumId: string, country: string): Promise<ItunesLookupAlbum | null> {
  const endpoint = new URL('https://itunes.apple.com/lookup')
  endpoint.searchParams.set('id', albumId)
  endpoint.searchParams.set('entity', 'album')
  endpoint.searchParams.set('country', country)
  const res = await fetchGuarded(endpoint.toString(), 'itunes', LOOKUP_TIMEOUT_MS)
  if (!res?.ok) {
    await res?.body?.cancel()
    return null
  }
  const data: unknown = await res.json().catch(() => null)
  if (!data || typeof data !== 'object') return null
  const results = (data as {results?: unknown}).results
  if (!Array.isArray(results)) return null
  return findLookupAlbum(results, albumId)
}

function appleInfoFrom(album: ItunesLookupAlbum): AppleAlbumInfo {
  return {
    artistName: typeof album.artistName === 'string' ? album.artistName.trim() : '',
    collectionName: typeof album.collectionName === 'string' ? album.collectionName.trim() : '',
    releaseDate: appleMusicReleaseDateYmd(
      typeof album.releaseDate === 'string' ? album.releaseDate : null,
    ),
  }
}

export async function lookupAppleAlbumCover(appleMusicUrl: string): Promise<AppleCoverLookup> {
  const parsed = parseAppleMusicAlbumUrl(appleMusicUrl)
  if (!parsed.ok) {
    return {
      ok: false,
      albumId: '',
      warning: '커버: Apple Music 앨범 주소를 해석하지 못했습니다.',
    }
  }

  let album: ItunesLookupAlbum | null = null
  for (const country of lookupCountriesForStorefront(parsed.storefront)) {
    album = await fetchLookupAlbum(parsed.albumId, country)
    if (album) break
  }
  if (!album) {
    return {
      ok: false,
      albumId: parsed.albumId,
      warning: '커버: Apple Music에서 앨범을 찾지 못했습니다.',
    }
  }

  const apple = appleInfoFrom(album)
  const artworkUrl = typeof album.artworkUrl100 === 'string' ? album.artworkUrl100 : ''
  const coverUrl = artworkUrl ? await resolveCoverImageUrl(artworkUrl) : null
  if (!coverUrl) {
    return {
      ok: false,
      albumId: parsed.albumId,
      apple,
      warning: '커버: Apple Music 커버 주소가 열리지 않았습니다.',
    }
  }
  return {ok: true, albumId: parsed.albumId, coverUrl, apple}
}
