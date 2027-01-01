export const ALBUM_TYPE_LABELS: Record<string, string> = {
  full: '정규',
  ep: 'EP',
  single: '싱글',
  live: '라이브',
  compilation: '컴필레이션',
  split: '스플릿',
  other: '기타',
}

export function formatReleaseDate(
  value?: string | null,
): string | null {
  const raw = value?.trim()
  if (!raw) return null
  const parts = raw.split('-')
  if (parts.length !== 3) return null
  const year = Number(parts[0])
  const month = Number(parts[1])
  const day = Number(parts[2])
  if (!year || !month || !day) return null
  return `${year}년 ${month}월 ${day}일`
}
