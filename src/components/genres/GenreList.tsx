import type {GenreListItem} from '@/sanity/queries/genres'

import {GenreCard} from './GenreCard'

export function GenreList({genres}: {genres: GenreListItem[]}) {
  if (genres.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-surface px-space-lg py-space-xl text-body-md text-text-muted">
        아직 등록된 장르가 없습니다
      </p>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-3.5 min-[701px]:grid-cols-2 min-[1101px]:grid-cols-3">
      {genres.map((genre) => (
        <li key={genre._id} className="h-full min-w-0">
          <GenreCard genre={genre} />
        </li>
      ))}
    </ul>
  )
}
