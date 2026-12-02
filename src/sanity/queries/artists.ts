import {fetchWithTags} from '../lib/fetch'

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
