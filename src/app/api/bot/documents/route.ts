import {NextResponse, type NextRequest} from 'next/server'

import {getBotEnv, verifyBearer} from '@/lib/bot/env'
import {upsertDocument} from '@/lib/bot/upsert'
import {validateInput} from '@/lib/bot/validate'

export const maxDuration = 60

const MAX_BODY_BYTES = 262_144

export async function POST(req: NextRequest) {
  const env = getBotEnv()
  if (!env.ok) {
    return NextResponse.json({ok: false, message: env.reason}, {status: 503})
  }

  if (!verifyBearer(req.headers.get('authorization'), env.secret)) {
    return NextResponse.json({ok: false, message: '인증에 실패했습니다.'}, {status: 401})
  }

  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ok: false, message: '요청 본문이 너무 큽니다.'}, {status: 413})
  }
  const raw = await req.arrayBuffer()
  if (raw.byteLength > MAX_BODY_BYTES) {
    return NextResponse.json({ok: false, message: '요청 본문이 너무 큽니다.'}, {status: 413})
  }

  let payload: unknown
  try {
    payload = JSON.parse(new TextDecoder().decode(raw))
  } catch {
    return NextResponse.json(
      {ok: false, errors: [{field: '', message: 'JSON 형식이 올바르지 않습니다.'}]},
      {status: 400},
    )
  }

  const validated = validateInput(payload)
  if (!validated.ok) {
    return NextResponse.json({ok: false, errors: validated.errors}, {status: 400})
  }

  try {
    const result = await upsertDocument(env.client, validated.value)
    if (result.action === 'invalid') {
      return NextResponse.json({ok: false, errors: result.errors}, {status: 400})
    }
    if (result.action === 'conflict') {
      return NextResponse.json(
        {
          ok: false,
          message: '이름으로 만든 슬러그가 이름이 다른 기존 문서와 겹칩니다. slug를 직접 지정하세요.',
          existingId: result.existingId,
          slug: result.slug,
        },
        {status: 409},
      )
    }
    return NextResponse.json({ok: true, ...result})
  } catch {
    console.error('bot documents write failed')
    return NextResponse.json(
      {ok: false, message: 'Sanity 쓰기에 실패했습니다.'},
      {status: 502},
    )
  }
}
