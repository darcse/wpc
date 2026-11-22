import {ComposeSparklesIcon} from '@sanity/icons'
import {useCallback, useState} from 'react'
import {
  getPublishedId,
  useClient,
  useDocumentOperation,
  type DocumentActionComponent,
} from 'sanity'

import type {PortableTextBlock, SourceDraft} from '@/lib/studio-ai/types'
import {apiVersion} from '../env'
import {AiWritingDialog} from './AiWritingDialog'

/**
 * Genre AI writing: generate draft via server Gemini route, preview, then
 * patch unpublished fields. Does not publish. Does not change aiGenerated.
 */
export const AiWritingAction: DocumentActionComponent = function AiWritingAction(
  props,
) {
  const client = useClient({apiVersion})
  const publishedId = getPublishedId(props.id)
  const {patch} = useDocumentOperation(publishedId, props.type)
  const [open, setOpen] = useState(false)

  const doc = (props.draft || props.published) as
    | (Record<string, unknown> & {_id?: string})
    | null
  const genreName = typeof doc?.name === 'string' ? doc.name : ''
  const existingSummary =
    typeof doc?.summary === 'string' ? doc.summary : null
  const existingBody = doc?.body
  const existingSources = doc?.sources

  const close = useCallback(() => setOpen(false), [])

  const apply = useCallback(
    (payload: {
      summary?: string
      body?: PortableTextBlock[]
      sources?: SourceDraft[]
    }) => {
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
      if (patches.length > 0) {
        patch.execute(patches)
      }
    },
    [patch],
  )

  return {
    label: 'AI 글쓰기',
    icon: ComposeSparklesIcon,
    onHandle: () => setOpen(true),
    dialog: open
      ? {
          type: 'dialog',
          header: 'AI 글쓰기',
          width: 'medium',
          onClose: close,
          content: (
            <AiWritingDialog
              client={client}
              genreName={genreName}
              existingSummary={existingSummary}
              existingBody={existingBody}
              existingSources={existingSources}
              onClose={close}
              onApply={apply}
            />
          ),
        }
      : null,
  }
}

AiWritingAction.displayName = 'AiWritingAction'
