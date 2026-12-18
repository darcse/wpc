import type {SanityClient} from 'next-sanity'

import {uploadImageFromUrl} from './image'
import {createGenreResolver, toReference, toReferenceArray} from './references'
import type {ValidatedInput} from './validate'

export type UpsertResult =
  | {
      action: 'created' | 'updated'
      id: string
      slug: string
      path: string
      warnings: string[]
    }
  | {action: 'conflict'; existingId: string; slug: string}

const PATH_PREFIX = {artist: '/artists', genre: '/genres'} as const

export async function upsertDocument(
  client: SanityClient,
  input: ValidatedInput,
): Promise<UpsertResult> {
  const warnings: string[] = []
  const set: Record<string, unknown> = {...input.set, aiGenerated: true}

  const sameSlug = await client.fetch<Array<{_id: string; name?: string; nameAlt?: string}>>(
    `*[_type == $type && slug.current == $slug]{_id, name, nameAlt}`,
    {type: input.type, slug: input.slug},
    {cache: 'no-store'},
  )
  const published = sameSlug.filter((doc) => !doc._id.startsWith('drafts.'))
  const existingId = published[0]?._id
  if (existingId && input.slugAuto) {
    const target = input.name.trim().toLowerCase()
    const sameName = [published[0].name, published[0].nameAlt].some(
      (v) => v?.trim().toLowerCase() === target,
    )
    if (!sameName) return {action: 'conflict', existingId, slug: input.slug}
  }
  if (published.length > 1) {
    warnings.push(`같은 슬러그의 발행 문서가 ${published.length}개라 ${existingId}만 갱신했습니다.`)
  }
  if (sameSlug.some((doc) => doc._id.startsWith('drafts.'))) {
    warnings.push('같은 슬러그의 초안(drafts) 문서가 있지만 건드리지 않았습니다.')
  }

  const needsGenres =
    input.genreNames !== undefined ||
    input.parentGenreName !== undefined ||
    input.relatedGenreNames !== undefined
  if (needsGenres) {
    const resolve = await createGenreResolver(client)
    const ownNames = [input.name, input.nameAlt]
      .filter((v): v is string => Boolean(v))
      .map((v) => v.trim().toLowerCase())

    const resolveIds = (names: string[], label: string): string[] => {
      const ids: string[] = []
      for (const name of names) {
        if (input.type === 'genre' && ownNames.includes(name.toLowerCase())) {
          warnings.push(`${label}: 자기 자신('${name}')은 지정할 수 없어 제외했습니다.`)
          continue
        }
        const {id, ambiguous} = resolve(name)
        if (!id) {
          warnings.push(`${label}: '${name}' 장르를 찾지 못해 연결하지 않았습니다.`)
          continue
        }
        if (input.type === 'genre' && id === existingId) {
          warnings.push(`${label}: 자기 자신('${name}')은 지정할 수 없어 제외했습니다.`)
          continue
        }
        if (ambiguous) {
          warnings.push(`${label}: '${name}'에 맞는 장르가 여러 개라 ${id}에 연결했습니다.`)
        }
        if (!ids.includes(id)) ids.push(id)
      }
      return ids
    }

    if (input.genreNames !== undefined) {
      const ids = resolveIds(input.genreNames, 'genres')
      if (ids.length > 0 || input.genreNames.length === 0) set.genres = toReferenceArray(ids)
    }
    if (input.parentGenreName !== undefined) {
      const [id] = resolveIds([input.parentGenreName], 'parentGenre')
      if (id) set.parentGenre = toReference(id)
    }
    if (input.relatedGenreNames !== undefined) {
      const ids = resolveIds(input.relatedGenreNames, 'relatedGenres')
      if (ids.length > 0 || input.relatedGenreNames.length === 0) {
        set.relatedGenres = toReferenceArray(ids, true)
      }
    }
  }

  if (input.image) {
    const uploaded = await uploadImageFromUrl(client, input.image.url, input.image.alt)
    if (uploaded.ok) set.image = uploaded.value
    else warnings.push(uploaded.warning)
  }

  let id: string
  let action: UpsertResult['action']
  if (existingId) {
    await client.patch(existingId).set(set).commit()
    id = existingId
    action = 'updated'
  } else {
    const created = await client.create({
      _type: input.type,
      ...set,
      slug: {_type: 'slug', current: input.slug},
    })
    id = created._id
    action = 'created'
  }

  return {
    action,
    id,
    slug: input.slug,
    path: `${PATH_PREFIX[input.type]}/${input.slug}`,
    warnings,
  }
}
