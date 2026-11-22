import {GoogleGenAI} from '@google/genai'

import {collectBodyStyles, markdownToBodyBlocks} from './markdownToBody'
import {newKey} from './keys'
import type {GenreDraftResult, SourceDraft} from './types'

/** Confirmed 2026-11-22: Google Search grounding supported Flash model. */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash'

const SYSTEM_PROMPT = `당신은 Wet Pillow Club(슈게이징·주변 밴드 음악 아카이브)의 장르 소개 초안 작성기다.
규칙을 반드시 지켜라.
- 한국어로 쓴다.
- 웹검색으로 확인되는 내용만 서술한다. 확인되지 않으면 단정하지 않는다.
- 연도·멤버·수치 등 구체 사실은 근거가 있을 때만 쓰고, 자료마다 다르면 '자료마다 다르다'고 적는다. 장르의 시작 시기를 단일 연도로 단정하지 않는다.
- 원문 문장을 그대로 길게 옮기지 말고 재서술한다.
- 큰따옴표 직접 인용과 실존 인물 발언을 쓰지 않는다.
- '저는 AI로서' 같은 메타 문장을 쓰지 않는다.
- 본문 마크다운은 ## / ### 소제목, 문단, 목록(- 또는 1.), **굵게**, *기울임*, > 인용, [텍스트](url) 링크만 사용한다.
- # 제목(h1), 표, 코드블록, 이미지는 쓰지 않는다.
- summary는 1~2문장, 공백 포함 160자 이하.
- bodyMarkdown은 한국어 본문 약 800~1500자.
- 응답은 오직 JSON 객체 하나만: {"summary":"...","bodyMarkdown":"...","sources":[{"title":"...","url":"https://..."}]}
- sources에는 실제로 참고한 웹 출처만 넣고, 없으면 빈 배열.`

type GenerateInput = {
  topic: string
  extraInstructions?: string
  signal?: AbortSignal
}

function getModel(): string {
  const fromEnv = process.env.GEMINI_MODEL?.trim()
  return fromEnv || DEFAULT_GEMINI_MODEL
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) {
    throw new Error('MISSING_API_KEY')
  }
  return key
}

export async function generateGenreDraft(
  input: GenerateInput,
): Promise<GenreDraftResult> {
  const model = getModel()
  const ai = new GoogleGenAI({apiKey: getApiKey()})
  const topic = input.topic.trim()
  const extra = input.extraInstructions?.trim() || ''

  const userPrompt = [
    `장르 주제: ${topic}`,
    extra ? `추가 지시: ${extra}` : null,
    '위 규칙에 맞는 JSON만 출력하라.',
  ]
    .filter(Boolean)
    .join('\n')

  let geminiCalls = 0
  const warnings: string[] = []

  // Call 1: Google Search grounding + free-form JSON text (no responseMimeType;
  // mime+search is unsupported on some paths — T-016). Confirmed model: gemini-3.8-flash.
  const grounded = await withRetry(() => {
    geminiCalls += 1
    return ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: [{googleSearch: {}}],
        temperature: 0.7,
        abortSignal: input.signal,
      },
    })
  })

  const text = grounded.text?.trim() || ''
  const groundingSources = extractGroundingSources(grounded)
  let parsed = parseDraftJson(text)

  // Call 2 (only if JSON parse failed): structure without search.
  if (!parsed) {
    const structured = await withRetry(() => {
      geminiCalls += 1
      return ai.models.generateContent({
        model,
        contents: `다음 장르 소개 초안을 JSON으로만 정리하라. 키: summary, bodyMarkdown, sources[{title,url}]. summary≤160자.\n\n원문:\n${text.slice(0, 12000)}`,
        config: {
          systemInstruction:
            '유효한 JSON 객체만 출력한다. 마크다운 코드펜스 금지.',
          responseMimeType: 'application/json',
          temperature: 0.2,
          abortSignal: input.signal,
        },
      })
    })
    parsed = parseDraftJson(structured.text?.trim() || '')
  }

  if (!parsed) {
    throw new Error('PARSE_FAILED')
  }

  let summary = parsed.summary.replace(/\s+/g, ' ').trim()
  if (summary.length > 160) {
    summary = summary.slice(0, 160).trim()
    warnings.push('요약이 160자를 넘어 잘랐습니다')
  }
  if (!summary) {
    throw new Error('EMPTY_SUMMARY')
  }

  const body = markdownToBodyBlocks(parsed.bodyMarkdown)
  if (body.length === 0) {
    throw new Error('EMPTY_BODY')
  }

  const mergedSources = mergeSources(parsed.sources, groundingSources)
  if (mergedSources.length === 0) {
    warnings.push('검색 근거 출처가 없습니다. 적용 전 내용을 더 확인하세요')
  }

  const styles = collectBodyStyles(body)
  if (styles.includes('h1') || styles.some((s) => s.startsWith('table'))) {
    warnings.push('허용되지 않는 본문 스타일이 감지되어 정리했습니다')
  }

  return {
    summary,
    body,
    sources: mergedSources,
    warnings,
    meta: {
      model,
      geminiCalls,
      bodyStyles: styles.filter((s) => s !== 'h1'),
    },
  }
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    const status = getErrorStatus(err)
    if (status === 429 || status === 503) {
      await sleep(800)
      return fn()
    }
    throw err
  }
}

function getErrorStatus(err: unknown): number | undefined {
  if (err && typeof err === 'object' && 'status' in err) {
    const s = (err as {status?: unknown}).status
    return typeof s === 'number' ? s : undefined
  }
  return undefined
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function parseDraftJson(text: string): {
  summary: string
  bodyMarkdown: string
  sources: Array<{title: string; url?: string}>
} | null {
  if (!text) return null
  let raw = text.trim()
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) raw = fence[1].trim()
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    const obj = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>
    const summary = typeof obj.summary === 'string' ? obj.summary : ''
    const bodyMarkdown =
      typeof obj.bodyMarkdown === 'string'
        ? obj.bodyMarkdown
        : typeof obj.body === 'string'
          ? obj.body
          : ''
    const sourcesRaw = Array.isArray(obj.sources) ? obj.sources : []
    const sources: Array<{title: string; url?: string}> = []
    for (const s of sourcesRaw) {
      if (!s || typeof s !== 'object') continue
      const title = (s as {title?: unknown}).title
      const url = (s as {url?: unknown}).url
      if (typeof title !== 'string' || !title.trim()) continue
      const item: {title: string; url?: string} = {title: title.trim()}
      if (typeof url === 'string' && url.trim()) item.url = url.trim()
      sources.push(item)
    }
    if (!summary.trim() || !bodyMarkdown.trim()) return null
    return {summary, bodyMarkdown, sources}
  } catch {
    return null
  }
}

function extractGroundingSources(response: {
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{
        web?: {uri?: string; title?: string}
      }>
    }
  }>
}): Array<{title: string; url?: string}> {
  const chunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  const out: Array<{title: string; url?: string}> = []
  for (const chunk of chunks) {
    const web = chunk.web
    if (!web?.uri) continue
    out.push({
      title: (web.title || web.uri).trim(),
      url: web.uri.trim(),
    })
  }
  return out
}

function mergeSources(
  fromModel: Array<{title: string; url?: string}>,
  fromGrounding: Array<{title: string; url?: string}>,
): SourceDraft[] {
  const seen = new Set<string>()
  const result: SourceDraft[] = []
  for (const s of [...fromModel, ...fromGrounding]) {
    const url = s.url?.trim()
    const key = (url || s.title).toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    const item: SourceDraft = {
      _type: 'sourceItem',
      _key: newKey(),
      title: s.title.slice(0, 200),
    }
    if (url && /^https?:\/\//i.test(url)) {
      item.url = url
    }
    result.push(item)
  }
  return result
}
