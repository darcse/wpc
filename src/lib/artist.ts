export const ARTIST_TYPE_LABELS: Record<string, string> = {
  band: '밴드',
  solo: '솔로',
  duo: '듀오',
  project: '프로젝트',
  other: '기타',
}

export const ARTIST_LINK_KIND_LABELS: Record<string, string> = {
  bandcamp: '밴드캠프',
  website: '홈페이지',
  x: 'X',
  instagram: '인스타그램',
  youtube: '유튜브',
  other: '기타',
}

export function formatActivePeriod(
  from?: number | null,
  to?: number | null,
): string | null {
  const hasFrom = typeof from === 'number'
  const hasTo = typeof to === 'number'
  if (hasFrom && hasTo) return `${from}–${to}`
  if (hasFrom) return `${from}–현재 활동 중`
  if (hasTo) return `–${to}`
  return null
}

export function formatMemberPeriod(
  from?: number | null,
  to?: number | null,
): string | null {
  const hasFrom = typeof from === 'number'
  const hasTo = typeof to === 'number'
  if (hasFrom && hasTo) return `${from}–${to}`
  if (hasFrom) return `${from}–`
  if (hasTo) return `–${to}`
  return null
}
