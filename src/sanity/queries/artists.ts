import {cache} from 'react'
import type {PortableTextBlock} from 'next-sanity'

import {fetchWithTags} from '../lib/fetch'
import type {HomeAlbum, HomeAlbumArtist, HomeGenreRef} from './home'

/**
 * Flat artist list for PAGE-003.
 * Sort: name ascending (GROQ Unicode/code-point order).
 */
export const artistsListQuery = `*[
  _type == "artist" &&
  !(_id in path("drafts.**")) &&
  defined(slug.current)
] | order(name asc) {
  _id,
  name,
  nameAlt,
  "slug": slug.current,
  artistType,
  summary,
  image{
    asset,
    hotspot,
    crop,
    alt
  },
  "genres": genres[]->name
}`

export type ArtistListItem = {
  _id: string
  name: string
  nameAlt?: string | null
  slug: string
  artistType?: string | null
  summary?: string | null
  image?: {
    asset?: {_ref?: string; _type?: string} | null
    hotspot?: unknown
    crop?: unknown
    alt?: string | null
  } | null
  genres?: (string | null)[] | null
}

export async function getArtistsList() {
  const artists = await fetchWithTags<ArtistListItem[]>(artistsListQuery, {
    tags: ['artist'],
  })
  return artists.map((artist) => ({
    ...artist,
    genres: (artist.genres ?? []).filter(
      (name): name is string => Boolean(name),
    ),
  }))
}

export const artistDetailQuery = `*[
  _type == "artist" &&
  !(_id in path("drafts.**")) &&
  slug.current == $slug
][0]{
  _id,
  name,
  nameAlt,
  "slug": slug.current,
  artistType,
  summary,
  aiGenerated,
  country,
  city,
  activeFrom,
  activeTo,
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
  },
  members[]{
    _key,
    name,
    role,
    from,
    to,
    "artist": artist->{
      _id,
      name,
      "slug": slug.current
    }
  },
  links[]{
    _key,
    kind,
    url
  },
  body[]{
    ...,
    markDefs[]{
      ...,
      _type == "internalLink" => {
        "reference": reference->{
          _type,
          "slug": slug.current
        }
      }
    }
  },
  sources[]{
    _key,
    title,
    url
  },
  "albums": *[
    _type == "album" &&
    !(_id in path("drafts.**")) &&
    defined(slug.current) &&
    defined(title) &&
    ^._id in artists[]._ref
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
  }
}`

export type ArtistGenreLink = {
  _id: string
  name: string
  slug: string
}

export type ArtistMember = {
  _key: string
  name?: string | null
  role?: string | null
  from?: number | null
  to?: number | null
  artist?: {
    _id?: string
    name?: string | null
    slug?: string | null
  } | null
}

export type ArtistLinkItem = {
  _key: string
  kind?: string | null
  url?: string | null
}

export type ArtistDetail = {
  _id: string
  name: string
  nameAlt?: string | null
  slug: string
  artistType?: string | null
  summary?: string | null
  aiGenerated?: boolean | null
  country?: string | null
  city?: string | null
  activeFrom?: number | null
  activeTo?: number | null
  image?: ArtistListItem['image']
  genres?: (ArtistGenreLink | null)[] | null
  members?: (ArtistMember | null)[] | null
  links?: (ArtistLinkItem | null)[] | null
  body?: PortableTextBlock[] | null
  sources?: {_key: string; title?: string | null; url?: string | null}[] | null
  albums?: HomeAlbum[] | null
}

function isGenreLink(value: ArtistGenreLink | null): value is ArtistGenreLink {
  return Boolean(value?._id && value.name && value.slug)
}

function isHomeGenreRef(value: HomeGenreRef | null): value is HomeGenreRef {
  return Boolean(value?._id && value.name && value.slug)
}

function isAlbumArtist(value: HomeAlbumArtist | null): value is HomeAlbumArtist {
  return Boolean(value?._id && value.name && value.slug)
}

export const getArtistBySlug = cache(async (slug: string) => {
  const artist = await fetchWithTags<ArtistDetail | null>(artistDetailQuery, {
    params: {slug},
    tags: ['artist', 'genre', 'album'],
  })
  if (!artist?._id || !artist.name || !artist.slug) return null

  return {
    ...artist,
    genres: (artist.genres ?? []).filter(isGenreLink),
    members: (artist.members ?? []).filter(
      (member): member is ArtistMember => Boolean(member?._key),
    ),
    links: (artist.links ?? []).filter(
      (link): link is ArtistLinkItem => Boolean(link?._key),
    ),
    albums: (artist.albums ?? [])
      .filter((album) => Boolean(album?._id && album.title && album.slug))
      .map((album) => ({
        ...album,
        genres: (album.genres ?? []).filter(isHomeGenreRef),
        artists: (album.artists ?? []).filter(isAlbumArtist).map((item) => ({
          ...item,
          genres: (item.genres ?? []).filter(isHomeGenreRef),
        })),
      })),
  }
})
