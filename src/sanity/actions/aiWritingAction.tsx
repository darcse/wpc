import {ComposeSparklesIcon} from '@sanity/icons'
import {Box, Spinner, Stack, Text} from '@sanity/ui'
import {useCallback, useState} from 'react'
import {useClient, type DocumentActionComponent} from 'sanity'

import {apiVersion} from '../env'
import {getStudioAuthToken} from '../studio/getStudioAuthToken'

type CheckStatus = 'idle' | 'checking' | 'ok' | 'fail'

/**
 * Genre-only document action: opens a dialog and verifies Studio editor auth
 * against /api/studio-ai/auth-check. Does not read or mutate the document.
 * Does not call Gemini.
 */
export const AiWritingAction: DocumentActionComponent = function AiWritingAction() {
  const client = useClient({apiVersion})
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<CheckStatus>('idle')
  const [message, setMessage] = useState('')

  const close = useCallback(() => {
    setOpen(false)
    setStatus('idle')
    setMessage('')
  }, [])

  const runAuthCheck = useCallback(async () => {
    setStatus('checking')
    setMessage('인증 확인 중…')

    const token = getStudioAuthToken(client)
    if (!token) {
      setStatus('fail')
      setMessage('토큰 없음 — Studio 세션 토큰을 얻지 못했습니다')
      return
    }

    try {
      const res = await fetch('/api/studio-ai/auth-check', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      })

      if (res.ok) {
        setStatus('ok')
        setMessage('편집자 인증 OK')
        return
      }

      if (res.status === 401) {
        setStatus('fail')
        setMessage('인증 실패 — 토큰이 없거나 만료·무효입니다')
        return
      }

      setStatus('fail')
      setMessage('서버 오류 — 인증 확인에 실패했습니다')
    } catch {
      setStatus('fail')
      setMessage('서버 오류 — 요청을 보내지 못했습니다')
    }
  }, [client])

  return {
    label: 'AI 글쓰기',
    icon: ComposeSparklesIcon,
    onHandle: () => {
      setOpen(true)
      void runAuthCheck()
    },
    dialog: open
      ? {
          type: 'dialog',
          header: 'AI 글쓰기',
          width: 'small',
          onClose: close,
          content: (
            <Box padding={4}>
              <Stack space={4}>
                {status === 'checking' ? <Spinner muted /> : null}
                <Text size={2}>{message || '인증 확인 중…'}</Text>
                {status === 'ok' ? (
                  <Text size={1} muted>
                    Gemini 호출은 다음 단계에서 연결합니다.
                  </Text>
                ) : null}
              </Stack>
            </Box>
          ),
        }
      : null,
  }
}

AiWritingAction.displayName = 'AiWritingAction'
