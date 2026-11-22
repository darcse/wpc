import {
  Box,
  Button,
  Card,
  Checkbox,
  Flex,
  Spinner,
  Stack,
  Text,
  TextArea,
  TextInput,
} from '@sanity/ui'
import {useCallback, useMemo, useRef, useState} from 'react'
import type {SanityClient} from '@sanity/client'

import {getStudioAuthToken} from '../studio/getStudioAuthToken'
import type {
  GenreDraftResult,
  PortableTextBlock,
  SourceDraft,
} from '@/lib/studio-ai/types'

type FieldChoice = 'replace' | 'keep'

type Props = {
  client: SanityClient
  genreName: string
  existingSummary?: string | null
  existingBody?: unknown
  existingSources?: unknown
  onClose: () => void
  onApply: (payload: {
    summary?: string
    body?: PortableTextBlock[]
    sources?: SourceDraft[]
  }) => void
}

type Phase = 'form' | 'loading' | 'preview' | 'error'

export function AiWritingDialog(props: Props) {
  const {
    client,
    genreName,
    existingSummary,
    existingBody,
    existingSources,
    onClose,
    onApply,
  } = props

  const [topic, setTopic] = useState(genreName || '')
  const [extra, setExtra] = useState('')
  const [phase, setPhase] = useState<Phase>('form')
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<GenreDraftResult | null>(null)
  const [selectedSourceKeys, setSelectedSourceKeys] = useState<Set<string>>(
    new Set(),
  )
  const [summaryChoice, setSummaryChoice] = useState<FieldChoice>('replace')
  const [bodyChoice, setBodyChoice] = useState<FieldChoice>('replace')
  const abortRef = useRef<AbortController | null>(null)

  const hasExistingSummary = Boolean(
    typeof existingSummary === 'string' && existingSummary.trim(),
  )
  const hasExistingBody = Array.isArray(existingBody) && existingBody.length > 0
  const existingSourceList = useMemo(
    () =>
      Array.isArray(existingSources)
        ? (existingSources as SourceDraft[])
        : [],
    [existingSources],
  )

  const canRun = topic.trim().length > 0 && phase !== 'loading'

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setPhase('form')
    setError('')
  }, [])

  const runGenerate = useCallback(async () => {
    const token = getStudioAuthToken(client)
    if (!token) {
      setPhase('error')
      setError('토큰 없음 — Studio 세션 토큰을 얻지 못했습니다')
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setPhase('loading')
    setError('')
    setDraft(null)

    try {
      const res = await fetch('/api/studio-ai/generate', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'genre',
          topic: topic.trim(),
          extraInstructions: extra.trim() || undefined,
        }),
        signal: controller.signal,
      })

      const data = (await res.json()) as {
        ok?: boolean
        message?: string
        draft?: GenreDraftResult
      }

      if (!res.ok || !data.ok || !data.draft) {
        setPhase('error')
        if (res.status === 401) {
          setError('인증 실패 — Studio에 다시 로그인해 주세요')
        } else if (res.status === 408 || res.status === 504) {
          setError('시간 초과 — 잠시 후 다시 시도해 주세요')
        } else {
          setError(data.message || '초안 생성에 실패했습니다')
        }
        return
      }

      setDraft(data.draft)
      setSelectedSourceKeys(new Set(data.draft.sources.map((s) => s._key)))
      setSummaryChoice(hasExistingSummary ? 'keep' : 'replace')
      setBodyChoice(hasExistingBody ? 'keep' : 'replace')
      setPhase('preview')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setPhase('form')
        setError('')
        return
      }
      setPhase('error')
      setError('서버 오류 — 요청을 보내지 못했습니다')
    } finally {
      abortRef.current = null
    }
  }, [client, topic, extra, hasExistingSummary, hasExistingBody])

  const previewText = useMemo(
    () => (draft ? blocksToPlainPreview(draft.body) : ''),
    [draft],
  )

  const apply = useCallback(() => {
    if (!draft) return
    const payload: {
      summary?: string
      body?: PortableTextBlock[]
      sources?: SourceDraft[]
    } = {}

    if (!hasExistingSummary || summaryChoice === 'replace') {
      payload.summary = draft.summary
    }
    if (!hasExistingBody || bodyChoice === 'replace') {
      payload.body = draft.body
    }

    const chosen = draft.sources.filter((s) => selectedSourceKeys.has(s._key))
    const merged = mergeSourcesAppend(existingSourceList, chosen)
    payload.sources = merged

    onApply(payload)
    onClose()
  }, [
    draft,
    hasExistingSummary,
    hasExistingBody,
    summaryChoice,
    bodyChoice,
    selectedSourceKeys,
    existingSourceList,
    onApply,
    onClose,
  ])

  return (
    <Box padding={4} style={{maxHeight: '70vh', overflow: 'auto'}}>
      <Stack space={4}>
        <Stack space={2}>
          <Text size={1} weight="semibold">
            요청
          </Text>
          <TextInput
            value={topic}
            onChange={(e) => setTopic(e.currentTarget.value)}
            disabled={phase === 'loading'}
            placeholder="장르 이름"
          />
        </Stack>

        <Stack space={2}>
          <Text size={1} weight="semibold">
            추가 지시 (선택)
          </Text>
          <TextArea
            value={extra}
            onChange={(e) => setExtra(e.currentTarget.value)}
            disabled={phase === 'loading'}
            rows={3}
            placeholder="강조할 맥락, 피할 내용 등"
          />
        </Stack>

        <Flex gap={2}>
          <Button
            text="실행"
            tone="primary"
            disabled={!canRun}
            onClick={() => void runGenerate()}
          />
          {phase === 'loading' ? (
            <Button text="취소" mode="ghost" onClick={cancel} />
          ) : (
            <Button text="닫기" mode="ghost" onClick={onClose} />
          )}
        </Flex>

        {phase === 'loading' ? (
          <Flex align="center" gap={3}>
            <Spinner muted />
            <Text size={1}>검색 근거로 초안을 만드는 중…</Text>
          </Flex>
        ) : null}

        {phase === 'error' ? (
          <Card padding={3} tone="critical" border>
            <Stack space={3}>
              <Text size={1}>{error}</Text>
              <Button
                text="다시 시도"
                onClick={() => {
                  setPhase('form')
                  setError('')
                }}
              />
            </Stack>
          </Card>
        ) : null}

        {phase === 'preview' && draft ? (
          <Stack space={4}>
            {draft.warnings.length > 0 ? (
              <Card padding={3} tone="caution" border>
                <Stack space={2}>
                  {draft.warnings.map((w) => (
                    <Text key={w} size={1}>
                      {w}
                    </Text>
                  ))}
                </Stack>
              </Card>
            ) : null}

            <Stack space={2}>
              <Flex align="center" justify="space-between">
                <Text size={1} weight="semibold">
                  요약
                </Text>
                {hasExistingSummary ? (
                  <Flex gap={3}>
                    <Choice
                      label="교체"
                      checked={summaryChoice === 'replace'}
                      onChange={() => setSummaryChoice('replace')}
                    />
                    <Choice
                      label="유지"
                      checked={summaryChoice === 'keep'}
                      onChange={() => setSummaryChoice('keep')}
                    />
                  </Flex>
                ) : null}
              </Flex>
              <Text size={2}>{draft.summary}</Text>
            </Stack>

            <Stack space={2}>
              <Flex align="center" justify="space-between">
                <Text size={1} weight="semibold">
                  본문 미리보기
                </Text>
                {hasExistingBody ? (
                  <Flex gap={3}>
                    <Choice
                      label="교체"
                      checked={bodyChoice === 'replace'}
                      onChange={() => setBodyChoice('replace')}
                    />
                    <Choice
                      label="유지"
                      checked={bodyChoice === 'keep'}
                      onChange={() => setBodyChoice('keep')}
                    />
                  </Flex>
                ) : null}
              </Flex>
              <Card padding={3} border tone="transparent">
                <Text
                  size={1}
                  style={{whiteSpace: 'pre-wrap', lineHeight: 1.5}}
                >
                  {previewText}
                </Text>
              </Card>
            </Stack>

            <Stack space={2}>
              <Text size={1} weight="semibold">
                출처 제안 (기존에 추가, URL 중복 제외)
              </Text>
              {draft.sources.length === 0 ? (
                <Text size={1} muted>
                  제안된 출처가 없습니다
                </Text>
              ) : (
                <Stack space={2}>
                  {draft.sources.map((s) => (
                    <Flex key={s._key} align="flex-start" gap={2}>
                      <Checkbox
                        checked={selectedSourceKeys.has(s._key)}
                        onChange={(e) => {
                          const next = new Set(selectedSourceKeys)
                          if (e.currentTarget.checked) next.add(s._key)
                          else next.delete(s._key)
                          setSelectedSourceKeys(next)
                        }}
                      />
                      <Stack space={1} flex={1}>
                        <Text size={1}>{s.title}</Text>
                        {s.url ? (
                          <Text size={0} muted>
                            {s.url}
                          </Text>
                        ) : null}
                      </Stack>
                    </Flex>
                  ))}
                </Stack>
              )}
            </Stack>

            <Button text="적용 (미발행 초안)" tone="positive" onClick={apply} />
          </Stack>
        ) : null}
      </Stack>
    </Box>
  )
}

function Choice({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <Flex align="center" gap={2} as="label" style={{cursor: 'pointer'}}>
      <Checkbox checked={checked} onChange={onChange} />
      <Text size={0}>{label}</Text>
    </Flex>
  )
}

function blocksToPlainPreview(blocks: PortableTextBlock[]): string {
  return blocks
    .map((b) => {
      const text = b.children.map((c) => c.text).join('')
      if (b.style === 'h2') return `## ${text}`
      if (b.style === 'h3') return `### ${text}`
      if (b.style === 'blockquote') return `> ${text}`
      if (b.listItem === 'bullet') return `• ${text}`
      if (b.listItem === 'number') return `1. ${text}`
      return text
    })
    .filter(Boolean)
    .join('\n\n')
}

function mergeSourcesAppend(
  existing: SourceDraft[],
  incoming: SourceDraft[],
): SourceDraft[] {
  const seen = new Set(
    existing
      .map((s) => (typeof s.url === 'string' ? s.url.toLowerCase() : ''))
      .filter(Boolean),
  )
  const out = [...existing]
  for (const s of incoming) {
    const url = typeof s.url === 'string' ? s.url.toLowerCase() : ''
    if (url && seen.has(url)) continue
    if (url) seen.add(url)
    out.push(s)
  }
  return out
}
