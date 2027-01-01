import {cache} from 'react'
import type {PortableTextBlock} from 'next-sanity'

import {compareAlbums} from '@/components/home/compute'

import {fetchWithTags} from '../lib/fetch'
import type {HomeAlbum, HomeAlbumArtist, HomeGenreRef} from './home'

export const albumsListQuery = `*[
  _type == "album" &&
  !(_id in path("drafts.**")) &&
  defined(slug.current)
]{
  _id,
  title,
  "slug": slug.current,
  releaseDate,
  cover{
    asset,
    hotspot,
    crop,
    alt
  },
  coverUrl,
  "appleMusic": links.appleMusic,
  "artists": artists[]->{
    _id,
    name,
    "slug": slug.current
  }
}`

export const albumDetailQuery = `*[
  _type == "album" &&
  !(_id in path("drafts.**")) &&
  slug.current == $slug
][0]{
  _id,
  title,
  titleAlt,
  "slug": slug.current,
  albumType,
  releaseDate,
  label,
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
  "youtubeMusic": links.youtubeMusic,
  "spotify": links.spotify,
  musicVideoUrl,
  tracks,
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
  }
}`

export type AlbumDetail = HomeAlbum & {
  titleAlt?: string | null
  albumType?: string | null
  label?: string | null
  youtubeMusic?: string | null
  spotify?: string | null
  musicVideoUrl?: string | null
  tracks?: (string | null)[] | null
  body?: PortableTextBlock[] | null
  sources?: {_key: string; title?: string | null; url?: string | null}[] | null
}

function isHomeGenreRef(value: HomeGenreRef | null): value is HomeGenreRef {
  return Boolean(value?._id && value.name && value.slug)
}

function isAlbumArtist(value: HomeAlbumArtist | null): value is HomeAlbumArtist {
  return Boolean(value?._id && value.name && value.slug)
}

export const getAlbumBySlug = cache(async (slug: string) => {
  const album = await fetchWithTags<AlbumDetail | null>(albumDetailQuery, {
    params: {slug},
    tags: ['album', 'artist', 'genre'],
  })
  if (!album?._id || !album.title || !album.slug) return null

  return {
    ...album,
    genres: (album.genres ?? []).filter(isHomeGenreRef),
    artists: (album.artists ?? []).filter(isAlbumArtist).map((artist) => ({
      ...artist,
      genres: (artist.genres ?? []).filter(isHomeGenreRef),
    })),
    tracks: (album.tracks ?? []).filter(
      (track): track is string => Boolean(track?.trim()),
    ),
    sources: (album.sources ?? []).filter(
      (source): source is NonNullable<typeof source> => Boolean(source?._key),
    ),
  }
})

export async function getAlbumsList() {
  const albums = await fetchWithTags<HomeAlbum[]>(albumsListQuery, {
    tags: ['album', 'artist'],
  })
  return (albums ?? [])
    .filter((album) => Boolean(album?._id && album.title && album.slug))
    .map((album) => ({
      ...album,
      artists: (album.artists ?? []).filter(isAlbumArtist).map((artist) => ({
        ...artist,
        genres: (artist.genres ?? []).filter(isHomeGenreRef),
      })),
    }))
    .sort(compareAlbums)
}
