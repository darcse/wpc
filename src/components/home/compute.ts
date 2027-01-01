import {urlFor} from '@/sanity/lib/image'
import type {
  HomeAlbum,
  HomeArtist,
  HomeGenre,
  HomeGenreRef,
  HomeImage,
} from '@/sanity/queries/home'

function toCoverSrc(
  image?: HomeImage,
  coverUrl?: string | null,
): string | null {
  if (image?.asset?._ref) {
    return urlFor(image)
      .width(1200)
      .height(1200)
      .fit('crop')
      .auto('format')
      .url()
  }
  const url = coverUrl?.trim()
  return url || null
}

export type CoverView = {
  src: string | null
  alt: string
}

export type IntroView = {
  text: string
  label: string
}

export type AlbumView = {
  id: string
  title: string
  slug: string
  year: string | null
  artists: {name: string; slug: string}[]
  artistLabel: string
  genres: string[]
  cover: CoverView
  appleMusic: string | null
  intro: IntroView | null
}

export type ArtistCardView = {
  id: string
  name: string
  nameAlt: string | null
  slug: string
  summary: string | null
  genres: string[]
  cover: CoverView
  aiGenerated: boolean
}

export type NewArtistView = {
  id: string
  name: string
  slug: string
  genres: string[]
  year: number | null
  cover: CoverView
}

export type DecadeBar = {
  label: string
  count: number
  max: boolean
}

export type GenreChip = {
  name: string
  count: number
}

export type LineageNode = {
  id: string
  name: string
  slug: string
  artistCount: number
  covers: CoverView[]
  children: LineageNode[]
}

function genreNames(refs: (HomeGenreRef | null)[] | null | undefined): string[] {
  const names: string[] = []
  for (const ref of refs ?? []) {
    if (ref?.name && !names.includes(ref.name)) names.push(ref.name)
  }
  return names
}

function albumGenreNames(album: HomeAlbum): string[] {
  const own = genreNames(album.genres)
  if (own.length > 0) return own
  const names: string[] = []
  for (const artist of uniqueAlbumArtists(album)) {
    if (!artist) continue
    for (const name of genreNames(artist.genres)) {
      if (!names.includes(name)) names.push(name)
    }
  }
  return names
}

function albumYear(releaseDate?: string | null): string | null {
  if (!releaseDate || releaseDate.length < 4) return null
  return releaseDate.slice(0, 4)
}

function introLabel(kind: '앨범 소개' | '아티스트 소개', aiGenerated?: boolean | null) {
  return aiGenerated ? `${kind} · AI 작성` : kind
}

function uniqueAlbumArtists(album: HomeAlbum) {
  const seen = new Set<string>()
  const artists: NonNullable<HomeAlbum['artists']>[number][] = []
  for (const artist of album.artists ?? []) {
    if (!artist || seen.has(artist._id)) continue
    seen.add(artist._id)
    artists.push(artist)
  }
  return artists
}

function appleMusicHref(value?: string | null): string | null {
  const raw = value?.trim()
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' || url.hostname.toLowerCase() !== 'music.apple.com') {
      return null
    }
    return url.href
  } catch {
    return null
  }
}

function albumIntro(album: HomeAlbum): IntroView | null {
  const albumSummary = album.summary?.trim()
  if (albumSummary) {
    return {
      text: albumSummary,
      label: introLabel('앨범 소개', album.aiGenerated),
    }
  }
  const artist = uniqueAlbumArtists(album)[0]
  const artistSummary = artist?.summary?.trim()
  if (!artist || !artistSummary) return null
  return {
    text: artistSummary,
    label: introLabel('아티스트 소개', artist.aiGenerated),
  }
}

export function compareAlbums(a: HomeAlbum, b: HomeAlbum): number {
  const aDate = a.releaseDate?.trim() || ''
  const bDate = b.releaseDate?.trim() || ''
  if (aDate && bDate && aDate !== bDate) return bDate.localeCompare(aDate)
  if (aDate && !bDate) return -1
  if (!aDate && bDate) return 1
  return a.title.localeCompare(b.title, 'ko')
}

export function toAlbumView(album: HomeAlbum): AlbumView {
  const artists = uniqueAlbumArtists(album)
    .filter((artist): artist is NonNullable<typeof artist> => Boolean(artist))
    .map((artist) => ({name: artist.name, slug: artist.slug}))
  return {
    id: album._id,
    title: album.title,
    slug: album.slug,
    year: albumYear(album.releaseDate),
    artists,
    artistLabel: artists.map((artist) => artist.name).join(', '),
    genres: albumGenreNames(album),
    cover: {
      src: toCoverSrc(album.cover, album.coverUrl),
      alt: album.cover?.alt?.trim() || `${album.title} 앨범 커버`,
    },
    appleMusic: appleMusicHref(album.appleMusic),
    intro: albumIntro(album),
  }
}

export function pickFeaturedAlbums(albums: HomeAlbum[]): HomeAlbum[] {
  const featured = albums.filter((album) => album.featured === true)
  const pool = featured.length > 0 ? featured : albums
  return [...pool].sort(compareAlbums).slice(0, 6)
}

export function pickGridAlbums(albums: HomeAlbum[]): HomeAlbum[] {
  return [...albums].sort(compareAlbums).slice(0, 24)
}

export function pickGenreChips(albums: AlbumView[]): GenreChip[] {
  const counts = new Map<string, number>()
  for (const album of albums) {
    for (const name of album.genres) {
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
    .slice(0, 6)
    .map(([name, count]) => ({name, count}))
}

function albumsByArtist(albums: HomeAlbum[]): Map<string, HomeAlbum[]> {
  const map = new Map<string, HomeAlbum[]>()
  const sorted = [...albums].sort(compareAlbums)
  for (const album of sorted) {
    for (const artist of uniqueAlbumArtists(album)) {
      if (!artist) continue
      const list = map.get(artist._id) ?? []
      if (list.some((item) => item._id === album._id)) continue
      list.push(album)
      map.set(artist._id, list)
    }
  }
  return map
}

function artistCover(
  artist: HomeArtist,
  artistAlbums: Map<string, HomeAlbum[]>,
): CoverView {
  const imageSrc = toCoverSrc(artist.image)
  if (imageSrc) {
    return {
      src: imageSrc,
      alt: artist.image?.alt?.trim() || artist.name,
    }
  }
  const album = (artistAlbums.get(artist._id) ?? []).find((item) =>
    Boolean(toCoverSrc(item.cover, item.coverUrl)),
  )
  if (!album) return {src: null, alt: artist.name}
  return {
    src: toCoverSrc(album.cover, album.coverUrl),
    alt: album.cover?.alt?.trim() || `${album.title} 앨범 커버`,
  }
}

function compareCreatedAt(a: HomeArtist, b: HomeArtist): number {
  return b.createdAt.localeCompare(a.createdAt) || a.name.localeCompare(b.name, 'ko')
}

export function pickNewArtists(
  artists: HomeArtist[],
  albums: HomeAlbum[],
): NewArtistView[] {
  const artistAlbums = albumsByArtist(albums)
  return [...artists]
    .sort(compareCreatedAt)
    .slice(0, 5)
    .map((artist) => ({
      id: artist._id,
      name: artist.name,
      slug: artist.slug,
      genres: genreNames(artist.genres).slice(0, 2),
      year: artist.activeFrom ?? null,
      cover: artistCover(artist, artistAlbums),
    }))
}

export function pickHomeArtists(
  artists: HomeArtist[],
  albums: HomeAlbum[],
  excludeIds: Set<string>,
): ArtistCardView[] {
  const artistAlbums = albumsByArtist(albums)
  const featured = artists
    .filter((artist) => artist.featured === true && !excludeIds.has(artist._id))
    .sort(compareCreatedAt)
  const picked = [...featured]
  if (picked.length < 6) {
    const pickedIds = new Set(picked.map((artist) => artist._id))
    const rest = [...artists]
      .filter(
        (artist) => !excludeIds.has(artist._id) && !pickedIds.has(artist._id),
      )
      .sort(compareCreatedAt)
    for (const artist of rest) {
      if (picked.length >= 6) break
      picked.push(artist)
    }
  }
  return picked.slice(0, 6).map((artist) => ({
    id: artist._id,
    name: artist.name,
    nameAlt: artist.nameAlt?.trim() || null,
    slug: artist.slug,
    summary: artist.summary?.trim() || null,
    genres: genreNames(artist.genres),
    cover: artistCover(artist, artistAlbums),
    aiGenerated: artist.aiGenerated === true,
  }))
}

export function buildDecadeChart(artists: HomeArtist[]): DecadeBar[] {
  const years = artists
    .map((artist) => artist.activeFrom)
    .filter((year): year is number => typeof year === 'number')
  if (years.length === 0) return []

  const start = Math.floor(Math.min(...years) / 10) * 10
  const end = Math.floor(Math.max(...years) / 10) * 10
  const counts = new Map<number, number>()
  for (let decade = start; decade <= end; decade += 10) counts.set(decade, 0)
  for (const year of years) {
    const decade = Math.floor(year / 10) * 10
    counts.set(decade, (counts.get(decade) ?? 0) + 1)
  }

  const max = Math.max(...counts.values())
  const bars: DecadeBar[] = []
  for (let decade = start; decade <= end; decade += 10) {
    const count = counts.get(decade) ?? 0
    const short = String(decade).slice(-2)
    bars.push({
      label: `${short}년대`,
      count,
      max: max > 0 && count === max,
    })
  }
  return bars
}

function artistCountByGenre(artists: HomeArtist[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const artist of artists) {
    const seen = new Set<string>()
    for (const genre of artist.genres ?? []) {
      if (!genre?._id || seen.has(genre._id)) continue
      seen.add(genre._id)
      counts.set(genre._id, (counts.get(genre._id) ?? 0) + 1)
    }
  }
  return counts
}

function genreCovers(
  genreId: string,
  artists: HomeArtist[],
  albums: HomeAlbum[],
): CoverView[] {
  const artistIds = new Set(
    artists
      .filter((artist) =>
        (artist.genres ?? []).some((genre) => genre?._id === genreId),
      )
      .map((artist) => artist._id),
  )
  const covers: CoverView[] = []
  for (const album of [...albums].sort(compareAlbums)) {
    if (covers.length >= 4) break
    const belongs = uniqueAlbumArtists(album).some(
      (artist) => artist && artistIds.has(artist._id),
    )
    if (!belongs) continue
    const src = toCoverSrc(album.cover, album.coverUrl)
    if (!src) continue
    covers.push({
      src,
      alt: album.cover?.alt?.trim() || `${album.title} 앨범 커버`,
    })
  }
  return covers
}

function displayParentId(
  genre: HomeGenre,
  byId: Map<string, HomeGenre>,
  counts: Map<string, number>,
): string | null {
  const visited = new Set<string>([genre._id])
  let parentId = genre.parentId ?? null
  while (parentId) {
    if (visited.has(parentId)) return null
    visited.add(parentId)
    const parent = byId.get(parentId)
    if (!parent) return null
    if ((counts.get(parent._id) ?? 0) >= 1) return parent._id
    parentId = parent.parentId ?? null
  }
  return null
}

function subtreeSize(node: LineageNode): number {
  return 1 + node.children.reduce((sum, child) => sum + subtreeSize(child), 0)
}

function sortNodes(nodes: LineageNode[]) {
  nodes.sort((a, b) => a.name.localeCompare(b.name, 'ko'))
  for (const node of nodes) sortNodes(node.children)
}

export function buildLineage(
  genres: HomeGenre[],
  artists: HomeArtist[],
  albums: HomeAlbum[],
): LineageNode[][] {
  const counts = artistCountByGenre(artists)
  const visible = genres.filter((genre) => (counts.get(genre._id) ?? 0) >= 1)
  const byId = new Map(genres.map((genre) => [genre._id, genre]))
  const nodes = new Map<string, LineageNode>()

  for (const genre of visible) {
    nodes.set(genre._id, {
      id: genre._id,
      name: genre.name,
      slug: genre.slug,
      artistCount: counts.get(genre._id) ?? 0,
      covers: genreCovers(genre._id, artists, albums),
      children: [],
    })
  }

  const roots: LineageNode[] = []

  for (const genre of visible) {
    const node = nodes.get(genre._id)
    if (!node) continue
    const parentId = displayParentId(genre, byId, counts)
    const parent = parentId ? nodes.get(parentId) : undefined
    if (parent && parent.id !== node.id) {
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  }

  const reachable = new Set<string>()
  const visit = (node: LineageNode, stack: Set<string>): boolean => {
    if (stack.has(node.id) || reachable.has(node.id)) return false
    stack.add(node.id)
    node.children = node.children.filter((child) => visit(child, stack))
    stack.delete(node.id)
    reachable.add(node.id)
    return true
  }
  for (const root of roots) visit(root, new Set())

  for (const genre of visible) {
    if (reachable.has(genre._id)) continue
    const node = nodes.get(genre._id)
    if (!node) continue
    for (const other of nodes.values()) {
      other.children = other.children.filter((child) => child.id !== node.id)
    }
    roots.push(node)
    visit(node, new Set())
  }

  sortNodes(roots)
  roots.sort((a, b) => subtreeSize(b) - subtreeSize(a) || a.name.localeCompare(b.name, 'ko'))

  const columns: LineageNode[][] = [[], [], []]
  const heights = [0, 0, 0]
  for (const root of roots) {
    let index = 0
    for (let i = 1; i < 3; i += 1) {
      if (heights[i] < heights[index]) index = i
    }
    columns[index].push(root)
    heights[index] += subtreeSize(root)
  }
  return columns.filter((column) => column.length > 0)
}
