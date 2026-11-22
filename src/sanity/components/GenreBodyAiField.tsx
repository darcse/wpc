import {ComposeSparklesIcon} from '@sanity/icons'
import {Button, Dialog, Flex, Stack, Text, Tooltip} from '@sanity/ui'
import {useCallback, useState, type ReactNode} from 'react'
import {
  getPublishedId,
  useClient,
  useDocumentOperation,
  useFormValue,
  type FieldProps,
} from 'sanity'

import type {PortableTextBlock, SourceDraft} from '@/lib/studio-ai/types'
import {apiVersion} from '../env'
import {AiWritingDialog} from '../actions/AiWritingDialog'

/**
 * Genre `body` field wrapper: title row with always-visible "AI 글쓰기" text button.
 * Reuses AiWritingDialog; patches unpublished draft fields only.
 */
export function GenreBodyAiField(props: FieldProps) {
  const client = useClient({apiVersion})
  const docId = useFormValue(['_id']) as string | undefined
  const docType = useFormValue(['_type']) as string | undefined
  const genreName = useFormValue(['name'])
  const existingSummary = useFormValue(['summary'])
  const existingBody = useFormValue(['body'])
  const existingSources = useFormValue(['sources'])

  const publishedId = docId ? getPublishedId(docId) : ''
  const {patch} = useDocumentOperation(publishedId || 'noop', docType || 'genre')

  const [open, setOpen] = useState(false)
  const [gateMessage, setGateMessage] = useState('')

  const readOnly = Boolean(
    'inputProps' in props &&
      props.inputProps &&
      'readOnly' in props.inputProps &&
      props.inputProps.readOnly,
  )

  const nameOk = typeof genreName === 'string' && genreName.trim().length > 0
  const hasDocument = Boolean(docId)
  const canUse = Boolean(!readOnly && hasDocument && nameOk)

  const disabledReason = readOnly
    ? '읽기 전용에서는 사용할 수 없습니다'
    : !hasDocument || !nameOk
      ? '이름을 입력해 문서를 만든 뒤 사용하세요'
      : undefined

  const close = useCallback(() => {
    setOpen(false)
    setGateMessage('')
  }, [])

  const openDialog = useCallback(() => {
    setGateMessage('')
    if (!canUse) {
      setGateMessage(
        disabledReason || '이름을 입력해 문서를 만든 뒤 사용하세요',
      )
      return
    }
    setOpen(true)
  }, [canUse, disabledReason])

  const apply = useCallback(
    (payload: {
      summary?: string
      body?: PortableTextBlock[]
      sources?: SourceDraft[]
    }) => {
      if (!canUse || !publishedId) {
        setGateMessage('이름을 입력해 문서를 만든 뒤 사용하세요')
        setOpen(false)
        return
      }

      const patches: Array<Record<string, unknown>> = []
      if (payload.summary !== undefined) {
        patches.push({set: {summary: payload.summary}})
      }
      if (payload.body !== undefined) {
        patches.push({set: {body: payload.body}})
      }
      if (payload.sources !== undefined) {
        patches.push({set: {sources: payload.sources}})
      }
      if (patches.length === 0) return

      try {
        patch.execute(patches)
        // Published-only docs: patch creates a draft and enables Publish (Studio default).
      } catch {
        setGateMessage('이름을 입력해 문서를 만든 뒤 사용하세요')
        setOpen(false)
      }
    },
    [canUse, publishedId, patch],
  )

  return (
    <Stack space={3}>
      <Flex align="center" justify="space-between" gap={3} wrap="wrap">
        <Stack space={2} flex={1}>
          <Text size={1} weight="semibold">
            {props.title || '본문'}
          </Text>
          {props.description ? (
            <Text size={1} muted>
              {props.description}
            </Text>
          ) : null}
          <Text size={1} muted>
            요약·본문·출처 초안을 만듭니다
          </Text>
        </Stack>

        <Tooltip
          content={
            <TooltipPad>
              <Text size={1}>
                {readOnly
                  ? '읽기 전용에서는 사용할 수 없습니다'
                  : '요약·본문·출처 초안을 만듭니다'}
              </Text>
            </TooltipPad>
          }
          placement="top"
          portal
        >
          <Button
            text="AI 글쓰기"
            icon={ComposeSparklesIcon}
            mode="ghost"
            tone="primary"
            disabled={readOnly}
            onClick={openDialog}
          />
        </Tooltip>
      </Flex>

      {readOnly ? (
        <Text size={1} muted>
          읽기 전용에서는 사용할 수 없습니다
        </Text>
      ) : null}

      {gateMessage ? (
        <Text size={1} muted>
          {gateMessage}
        </Text>
      ) : null}

      {props.renderDefault({
        ...props,
        title: undefined,
        description: undefined,
      })}

      {open ? (
        <Dialog
          header="AI 글쓰기"
          id="genre-body-ai-writing"
          onClose={close}
          width={1}
          zOffset={1000}
        >
          <AiWritingDialog
            client={client}
            genreName={typeof genreName === 'string' ? genreName : ''}
            existingSummary={
              typeof existingSummary === 'string' ? existingSummary : null
            }
            existingBody={existingBody}
            existingSources={existingSources}
            onClose={close}
            onApply={apply}
          />
        </Dialog>
      ) : null}
    </Stack>
  )
}

function TooltipPad({children}: {children: ReactNode}) {
  return <div style={{padding: '0.5rem 0.75rem'}}>{children}</div>
}
