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
