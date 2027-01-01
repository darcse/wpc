'use client'

import {useState} from 'react'

import {Cover} from './Cover'
import type {AlbumView, GenreChip} from './compute'

const GRID_SIZES =
  '(max-width: 700px) 31vw, (max-width: 1100px) 23vw, 180px'

export function HomeAlbumGrid({
  albums,
  chips,
}: {
  albums: AlbumView[]
  chips: GenreChip[]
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

      <ul className="grid grid-cols-3 gap-x-2.5 gap-y-4 min-[701px]:grid-cols-4 min-[701px]:gap-x-3.5 min-[701px]:gap-y-5 min-[1101px]:grid-cols-6">
        {albums.map((album) => {
          const dimmed = Boolean(selected && !album.genres.includes(selected))
          const meta = [album.year, album.artistLabel].filter(Boolean).join(' · ')
          const body = (
            <>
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
              {album.appleMusic ? (
                <small className="mt-0.5 block text-meta-badge text-text-muted">
                  Apple Music
                </small>
              ) : null}
            </>
          )

          return (
            <li
              key={album.id}
              className={`min-w-0 transition-opacity duration-200 ${dimmed ? 'opacity-15' : 'opacity-100'}`}
            >
              {album.appleMusic ? (
                <a
                  href={album.appleMusic}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${album.title}, Apple Music에서 듣기 (새 탭)`}
                  className="group block min-h-11"
                >
                  {body}
                </a>
              ) : (
                <div className="group min-h-11">{body}</div>
              )}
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
