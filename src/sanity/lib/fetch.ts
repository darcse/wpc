import type {QueryParams} from 'next-sanity'

import {client} from './client'

type FetchWithTagsOptions = {
  params?: QueryParams
  tags: string[]
}

/**
 * Server-side Sanity fetch with Next cache tags (CC OFF).
 * Production uses revalidate: false — pair with webhook tag revalidation.
 * In development (no webhook) the data cache is skipped with cache: 'no-store'.
 */
export function fetchWithTags<T>(
  query: string,
  {params = {}, tags}: FetchWithTagsOptions,
): Promise<T> {
  if (process.env.NODE_ENV === 'development') {
    return client.fetch<T>(query, params, {cache: 'no-store'})
  }
  return client.fetch<T>(query, params, {
    next: {tags, revalidate: false},
  })
}
