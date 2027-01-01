import {markdownToBodyBlocks} from '@/lib/studio-ai/markdownToBody'
import {newKey} from '@/lib/studio-ai/keys'

import {parseAppleMusicAlbumUrl} from './appleMusic'

export type BotDocType = 'artist' | 'genre' | 'album'

export type FieldError = {field: string; message: string}

export type AlbumLinksPatch = {
  appleMusic?: string
  youtubeMusic?: string
  spotify?: string
}

export type ValidatedInput = {
  type: BotDocType
  name: string
  nameAlt?: string
  slug: string
  slugAuto: boolean
  set: Record<string, unknown>
  genreNames?: string[]
  parentGenreName?: string
  relatedGenreNames?: string[]
  image?: {url: string; alt: string}
  artistNames?: string[]
  linksPatch?: AlbumLinksPatch
  appleMusicUrl?: string
}

const ARTIST_TYPES = ['band', 'solo', 'duo', 'project', 'other']
const ALBUM_TYPES = ['full', 'ep', 'single', 'live', 'compilation', 'split', 'other']
const LINK_KINDS = ['bandcamp', 'website', 'x', 'instagram', 'youtube', 'other']
const ALBUM_LINK_KEYS = ['appleMusic', 'youtubeMusic', 'spotify'] as const
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SLUG_MAX = 96
const SUMMARY_MAX = 160

const COMMON_FIELDS = ['name', 'nameAlt', 'slug', 'summary', 'bodyMarkdown', 'sources', 'image']
const ALLOWED_FIELDS: Record<'artist' | 'genre', Set<string>> = {
  artist: new Set([
    ...COMMON_FIELDS,
    'artistType',
    'genres',
    'country',
    'city',
    'activeFrom',
    'activeTo',
    'links',
  ]),
  genre: new Set([...COMMON_FIELDS, 'parentGenre', 'relatedGenres']),
}
const OUT_OF_SCOPE_FIELDS = new Set([
  'members',
  'featuredAlbums',
  'featuredArtists',
  'featured',
])
const ALBUM_FIELDS = new Set([
  'title',
  'titleAlt',
  'slug',
  'artists',
  'albumType',
  'releaseDate',
  'label',
  'summary',
  'bodyMarkdown',
  'genres',
  'tracks',
  'musicVideoUrl',
  'links',
  'sources',
])
const ALBUM_REJECTED_FIELDS = new Set([
  'name',
  'nameAlt',
  'image',
  'featured',
  'coverUrl',
  'cover',
])

export function slugify(input: string, maxLength = SLUG_MAX): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '')
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function validateInput(
  payload: unknown,
): {ok: true; value: ValidatedInput} | {ok: false; errors: FieldError[]} {
  const errors: FieldError[] = []
  const fail = (field: string, message: string) => errors.push({field, message})

  if (!isRecord(payload)) {
    return {ok: false, errors: [{field: '', message: 'JSON 객체여야 합니다.'}]}
  }
  const type = payload.type
  if (type !== 'artist' && type !== 'genre' && type !== 'album') {
    return {
      ok: false,
      errors: [{field: 'type', message: "'artist', 'genre' 또는 'album'이어야 합니다."}],
    }
  }
  const data = payload.data
  if (!isRecord(data)) {
    return {ok: false, errors: [{field: 'data', message: '객체여야 합니다.'}]}
  }
  if (type === 'album') return validateAlbum(data)

  for (const key of Object.keys(data)) {
    if (OUT_OF_SCOPE_FIELDS.has(key)) {
      fail(`data.${key}`, '봇 API는 이 필드를 지원하지 않습니다. Studio에서 입력하세요.')
    } else if (!ALLOWED_FIELDS[type].has(key)) {
      fail(`data.${key}`, '알 수 없는 필드입니다.')
    }
  }

  const set: Record<string, unknown> = {}

  const optionalString = (key: string): string | undefined => {
    if (!(key in data)) return undefined
    const value = data[key]
    if (typeof value !== 'string') {
      fail(`data.${key}`, '문자열이어야 합니다.')
      return undefined
    }
    return value.trim()
  }

  const stringArray = (key: string): string[] | undefined => {
    if (!(key in data)) return undefined
    const value = data[key]
    if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !v.trim())) {
      fail(`data.${key}`, '빈 값이 없는 문자열 배열이어야 합니다.')
      return undefined
    }
    return value.map((v: string) => v.trim())
  }

  const year = (key: string) => {
    if (!(key in data)) return
    const value = data[key]
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1900 || value > 2100) {
      fail(`data.${key}`, '1900~2100 사이의 정수여야 합니다.')
      return
    }
    set[key] = value
  }

  const name = optionalString('name')
  if (!name) {
    if (!errors.some((e) => e.field === 'data.name')) fail('data.name', '이름은 필수입니다.')
  } else {
    set.name = name
  }

  const nameAlt = optionalString('nameAlt')
  if (nameAlt !== undefined) set.nameAlt = nameAlt

  let slug = ''
  if ('slug' in data) {
    const raw = optionalString('slug')
    if (raw !== undefined) {
      if (!SLUG_PATTERN.test(raw) || raw.length > SLUG_MAX) {
        fail('data.slug', `영문 소문자·숫자·하이픈만, ${SLUG_MAX}자 이내여야 합니다.`)
      } else {
        slug = raw
      }
    }
  } else if (name) {
    const ascii = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    const full = slugify(name, Infinity)
    if (/[^\x20-\x7E]/.test(ascii) || !full) {
      fail('data.slug', '이름에 영문 외 문자가 있어 slug를 직접 지정해야 합니다.')
    } else if (full.length > SLUG_MAX) {
      fail('data.slug', `이름이 길어 슬러그가 ${SLUG_MAX}자를 넘습니다. slug를 직접 지정해야 합니다.`)
    } else {
      slug = full
    }
  }

  const summary = optionalString('summary')
  if (summary !== undefined) {
    if (summary.length > SUMMARY_MAX) {
      fail('data.summary', `한 줄 요약은 ${SUMMARY_MAX}자 이내여야 합니다.`)
    } else {
      set.summary = summary
    }
  }

  const bodyMarkdown = optionalString('bodyMarkdown')
  if (bodyMarkdown !== undefined) set.body = markdownToBodyBlocks(bodyMarkdown)

  if ('sources' in data) {
    const value = data.sources
    if (!Array.isArray(value)) {
      fail('data.sources', '배열이어야 합니다.')
    } else {
      const sources: Array<Record<string, unknown>> = []
      value.forEach((item, i) => {
        const field = `data.sources[${i}]`
        if (!isRecord(item)) return fail(field, '객체여야 합니다.')
        const title = typeof item.title === 'string' ? item.title.trim() : ''
        if (!title) return fail(`${field}.title`, '제목은 필수입니다.')
        const source: Record<string, unknown> = {_type: 'sourceItem', _key: newKey(), title}
        if (item.url !== undefined) {
          if (typeof item.url !== 'string' || !isHttpUrl(item.url.trim())) {
            return fail(`${field}.url`, '올바른 http(s) URL이어야 합니다.')
          }
          source.url = item.url.trim()
        }
        sources.push(source)
      })
      set.sources = sources
    }
  }

  let image: ValidatedInput['image']
  if ('image' in data) {
    const value = data.image
    if (!isRecord(value)) {
      fail('data.image', '{url, alt} 객체여야 합니다.')
    } else {
      const url = typeof value.url === 'string' ? value.url.trim() : ''
      if (!isHttpUrl(url)) fail('data.image.url', '올바른 http(s) URL이어야 합니다.')
      if (value.alt !== undefined && typeof value.alt !== 'string') {
        fail('data.image.alt', '문자열이어야 합니다.')
      }
      const alt = typeof value.alt === 'string' ? value.alt.trim() : ''
      if (isHttpUrl(url)) image = {url, alt: alt || name || ''}
    }
  }

  let genreNames: string[] | undefined
  let parentGenreName: string | undefined
  let relatedGenreNames: string[] | undefined

  if (type === 'artist') {
    if ('artistType' in data) {
      const value = data.artistType
      if (typeof value !== 'string' || !ARTIST_TYPES.includes(value)) {
        fail('data.artistType', `${ARTIST_TYPES.join(', ')} 중 하나여야 합니다.`)
      } else {
        set.artistType = value
      }
    }
    genreNames = stringArray('genres')
    const country = optionalString('country')
    if (country !== undefined) set.country = country
    const city = optionalString('city')
    if (city !== undefined) set.city = city
    year('activeFrom')
    year('activeTo')

    if ('links' in data) {
      const value = data.links
      if (!Array.isArray(value)) {
        fail('data.links', '배열이어야 합니다.')
      } else {
        const links: Array<Record<string, unknown>> = []
        value.forEach((item, i) => {
          const field = `data.links[${i}]`
          if (!isRecord(item)) return fail(field, '객체여야 합니다.')
          if (typeof item.kind !== 'string' || !LINK_KINDS.includes(item.kind)) {
            return fail(`${field}.kind`, `${LINK_KINDS.join(', ')} 중 하나여야 합니다.`)
          }
          const url = typeof item.url === 'string' ? item.url.trim() : ''
          if (!isHttpUrl(url)) return fail(`${field}.url`, '올바른 http(s) URL이어야 합니다.')
          links.push({_type: 'link', _key: newKey(), kind: item.kind, url})
        })
        set.links = links
      }
    }
  } else {
    if ('parentGenre' in data) {
      const value = optionalString('parentGenre')
      if (value === '') fail('data.parentGenre', '빈 문자열일 수 없습니다.')
      else parentGenreName = value
    }
    relatedGenreNames = stringArray('relatedGenres')
  }

  if (errors.length > 0 || !name) return {ok: false, errors}

  return {
    ok: true,
    value: {
      type,
      name,
      nameAlt,
      slug,
      slugAuto: !('slug' in data),
      set,
      genreNames,
      parentGenreName,
      relatedGenreNames,
      image,
    },
  }
}

function validateAlbum(
  data: Record<string, unknown>,
): {ok: true; value: ValidatedInput} | {ok: false; errors: FieldError[]} {
  const errors: FieldError[] = []
  const fail = (field: string, message: string) => errors.push({field, message})

  for (const key of Object.keys(data)) {
    if (ALBUM_REJECTED_FIELDS.has(key)) {
      fail(`data.${key}`, '봇 API는 이 필드를 지원하지 않습니다. Studio에서 입력하세요.')
    } else if (!ALBUM_FIELDS.has(key)) {
      fail(`data.${key}`, '알 수 없는 필드입니다.')
    }
  }

  const set: Record<string, unknown> = {}

  const optionalString = (key: string): string | undefined => {
    if (!(key in data)) return undefined
    const value = data[key]
    if (typeof value !== 'string') {
      fail(`data.${key}`, '문자열이어야 합니다.')
      return undefined
    }
    return value.trim()
  }

  const stringArray = (key: string): string[] | undefined => {
    if (!(key in data)) return undefined
    const value = data[key]
    if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !v.trim())) {
      fail(`data.${key}`, '빈 값이 없는 문자열 배열이어야 합니다.')
      return undefined
    }
    return value.map((v: string) => v.trim())
  }

  const title = optionalString('title')
  if (!title) {
    if (!errors.some((e) => e.field === 'data.title')) fail('data.title', '제목은 필수입니다.')
  } else {
    set.title = title
  }

  const titleAlt = optionalString('titleAlt')
  if (titleAlt !== undefined) set.titleAlt = titleAlt

  let slug = ''
  if (!('slug' in data)) {
    fail('data.slug', '슬러그는 필수입니다.')
  } else {
    const raw = optionalString('slug')
    if (raw !== undefined) {
      if (!SLUG_PATTERN.test(raw) || raw.length > SLUG_MAX) {
        fail('data.slug', `영문 소문자·숫자·하이픈만, ${SLUG_MAX}자 이내여야 합니다.`)
      } else {
        slug = raw
      }
    }
  }

  const summary = optionalString('summary')
  if (summary !== undefined) {
    if (summary.length > SUMMARY_MAX) {
      fail('data.summary', `한 줄 요약은 ${SUMMARY_MAX}자 이내여야 합니다.`)
    } else {
      set.summary = summary
    }
  }

  const bodyMarkdown = optionalString('bodyMarkdown')
  if (bodyMarkdown !== undefined) set.body = markdownToBodyBlocks(bodyMarkdown)

  const label = optionalString('label')
  if (label !== undefined) set.label = label

  if ('albumType' in data) {
    const value = data.albumType
    if (typeof value !== 'string' || !ALBUM_TYPES.includes(value)) {
      fail('data.albumType', `${ALBUM_TYPES.join(', ')} 중 하나여야 합니다.`)
    } else {
      set.albumType = value
    }
  }

  if ('releaseDate' in data) {
    const value = optionalString('releaseDate')
    if (value !== undefined) {
      if (!isRealDate(value)) {
        fail('data.releaseDate', '실제로 있는 날짜를 YYYY-MM-DD로 보내야 합니다.')
      } else {
        set.releaseDate = value
      }
    }
  }

  if ('musicVideoUrl' in data) {
    const value = optionalString('musicVideoUrl')
    if (value !== undefined) {
      if (!isHttpUrl(value)) fail('data.musicVideoUrl', '올바른 http(s) URL이어야 합니다.')
      else set.musicVideoUrl = value
    }
  }

  if ('sources' in data) {
    const value = data.sources
    if (!Array.isArray(value)) {
      fail('data.sources', '배열이어야 합니다.')
    } else {
      const sources: Array<Record<string, unknown>> = []
      value.forEach((item, i) => {
        const field = `data.sources[${i}]`
        if (!isRecord(item)) return fail(field, '객체여야 합니다.')
        const sourceTitle = typeof item.title === 'string' ? item.title.trim() : ''
        if (!sourceTitle) return fail(`${field}.title`, '제목은 필수입니다.')
        const source: Record<string, unknown> = {
          _type: 'sourceItem',
          _key: newKey(),
          title: sourceTitle,
        }
        if (item.url !== undefined) {
          if (typeof item.url !== 'string' || !isHttpUrl(item.url.trim())) {
            return fail(`${field}.url`, '올바른 http(s) URL이어야 합니다.')
          }
          source.url = item.url.trim()
        }
        sources.push(source)
      })
      set.sources = sources
    }
  }

  let artistNames: string[] | undefined
  if ('artists' in data) {
    const names = stringArray('artists')
    if (names) {
      if (names.length === 0) fail('data.artists', '아티스트를 1명 이상 지정해야 합니다.')
      else artistNames = names
    }
  }

  const genreNames = stringArray('genres')
  const tracks = stringArray('tracks')
  if (tracks !== undefined) set.tracks = tracks

  let linksPatch: AlbumLinksPatch | undefined
  let appleMusicUrl: string | undefined
  if ('links' in data) {
    const value = data.links
    if (!isRecord(value)) {
      fail('data.links', '객체여야 합니다.')
    } else {
      const patch: AlbumLinksPatch = {}
      for (const key of Object.keys(value)) {
        if (!ALBUM_LINK_KEYS.includes(key as (typeof ALBUM_LINK_KEYS)[number])) {
          fail(`data.links.${key}`, '알 수 없는 필드입니다.')
        }
      }
      if ('appleMusic' in value) {
        if (typeof value.appleMusic !== 'string') {
          fail('data.links.appleMusic', '문자열이어야 합니다.')
        } else {
          const parsed = parseAppleMusicAlbumUrl(value.appleMusic)
          if (!parsed.ok) {
            fail('data.links.appleMusic', 'music.apple.com 앨범 주소여야 합니다.')
          } else {
            patch.appleMusic = parsed.url
            appleMusicUrl = parsed.url
          }
        }
      }
      for (const key of ['youtubeMusic', 'spotify'] as const) {
        if (!(key in value)) continue
        if (typeof value[key] !== 'string') {
          fail(`data.links.${key}`, '문자열이어야 합니다.')
          continue
        }
        const url = value[key].trim()
        if (!isHttpUrl(url)) fail(`data.links.${key}`, '올바른 http(s) URL이어야 합니다.')
        else patch[key] = url
      }
      linksPatch = patch
    }
  }

  if (errors.length > 0 || !title || !slug) return {ok: false, errors}

  return {
    ok: true,
    value: {
      type: 'album',
      name: title,
      slug,
      slugAuto: false,
      set,
      genreNames,
      artistNames,
      linksPatch,
      appleMusicUrl,
    },
  }
}
