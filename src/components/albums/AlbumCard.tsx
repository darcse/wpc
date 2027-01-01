import Link from 'next/link'

import {Cover} from '@/components/home/Cover'
import type {AlbumView} from '@/components/home/compute'

export const ALBUM_GRID_CLASS =
  'grid grid-cols-3 gap-x-2.5 gap-y-4 min-[701px]:grid-cols-4 min-[701px]:gap-x-3.5 min-[701px]:gap-y-5 min-[1101px]:grid-cols-6'

const GRID_SIZES =
  '(max-width: 700px) 31vw, (max-width: 1100px) 23vw, 180px'

const focusClassName =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

export function AlbumCard({
  album,
  meta,
}: {
  album: AlbumView
  meta: string
}) {
  return (
    <>
      <Link
        href={`/albums/${album.slug}`}
        className={`group block min-h-11 min-w-0 ${focusClassName}`}
      >
        <span className="relative block aspect-square overflow-hidden rounded-sm bg-surface-hover">
          <Cover
            src={album.cover.src}
            alt={album.cover.alt}
            sizes={GRID_SIZES}
            className="transition-[scale,filter] duration-200 group-hover:scale-105 group-hover:brightness-110"
          />
        </span>
        <span className="mt-2 block truncate text-body-md font-medium text-text">
          {album.title}
        </span>
        {meta ? (
          <small className="block truncate text-meta-code text-text-muted">
            {meta}
          </small>
        ) : null}
      </Link>
      {album.appleMusic ? (
        <a
          href={album.appleMusic}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${album.title}, Apple Music에서 듣기 (새 탭)`}
          className={`mt-0.5 inline-flex min-h-11 min-w-11 items-center text-meta-badge text-text-muted transition-colors duration-200 hover:text-text ${focusClassName}`}
        >
          Apple Music
        </a>
      ) : null}
    </>
  )
}
