import type {SanityClient} from '@sanity/client'

import {projectId} from '../env'

/**
 * Best-effort Studio session token for calling same-origin API routes.
 * Tries useClient config token, then localStorage key used by Studio token auth.
 * Never logs the token.
 */
export function getStudioAuthToken(client: SanityClient): string | null {
  const fromConfig = client.config().token
  if (typeof fromConfig === 'string' && fromConfig.trim()) {
    return fromConfig.trim()
  }

  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(`__studio_auth_token_${projectId}`)
    if (!raw) return null

    const trimmed = raw.trim()
    if (!trimmed) return null

    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed) as {token?: unknown}
      if (typeof parsed.token === 'string' && parsed.token.trim()) {
        return parsed.token.trim()
      }
      return null
    }

    return trimmed
  } catch {
    return null
  }
}
