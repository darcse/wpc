import type {ArtistListItem} from '@/sanity/queries/artists'

import {ArtistCard} from './ArtistCard'

export function ArtistList({artists}: {artists: ArtistListItem[]}) {
  if (artists.length === 0) {
    return (
      <p className="border border-border bg-surface px-space-lg py-space-xl text-body-md text-text-muted">
        아직 등록된 아티스트가 없습니다
      </p>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-space-md min-[800px]:grid-cols-2 min-[1024px]:grid-cols-3">
      {artists.map((artist) => (
        <li key={artist._id} className="min-w-0">
          <ArtistCard artist={artist} />
        </li>
      ))}
    </ul>
  )
}
