import {cache} from 'react'
import type {PortableTextBlock} from 'next-sanity'

import {fetchWithTags} from '../lib/fetch'

/**
 * Flat genre list for PAGE-001.
 * Sort: name ascending (GROQ Unicode/code-point order).
 */
export const genresListQuery = `*[
  _type == "genre" &&
  !(_id in path("drafts.**")) &&
  defined(slug.current)
] | order(name asc) {
  _id,
  name,
  nameAlt,
  "slug": slug.current,
  summary,
  image{
    asset,
    hotspot,
    crop,
    alt
  },
  parentGenre->{
    _id,
    name,
    "slug": slug.current
  }
}`

export type GenreListItem = {
  _id: string
  name: string
  nameAlt?: string | null
  slug: string
  summary?: string | null
  image?: {
    asset?: {_ref?: string; _type?: string} | null
    hotspot?: unknown
    crop?: unknown
    alt?: string | null
  } | null
  parentGenre?: {
    _id: string
    name: string
    slug?: string | null
  } | null
}

export function getGenresList() {
  return fetchWithTags<GenreListItem[]>(genresListQuery, {tags: ['genre']})
}

export const genreDetailQuery = `*[
  _type == "genre" &&
  !(_id in path("drafts.**")) &&
  slug.current == $slug
][0]{
  _id,
  name,
  nameAlt,
  "slug": slug.current,
  summary,
  aiGenerated,
  image{
    asset,
    hotspot,
    crop,
    alt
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
  parentGenre->{
    _id,
    name,
    "slug": slug.current
  },
  "childGenres": *[
    _type == "genre" &&
    !(_id in path("drafts.**")) &&
    defined(slug.current) &&
    parentGenre._ref == ^._id
  ] | order(name asc) {
    _id,
    name,
    "slug": slug.current
  },
  relatedGenres[]->{
    _id,
    name,
    "slug": slug.current
  },
  sources[]{
    _key,
    title,
    url
  }
}`

export type GenreLink = {
  _id: string
  name: string
  slug: string
}

export type GenreDetail = {
  _id: string
  name: string
  nameAlt?: string | null
  slug: string
  summary?: string | null
  aiGenerated?: boolean | null
  image?: GenreListItem['image']
  body?: PortableTextBlock[] | null
  parentGenre?: {
    _id: string
    name: string
    slug?: string | null
  } | null
  childGenres?: GenreLink[] | null
  relatedGenres?: ({_id?: string; name?: string; slug?: string | null} | null)[] | null
  sources?: {_key: string; title?: string | null; url?: string | null}[] | null
}

export const getGenreBySlug = cache(async (slug: string) => {
  const genre = await fetchWithTags<GenreDetail | null>(genreDetailQuery, {
    params: {slug},
    tags: ['genre', 'artist', 'album'],
  })
  if (!genre) return null
  return {
    ...genre,
    relatedGenres: (genre.relatedGenres ?? []).filter(
      (related): related is GenreLink =>
        Boolean(related?._id && related.name && related.slug),
    ),
  }
})
