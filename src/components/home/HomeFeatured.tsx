'use client'

import Link from 'next/link'
import {useState, type ReactNode} from 'react'

import {SiteContainer} from '@/components/site/SiteContainer'

import {Cover} from './Cover'
import type {AlbumView} from './compute'
import {resizeCoverSrc} from './cover-src'

const HERO_SIZES =
  '(max-width: 700px) calc(100vw - 32px), (max-width: 1100px) 300px, 380px'
const THUMB_SIZES = '(max-width: 700px) 16vw, 72px'

function appleLabel(title: string) {
  return `${title}, Apple Music에서 듣기 (새 탭)`
}

export function HomeTop({
  albums,
  children,
}: {
  albums: AlbumView[]
  children: ReactNode
}) {
  const [index, setIndex] = useState(0)
  const [announce, setAnnounce] = useState(false)
  const album = albums[index]
  const glowSrc = album?.cover.src
    ? resizeCoverSrc(album.cover.src, 80)
    : null

  const changeAlbum = (next: number) => {
    setIndex(next)
    setAnnounce(true)
  }

  return (
    <div className="home-top">
      {glowSrc ? (
        <div
          className="home-glow"
          style={{backgroundImage: `url(${glowSrc})`}}
          aria-hidden
        />
      ) : null}
      <SiteContainer
        className={`relative z-10 grid gap-6 py-4 min-[1101px]:py-9 ${
          album
            ? 'min-[1101px]:grid-cols-[minmax(0,1fr)_340px] min-[1101px]:gap-11'
            : ''
        }`}
      >
        {album ? (
          <HomeFeatured
            albums={albums}
            index={index}
            announce={announce}
            onChange={changeAlbum}
          />
        ) : null}
        {children}
      </SiteContainer>
    </div>
  )
}

function HomeFeatured({
  albums,
  index,
  announce,
  onChange,
}: {
  albums: AlbumView[]
  index: number
  announce: boolean
  onChange: (index: number) => void
}) {
  const album = albums[index]
  const canSwitch = albums.length > 1

  const goNext = () => onChange((index + 1) % albums.length)
  const liveText = announce
    ? `대표 앨범: ${album.title}${album.artistLabel ? `, ${album.artistLabel}` : ''}`
    : ''

  return (
    <div>
      <p className="sr-only" aria-live="polite">
        {liveText}
      </p>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 className="text-body-lg font-semibold text-text">대표 앨범</h2>
        {canSwitch ? (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex min-h-11 items-center text-body-md text-accent transition-colors duration-200 hover:underline hover:underline-offset-4"
          >
            다른 앨범 보기
          </button>
        ) : null}
      </div>

      <div className="mt-2.5 grid gap-5 min-[701px]:grid-cols-[300px_minmax(0,1fr)] min-[701px]:gap-9 min-[1101px]:grid-cols-[380px_minmax(0,1fr)]">
        <div className="home-hero-cover relative aspect-square w-full overflow-hidden rounded-sm min-[701px]:w-[300px] min-[1101px]:w-[380px]">
          <Link
            href={`/albums/${album.slug}`}
            aria-label={`${album.title} 앨범 상세`}
            className="relative block h-full w-full focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:border-2 focus-visible:after:border-accent"
          >
            <Cover
              key={album.id}
              src={album.cover.src}
              alt={album.cover.alt}
              sizes={HERO_SIZES}
              eager
            />
          </Link>
        </div>

        <div className="min-w-0">
          <h3 className="home-hero-title font-display text-text">
            <Link
              href={`/albums/${album.slug}`}
              className="block min-h-11 transition-colors duration-200 hover:text-accent"
            >
              {album.title}
            </Link>
          </h3>
          {album.artists.length > 0 ? (
            <p className="mt-3.5 text-[19px] text-text">
              {album.artists.map((artist, artistIndex) => (
                <span key={artist.slug}>
                  {artistIndex > 0 ? ', ' : null}
                  <Link
                    href={`/artists/${artist.slug}`}
                    className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-accent"
                  >
                    {artist.name}
                  </Link>
                </span>
              ))}
              {album.year ? (
                <small className="ml-2 text-[15px] text-text-muted">
                  {album.year}
                </small>
              ) : null}
            </p>
          ) : album.year ? (
            <p className="mt-3.5 text-[15px] text-text-muted">{album.year}</p>
          ) : null}

          {album.genres.length > 0 ? (
            <ul className="mt-4 mb-4 flex flex-wrap gap-1.5">
              {album.genres.map((genre) => (
                <li
                  key={genre}
                  className="rounded-sm border border-border px-2 py-0.5 text-meta-code text-text-muted"
                >
                  {genre}
                </li>
              ))}
            </ul>
          ) : null}

          {album.intro ? (
            <>
              <p className="text-body-md leading-[1.75] text-text-muted">
                {album.intro.text}
              </p>
              <p className="mt-2.5 text-meta-code text-text-muted">
                {album.intro.label}
              </p>
            </>
          ) : null}

          {album.appleMusic ? (
            <a
              href={album.appleMusic}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={appleLabel(album.title)}
              className="mt-2 inline-flex min-h-11 items-center border-b border-border text-body-md text-text transition-colors duration-200 hover:border-text"
            >
              Apple Music에서 듣기
            </a>
          ) : null}

          {albums.length > 0 ? (
            <ul className="mt-5 grid grid-cols-6 gap-2">
              {albums.map((item, itemIndex) => {
                const pressed = itemIndex === index
                const label = item.artistLabel
                  ? `${item.title}, ${item.artistLabel}`
                  : item.title
                return (
                  <li key={item.id} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onChange(itemIndex)}
                      aria-label={label}
                      aria-pressed={pressed}
                      title={item.title}
                      className={`relative block aspect-square min-h-11 min-w-11 w-full overflow-hidden rounded-sm border-2 ${
                        pressed ? 'border-accent' : 'border-transparent'
                      }`}
                    >
                      <Cover
                        src={item.cover.src}
                        alt=""
                        sizes={THUMB_SIZES}
                        className="transition-[filter] duration-200 hover:brightness-110"
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  )
}
