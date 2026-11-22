import {NextResponse, type NextRequest} from 'next/server'

import {apiVersion, projectId} from '@/sanity/env'

export async function POST(req: NextRequest) {
  const header = req.headers.get('authorization')
  if (!header || !header.toLowerCase().startsWith('bearer ')) {
    return NextResponse.json({ok: false}, {status: 401})
  }

  const token = header.slice(7).trim()
  if (!token) {
    return NextResponse.json({ok: false}, {status: 401})
  }

  // Token is used only for this Sanity /users/me call — never logged or returned.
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
    return NextResponse.json({ok: false}, {status: 502})
  }

  let body: unknown
  try {
    body = await meRes.json()
  } catch {
    return NextResponse.json({ok: false}, {status: 502})
  }

  // Sanity may return HTTP 200 with id: null for unauthenticated requests.
  const id =
    body && typeof body === 'object' && 'id' in body
      ? (body as {id: unknown}).id
      : null

  if (typeof id !== 'string' || id.length === 0) {
    return NextResponse.json({ok: false}, {status: 401})
  }

  return NextResponse.json({ok: true})
}

export function GET() {
  return NextResponse.json({ok: false}, {status: 405})
}
