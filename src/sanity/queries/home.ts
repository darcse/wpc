import {fetchWithTags} from '../lib/fetch'

export type HomeImage = {
  asset?: {_ref?: string; _type?: string} | null
  hotspot?: unknown
  crop?: unknown
  alt?: string | null
} | null

export type HomeGenreRef = {
  _id: string
  name: string
  slug: string
}

export type HomeAlbumArtist = {
  _id: string
  name: string
  nameAlt?: string | null
  slug: string
  summary?: string | null
  aiGenerated?: boolean | null
  genres?: (HomeGenreRef | null)[] | null
}

export type HomeAlbum = {
  _id: string
  title: string
  slug: string
  featured?: boolean | null
  releaseDate?: string | null
  summary?: string | null
  aiGenerated?: boolean | null
  cover?: HomeImage
  coverUrl?: string | null
  appleMusic?: string | null
  genres?: (HomeGenreRef | null)[] | null
  artists?: (HomeAlbumArtist | null)[] | null
}

export type HomeArtist = {
  _id: string
  name: string
  nameAlt?: string | null
  slug: string
  featured?: boolean | null
  summary?: string | null
  aiGenerated?: boolean | null
  activeFrom?: number | null
  createdAt: string
  image?: HomeImage
  genres?: (HomeGenreRef | null)[] | null
}

export type HomeGenre = {
  _id: string
  name: string
  slug: string
  parentId?: string | null
}

export type HomeData = {
  albums: HomeAlbum[]
  artists: HomeArtist[]
  genres: HomeGenre[]
}

const homeQuery = `{
  "albums": *[
    _type == "album" &&
    !(_id in path("drafts.**")) &&
    defined(slug.current)
  ] {
    _id,
    title,
    "slug": slug.current,
    featured,
    releaseDate,
    summary,
    aiGenerated,
    cover{
      asset,
      hotspot,
      crop,
      alt
    },
    coverUrl,
    "appleMusic": links.appleMusic,
    "genres": genres[]->{
      _id,
      name,
      "slug": slug.current
    },
    "artists": artists[]->{
      _id,
      name,
      nameAlt,
      "slug": slug.current,
      summary,
      aiGenerated,
      "genres": genres[]->{
        _id,
        name,
        "slug": slug.current
      }
    }
  },
  "artists": *[
    _type == "artist" &&
    !(_id in path("drafts.**")) &&
    defined(slug.current)
  ] {
    _id,
    name,
    nameAlt,
    "slug": slug.current,
    featured,
    summary,
    aiGenerated,
    activeFrom,
    "createdAt": _createdAt,
    image{
      asset,
      hotspot,
      crop,
      alt
    },
    "genres": genres[]->{
      _id,
      name,
      "slug": slug.current
    }
  },
  "genres": *[
    _type == "genre" &&
    !(_id in path("drafts.**")) &&
    defined(slug.current)
  ] {
    _id,
    name,
    "slug": slug.current,
    "parentId": parentGenre._ref
  }
}`

function isGenreRef(value: HomeGenreRef | null): value is HomeGenreRef {
  return Boolean(value?._id && value.name && value.slug)
}

function isAlbumArtist(value: HomeAlbumArtist | null): value is HomeAlbumArtist {
  return Boolean(value?._id && value.name && value.slug)
}

export async function getHomeData(): Promise<HomeData> {
  const data = await fetchWithTags<{
    albums?: HomeAlbum[] | null
    artists?: HomeArtist[] | null
    genres?: HomeGenre[] | null
  }>(homeQuery, {tags: ['album', 'artist', 'genre']})

  return {
    albums: (data.albums ?? [])
      .filter((album) => Boolean(album?._id && album.title && album.slug))
      .map((album) => ({
        ...album,
        genres: (album.genres ?? []).filter(isGenreRef),
        artists: (album.artists ?? []).filter(isAlbumArtist).map((artist) => ({
          ...artist,
          genres: (artist.genres ?? []).filter(isGenreRef),
        })),
      })),
    artists: (data.artists ?? [])
      .filter((artist) => Boolean(artist?._id && artist.name && artist.slug))
      .map((artist) => ({
        ...artist,
        genres: (artist.genres ?? []).filter(isGenreRef),
      })),
    genres: (data.genres ?? []).filter((genre) =>
      Boolean(genre?._id && genre.name && genre.slug),
    ),
  }
}
