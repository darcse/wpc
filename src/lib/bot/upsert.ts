import type {SanityClient} from 'next-sanity'

import {extractAppleMusicAlbumRef, lookupAppleAlbumCover, type AppleAlbumInfo} from './appleMusic'
import {uploadImageFromUrl} from './image'
import {
  createArtistResolver,
  createGenreResolver,
  toReference,
  toReferenceArray,
} from './references'
import type {AlbumLinksPatch, FieldError, ValidatedInput} from './validate'

export type UpsertResult =
  | {
      action: 'created' | 'updated'
      id: string
      slug: string
      path: string
      warnings: string[]
      apple?: AppleAlbumInfo
    }
  | {action: 'conflict'; existingId: string; slug: string}
  | {action: 'invalid'; errors: FieldError[]}

const PATH_PREFIX = {artist: '/artists', genre: '/genres', album: '/albums'} as const

type ExistingDoc = {
  _id: string
  name?: string
  nameAlt?: string
  title?: string
  titleAlt?: string
  links?: AlbumLinksPatch
  coverUrl?: string
}

export async function upsertDocument(
  client: SanityClient,
  input: ValidatedInput,
): Promise<UpsertResult> {
  const warnings: string[] = []
  const set: Record<string, unknown> = {...input.set, aiGenerated: true}
  const unset: string[] = []

  const projection =
    input.type === 'album'
      ? `{_id, title, titleAlt, links, coverUrl}`
      : `{_id, name, nameAlt}`
  const sameSlug = await client.fetch<ExistingDoc[]>(
    `*[_type == $type && slug.current == $slug]${projection}`,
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

  let apple: AppleAlbumInfo | undefined
  if (input.type === 'album') {
    const albumResult = await applyAlbumFields(
      client,
      input,
      published[0],
      existingId,
      set,
      unset,
      warnings,
    )
    if (albumResult.error) return albumResult.error
    apple = albumResult.apple
  }

  let id: string
  let action: 'created' | 'updated'
  if (existingId) {
    let patch = client.patch(existingId).set(set)
    if (input.type === 'album' && input.linksPatch) {
      const nested: Record<string, string> = {}
      for (const [key, value] of Object.entries(input.linksPatch)) {
        if (typeof value === 'string') nested[`links.${key}`] = value
      }
      if (Object.keys(nested).length > 0) {
        patch = patch.setIfMissing({links: {}}).set(nested)
      }
    }
    if (unset.length > 0) patch = patch.unset(unset)
    await patch.commit()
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
    ...(apple ? {apple} : {}),
  }
}

async function applyAlbumFields(
  client: SanityClient,
  input: ValidatedInput,
  existing: ExistingDoc | undefined,
  existingId: string | undefined,
  set: Record<string, unknown>,
  unset: string[],
  warnings: string[],
): Promise<{error?: UpsertResult; apple?: AppleAlbumInfo}> {
  if (input.artistNames !== undefined) {
    const resolve = await createArtistResolver(client)
    const ids: string[] = []
    for (const name of input.artistNames) {
      const {id, ambiguous} = resolve(name)
      if (!id) {
        warnings.push(`artists: '${name}' 아티스트를 찾지 못해 연결하지 않았습니다.`)
        continue
      }
      if (ambiguous) {
        warnings.push(`artists: '${name}'에 맞는 아티스트가 여러 개라 ${id}에 연결했습니다.`)
      }
      if (!ids.includes(id)) ids.push(id)
    }
    if (ids.length === 0) {
      if (!existingId) {
        return {
          error: {
            action: 'invalid',
            errors: [
              {
                field: 'data.artists',
                message: '아티스트를 하나도 찾지 못해 새 앨범을 저장하지 않았습니다.',
              },
            ],
          },
        }
      }
      warnings.push('artists: 보낸 아티스트를 하나도 찾지 못해 기존 값을 유지했습니다.')
    } else {
      set.artists = toReferenceArray(ids)
    }
  } else if (!existingId) {
    return {
      error: {
        action: 'invalid',
        errors: [{field: 'data.artists', message: '새 앨범에는 아티스트 이름이 필요합니다.'}],
      },
    }
  }

  if (input.linksPatch && !existingId) {
    set.links = {...input.linksPatch}
  }

  let apple: AppleAlbumInfo | undefined
  if (input.appleMusicUrl) {
    const lookup = await lookupAppleAlbumCover(input.appleMusicUrl)
    if (lookup.apple) apple = lookup.apple
    if (lookup.ok) {
      set.coverUrl = lookup.coverUrl
    } else {
      const previousId = existing?.links?.appleMusic
        ? extractAppleMusicAlbumRef(existing.links.appleMusic)?.albumId
        : undefined
      const nextId = extractAppleMusicAlbumRef(input.appleMusicUrl)?.albumId
      if (existingId && previousId !== nextId) {
        unset.push('coverUrl')
        warnings.push('커버: Apple Music 커버를 찾지 못해 기존 커버 주소를 지웠습니다.')
      } else if (existingId && previousId === nextId) {
        warnings.push('커버: Apple Music 커버를 찾지 못해 기존 커버 주소를 유지했습니다.')
      } else {
        warnings.push(lookup.warning)
      }
    }
  }

  return {apple}
}
