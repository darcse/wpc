import type {AlbumView} from '@/components/home/compute'

import {ALBUM_GRID_CLASS, AlbumCard} from './AlbumCard'

export function AlbumList({albums}: {albums: AlbumView[]}) {
  if (albums.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-surface px-space-lg py-space-xl text-body-md text-text-muted">
        아직 등록된 앨범이 없습니다
      </p>
    )
  }

  return (
    <ul className={ALBUM_GRID_CLASS}>
      {albums.map((album) => {
        const meta = [album.year, album.artistLabel].filter(Boolean).join(' · ')
        return (
          <li key={album.id} className="min-w-0">
            <AlbumCard album={album} meta={meta} />
          </li>
        )
      })}
    </ul>
  )
}
