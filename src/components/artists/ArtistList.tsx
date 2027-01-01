import type {ArtistListItem} from '@/sanity/queries/artists'

import {ArtistCard} from './ArtistCard'

export function ArtistList({artists}: {artists: ArtistListItem[]}) {
  if (artists.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-surface px-space-lg py-space-xl text-body-md text-text-muted">
        아직 등록된 아티스트가 없습니다
      </p>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-3.5 min-[701px]:grid-cols-2 min-[1101px]:grid-cols-3">
      {artists.map((artist) => (
        <li key={artist._id} className="h-full min-w-0">
          <ArtistCard artist={artist} />
        </li>
      ))}
    </ul>
  )
}
