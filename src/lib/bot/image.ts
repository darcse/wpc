import type {SanityClient} from 'next-sanity'

const TIMEOUT_MS = 15_000
const MAX_BYTES = 10 * 1024 * 1024
const MAX_REDIRECTS = 3
const PRIVATE_HOST =
  /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|\[?f[cd])/i

export async function uploadImageFromUrl(
  client: SanityClient,
  url: string,
  alt: string,
): Promise<{ok: true; value: Record<string, unknown>} | {ok: false; warning: string}> {
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  let parsed = new URL(url)
  let res: Response | undefined
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {ok: false, warning: '이미지: http(s)가 아닌 주소로 이동해 이미지 없이 저장했습니다.'}
    }
    if (PRIVATE_HOST.test(parsed.hostname)) {
      return {ok: false, warning: '이미지: 내부 주소는 받을 수 없어 이미지 없이 저장했습니다.'}
    }
    try {
      res = await fetch(parsed, {signal, cache: 'no-store', redirect: 'manual'})
    } catch {
      return {ok: false, warning: '이미지: 받기에 실패했거나 시간이 초과되어 이미지 없이 저장했습니다.'}
    }
    if (res.status < 300 || res.status >= 400) break
    await res.body?.cancel()
    const location = res.headers.get('location')
    if (!location) {
      return {ok: false, warning: '이미지: 이동할 주소가 없는 리다이렉트라 이미지 없이 저장했습니다.'}
    }
    if (hop === MAX_REDIRECTS) {
      return {ok: false, warning: `이미지: 리다이렉트가 ${MAX_REDIRECTS}번을 넘어 이미지 없이 저장했습니다.`}
    }
    try {
      parsed = new URL(location, parsed)
    } catch {
      return {ok: false, warning: '이미지: 리다이렉트 주소가 올바르지 않아 이미지 없이 저장했습니다.'}
    }
  }
  if (!res?.ok || !res.body) {
    return {ok: false, warning: `이미지: 응답 ${res?.status}로 받지 못해 이미지 없이 저장했습니다.`}
  }

  const contentType = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? ''
  if (!contentType.startsWith('image/')) {
    await res.body.cancel()
    return {ok: false, warning: '이미지: 이미지 형식이 아니어서 이미지 없이 저장했습니다.'}
  }
  const tooLarge = '이미지: 10MB를 넘어 이미지 없이 저장했습니다.'
  if (Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) {
    await res.body.cancel()
    return {ok: false, warning: tooLarge}
  }

  const chunks: Uint8Array[] = []
  let total = 0
  try {
    const reader = res.body.getReader()
    for (;;) {
      const {done, value} = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_BYTES) {
        await reader.cancel()
        return {ok: false, warning: tooLarge}
      }
      chunks.push(value)
    }
  } catch {
    return {ok: false, warning: '이미지: 받는 중 실패해 이미지 없이 저장했습니다.'}
  }

  try {
    const filename = parsed.pathname.split('/').pop() || 'image'
    const asset = await client.assets.upload('image', Buffer.concat(chunks), {
      filename,
      contentType,
    })
    return {
      ok: true,
      value: {_type: 'image', asset: {_type: 'reference', _ref: asset._id}, alt},
    }
  } catch {
    return {ok: false, warning: '이미지: Sanity 업로드에 실패해 이미지 없이 저장했습니다.'}
  }
}
