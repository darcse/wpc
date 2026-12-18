import {createHash, timingSafeEqual} from 'node:crypto'

import {createClient, type SanityClient} from 'next-sanity'

import {apiVersion, dataset, projectId} from '@/sanity/env'

export type BotEnv =
  | {ok: true; secret: string; client: SanityClient}
  | {ok: false; reason: string}

export function getBotEnv(): BotEnv {
  const secret = process.env.BOT_WRITE_SECRET?.trim() ?? ''
  const token = process.env.SANITY_API_WRITE_TOKEN?.trim() ?? ''

  if (dataset !== 'development') {
    return {ok: false, reason: '봇 쓰기는 development 데이터셋에서만 동작합니다.'}
  }
  if (!secret) {
    return {ok: false, reason: 'BOT_WRITE_SECRET이 설정되지 않았습니다.'}
  }
  if (!token) {
    return {ok: false, reason: 'SANITY_API_WRITE_TOKEN이 설정되지 않았습니다.'}
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion,
    token,
    useCdn: false,
    perspective: 'raw',
  })
  return {ok: true, secret, client}
}

export function verifyBearer(header: string | null, secret: string): boolean {
  const match = header?.match(/^Bearer\s+(.+)$/i)
  if (!match) return false
  const given = createHash('sha256').update(match[1].trim()).digest()
  const expected = createHash('sha256').update(secret).digest()
  return timingSafeEqual(given, expected)
}
