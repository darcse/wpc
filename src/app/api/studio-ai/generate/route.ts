import {NextResponse, type NextRequest} from 'next/server'

import {verifyStudioEditor} from '@/lib/studio-ai/auth'
import {generateGenreDraft} from '@/lib/studio-ai/generateGenreDraft'

export const maxDuration = 120

const MAX_TOPIC = 500
const MAX_EXTRA = 1000
const MAX_BODY_BYTES = 16_384

type GenerateBody = {
  type?: unknown
  topic?: unknown
  extraInstructions?: unknown
}

export async function POST(req: NextRequest) {
  const auth = await verifyStudioEditor(req.headers.get('authorization'))
  if (!auth.ok) {
    return NextResponse.json(
      {ok: false, message: '인증에 실패했습니다. Studio에 다시 로그인해 주세요.'},
      {status: auth.status},
    )
  }

  const raw = await req.arrayBuffer()
  if (raw.byteLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      {ok: false, message: '요청 본문이 너무 큽니다.'},
      {status: 413},
    )
  }

  let parsed: GenerateBody
  try {
    parsed = JSON.parse(new TextDecoder().decode(raw)) as GenerateBody
  } catch {
    return NextResponse.json(
      {ok: false, message: '요청 형식이 올바르지 않습니다.'},
      {status: 400},
    )
  }

  if (parsed.type !== 'genre') {
    return NextResponse.json(
      {ok: false, message: '허용되지 않은 문서 타입입니다.'},
      {status: 400},
    )
  }

  const topic = typeof parsed.topic === 'string' ? parsed.topic.trim() : ''
  if (!topic) {
    return NextResponse.json(
      {ok: false, message: '요청 문구를 입력해 주세요.'},
      {status: 400},
    )
  }
  if (topic.length > MAX_TOPIC) {
    return NextResponse.json(
      {
        ok: false,
        message: `요청 문구는 ${MAX_TOPIC}자 이하여야 합니다.`,
      },
      {status: 400},
    )
  }

  const extraInstructions =
    typeof parsed.extraInstructions === 'string'
      ? parsed.extraInstructions.trim()
      : ''
  if (extraInstructions.length > MAX_EXTRA) {
    return NextResponse.json(
      {
        ok: false,
        message: `추가 지시는 ${MAX_EXTRA}자 이하여야 합니다.`,
      },
      {status: 400},
    )
  }

  try {
    const draft = await generateGenreDraft({
      topic,
      extraInstructions: extraInstructions || undefined,
      signal: req.signal,
    })
    return NextResponse.json({ok: true, draft})
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        {ok: false, message: '요청이 취소되었습니다.'},
        {status: 499},
      )
    }
    const code = err instanceof Error ? err.message : ''
    if (code === 'MISSING_API_KEY') {
      return NextResponse.json(
        {ok: false, message: '서버 설정 오류로 생성할 수 없습니다.'},
        {status: 500},
      )
    }
    if (code === 'PARSE_FAILED' || code === 'EMPTY_SUMMARY' || code === 'EMPTY_BODY') {
      return NextResponse.json(
        {
          ok: false,
          message:
            '생성 결과를 해석하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        },
        {status: 502},
      )
    }
    return NextResponse.json(
      {
        ok: false,
        message:
          '초안 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.',
      },
      {status: 502},
    )
  }
}

export function GET() {
  return NextResponse.json({ok: false}, {status: 405})
}
