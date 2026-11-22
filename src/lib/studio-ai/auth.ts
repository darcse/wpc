import {apiVersion, projectId} from '@/sanity/env'

export type AuthResult =
  | {ok: true}
  | {ok: false; status: 401 | 502}

/**
 * Verify Sanity Studio editor Bearer token via /users/me.
 * Token is never logged or returned.
 */
export async function verifyStudioEditor(
  authorizationHeader: string | null,
): Promise<AuthResult> {
  if (
    !authorizationHeader ||
    !authorizationHeader.toLowerCase().startsWith('bearer ')
  ) {
    return {ok: false, status: 401}
  }

  const token = authorizationHeader.slice(7).trim()
  if (!token) {
    return {ok: false, status: 401}
  }

  let meRes: Response
  try {
    meRes = await fetch(
      `https://${projectId}.api.sanity.io/v${apiVersion}/users/me`,
      {
        headers: {Authorization: `Bearer ${token}`},
        cache: 'no-store',
      },
    )
  } catch {
    return {ok: false, status: 502}
  }

  let body: unknown
  try {
    body = await meRes.json()
  } catch {
    return {ok: false, status: 502}
  }

  const id =
    body && typeof body === 'object' && 'id' in body
      ? (body as {id: unknown}).id
      : null

  if (typeof id !== 'string' || id.length === 0) {
    return {ok: false, status: 401}
  }

  return {ok: true}
}
