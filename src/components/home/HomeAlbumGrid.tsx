'use client'

import Link from 'next/link'
import {useState} from 'react'

import {ALBUM_GRID_CLASS, AlbumCard} from '@/components/albums/AlbumCard'

import type {AlbumView, GenreChip} from './compute'

export function HomeAlbumGrid({
  albums,
  chips,
  total,
}: {
  albums: AlbumView[]
  chips: GenreChip[]
  total: number
}) {
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <section
      aria-labelledby="home-albums"
      className="mt-6 rounded-xl border border-border bg-surface px-3.5 pt-3 pb-4 min-[701px]:mt-6 min-[701px]:px-6 min-[701px]:pt-4 min-[701px]:pb-6"
    >
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id="home-albums" className="text-body-lg font-semibold text-text">
          앨범
        </h2>
        <Link
          href="/albums"
          className="inline-flex min-h-11 items-center text-body-md text-accent transition-colors duration-200 hover:underline hover:underline-offset-4"
        >
          앨범 {total}장 모두 보기
        </Link>
      </div>

      <div className="-mr-3.5 mt-1.5 mb-4 flex flex-nowrap gap-1.5 overflow-x-auto min-[701px]:mr-0 min-[701px]:flex-wrap">
        <GenreChipButton
          label="전체"
          pressed={selected === null}
          onClick={() => setSelected(null)}
        />
        {chips.map((chip) => (
          <GenreChipButton
            key={chip.name}
            label={chip.name}
            count={chip.count}
            pressed={selected === chip.name}
            onClick={() => setSelected(chip.name)}
          />
        ))}
      </div>

      <ul className={ALBUM_GRID_CLASS}>
        {albums.map((album) => {
          const dimmed = Boolean(selected && !album.genres.includes(selected))
          const meta = [album.year, album.artistLabel].filter(Boolean).join(' · ')

          return (
            <li
              key={album.id}
              className={`min-w-0 transition-opacity duration-200 ${dimmed ? 'opacity-15' : 'opacity-100'}`}
            >
              <AlbumCard album={album} meta={meta} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function GenreChipButton({
  label,
  count,
  pressed,
  onClick,
}: {
  label: string
  count?: number
  pressed: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 flex-none items-center rounded-md border px-3.5 text-body-md transition-colors duration-150 ${
        pressed
          ? 'border-accent bg-accent text-on-accent'
          : 'border-border bg-surface-hover text-text-muted hover:text-text'
      }`}
    >
      {label}
      {typeof count === 'number' ? (
        <b className="ml-1.5 text-meta-code font-medium">{count}</b>
      ) : null}
    </button>
  )
}
