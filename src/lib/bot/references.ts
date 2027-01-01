import type {SanityClient} from 'next-sanity'

import {newKey} from '@/lib/studio-ai/keys'

type NamedRow = {_id: string; name?: string; nameAlt?: string}

const normalize = (value: string) => value.trim().toLowerCase()

function resolveByName(rows: NamedRow[], name: string): {id?: string; ambiguous: boolean} {
  const target = normalize(name)
  const matches = rows.filter(
    (row) =>
      (row.name && normalize(row.name) === target) ||
      (row.nameAlt && normalize(row.nameAlt) === target),
  )
  return {id: matches[0]?._id, ambiguous: matches.length > 1}
}

export async function createGenreResolver(client: SanityClient) {
  const rows = await client.fetch<NamedRow[]>(
    `*[_type == "genre" && !(_id in path("drafts.**"))]{_id, name, nameAlt}`,
    {},
    {cache: 'no-store'},
  )

  return (name: string): {id?: string; ambiguous: boolean} => resolveByName(rows, name)
}

export async function createArtistResolver(client: SanityClient) {
  const rows = await client.fetch<NamedRow[]>(
    `*[_type == "artist" && !(_id in path("drafts.**"))]{_id, name, nameAlt}`,
    {},
    {cache: 'no-store'},
  )

  return (name: string): {id?: string; ambiguous: boolean} => resolveByName(rows, name)
}

export type GenreResolver = Awaited<ReturnType<typeof createGenreResolver>>
export type ArtistResolver = Awaited<ReturnType<typeof createArtistResolver>>

export function toReference(id: string, weak = false) {
  return {_type: 'reference', _ref: id, ...(weak ? {_weak: true} : {})}
}

export function toReferenceArray(ids: string[], weak = false) {
  return ids.map((id) => ({_key: newKey(), ...toReference(id, weak)}))
}
