import Link from 'next/link'

import {ContentBody} from '@/components/content/ContentBody'
import {ContentSources} from '@/components/content/ContentSources'
import {toAlbumView} from '@/components/home/compute'
import {Cover} from '@/components/home/Cover'
import {SiteContainer} from '@/components/site/SiteContainer'
import {ALBUM_TYPE_LABELS, formatReleaseDate} from '@/lib/album'
import {httpHref} from '@/lib/http-href'
import type {getAlbumBySlug} from '@/sanity/queries/albums'
import type {HomeGenreRef} from '@/sanity/queries/home'

type AlbumDetailData = NonNullable<Awaited<ReturnType<typeof getAlbumBySlug>>>

const focusClassName =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const HEADER_SIZES =
  '(max-width: 700px) min(100vw, 380px), (max-width: 1100px) 300px, 380px'

const externalLinkClassName = `inline-flex min-h-11 items-center text-body-md text-accent underline underline-offset-4 hover:text-accent-hover ${focusClassName}`

function uniqueGenreLinks(
  genres: (HomeGenreRef | null)[] | null | undefined,
): HomeGenreRef[] {
  const seen = new Set<string>()
  const links: HomeGenreRef[] = []
  for (const genre of genres ?? []) {
    if (!genre?._id || !genre.name || !genre.slug || seen.has(genre._id)) {
      continue
    }
    seen.add(genre._id)
    links.push(genre)
  }
  return links
}

function albumGenreLinks(album: AlbumDetailData): HomeGenreRef[] {
  const own = uniqueGenreLinks(album.genres)
  if (own.length > 0) return own
  const links: HomeGenreRef[] = []
  const seen = new Set<string>()
  for (const artist of album.artists ?? []) {
    if (!artist) continue
    for (const genre of uniqueGenreLinks(artist.genres)) {
      if (seen.has(genre._id)) continue
      seen.add(genre._id)
      links.push(genre)
    }
  }
  return links
}

function TrackList({
  tracks,
  headingId,
}: {
  tracks: string[]
  headingId: string
}) {
  return (
    <section aria-labelledby={headingId} className="space-y-space-sm">
      <h2 id={headingId} className="text-meta-code text-text-muted">
        트랙리스트
      </h2>
      <ol className="list-decimal space-y-space-sm pl-space-lg text-body-md text-text">
        {tracks.map((track, index) => (
          <li key={`${index}-${track}`} className="min-w-0">
            {track}
          </li>
        ))}
      </ol>
    </section>
  )
}

export function AlbumDetail({album}: {album: AlbumDetailData}) {
  const view = toAlbumView(album)
  const typeLabel = album.albumType
    ? ALBUM_TYPE_LABELS[album.albumType]
    : undefined
  const releaseDate = formatReleaseDate(album.releaseDate)
  const metaLine = [typeLabel, releaseDate, album.label?.trim()]
    .filter((value): value is string => Boolean(value))
    .join(' · ')
  const genres = albumGenreLinks(album)
  const tracks = album.tracks ?? []
  const hasBody = Boolean(album.body && album.body.length > 0)
  const hasTracks = tracks.length > 0
  const youtubeMusic = httpHref(album.youtubeMusic)
  const spotify = httpHref(album.spotify)
  const musicVideo = httpHref(album.musicVideoUrl)
  const listenLinks = [
    youtubeMusic
      ? {key: 'youtubeMusic', href: youtubeMusic, label: 'YouTube Music'}
      : null,
    spotify ? {key: 'spotify', href: spotify, label: 'Spotify'} : null,
    musicVideo
      ? {key: 'musicVideo', href: musicVideo, label: '뮤직비디오 보기'}
      : null,
  ].filter(
    (link): link is {key: string; href: string; label: string} => Boolean(link),
  )

  return (
    <SiteContainer className="flex flex-1 flex-col gap-space-xl py-space-xl">
      <div className="space-y-space-lg">
        <Link
          href="/albums"
          className={`inline-flex min-h-11 min-w-11 items-center text-meta-code text-text-muted transition-colors duration-200 hover:text-accent ${focusClassName}`}
        >
          ← 앨범
        </Link>

        <header className="flex flex-col gap-space-lg min-[701px]:flex-row min-[701px]:items-start">
          <div className="w-full max-w-[380px] shrink-0 min-[701px]:w-[300px] min-[701px]:max-w-none min-[1101px]:w-[380px]">
            <div className="relative aspect-square overflow-hidden rounded-sm border border-border bg-surface">
              <Cover
                src={view.cover.src}
                alt={view.cover.alt}
                sizes={HEADER_SIZES}
                eager
              />
            </div>
            {view.appleMusic ? (
              <a
                href={view.appleMusic}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${view.title}, Apple Music에서 듣기 (새 탭)`}
                className={`mt-2 inline-flex min-h-11 items-center text-meta-badge text-accent underline underline-offset-4 hover:text-accent-hover ${focusClassName}`}
              >
                Apple Music에서 듣기
              </a>
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-space-md">
            <h1 className="min-w-0 font-display text-headline-lg-mobile text-text md:text-headline-lg">
              {album.title}
            </h1>
            {album.titleAlt?.trim() ? (
              <p className="min-w-0 text-meta-code text-text-muted">
                {album.titleAlt.trim()}
              </p>
            ) : null}
            {view.artists.length > 0 ? (
              <p className="min-w-0 text-body-md text-text">
                {view.artists.map((artist, index) => (
                  <span key={artist.slug}>
                    {index > 0 ? ', ' : null}
                    <Link
                      href={`/artists/${artist.slug}`}
                      className={`inline-flex min-h-11 min-w-11 items-center text-body-md text-accent transition-colors duration-200 hover:text-accent-hover ${focusClassName}`}
                    >
                      {artist.name}
                    </Link>
                  </span>
                ))}
              </p>
            ) : null}
            {metaLine ? (
              <p className="min-w-0 text-meta-code text-text-muted">{metaLine}</p>
            ) : null}
            {genres.length > 0 ? (
              <ul className="flex flex-wrap gap-space-sm">
                {genres.map((genre) => (
                  <li key={genre._id} className="min-w-0 max-w-full">
                    <Link
                      href={`/genres/${genre.slug}`}
                      className={`inline-flex min-h-11 max-w-full items-center rounded-md border border-border bg-surface px-space-md text-body-md text-text transition-colors duration-200 hover:bg-surface-hover hover:text-accent ${focusClassName}`}
                    >
                      {genre.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {view.intro ? (
              <div className="min-w-0 space-y-space-xs">
                <p className="text-meta-code text-text-muted">{view.intro.label}</p>
                <p className="min-w-0 text-body-lg text-text-muted">
                  {view.intro.text}
                </p>
              </div>
            ) : null}
            {listenLinks.length > 0 ? (
              <ul className="flex flex-wrap gap-x-space-md">
                {listenLinks.map((link) => (
                  <li key={link.key} className="min-w-0">
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${link.label} (새 탭)`}
                      className={externalLinkClassName}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </header>
      </div>

      {hasBody || hasTracks ? (
        <div
          className={`flex flex-col gap-space-xl ${
            hasBody && hasTracks
              ? 'min-[1101px]:flex-row min-[1101px]:items-start'
              : ''
          }`}
        >
          {hasTracks ? (
            <aside
              className={`min-w-0 w-full ${
                hasBody
                  ? 'min-[1101px]:order-2 min-[1101px]:w-64 min-[1101px]:shrink-0'
                  : ''
              }`}
            >
              <TrackList tracks={tracks} headingId="album-tracks" />
            </aside>
          ) : null}
          {hasBody ? (
            <div
              className={`min-w-0 flex-1 space-y-space-md ${
                hasTracks ? 'min-[1101px]:order-1' : ''
              }`}
            >
              {album.aiGenerated ? (
                <p className="inline-flex rounded-md border border-border bg-surface px-space-sm text-meta-badge text-text-muted">
                  AI 작성
                </p>
              ) : null}
              <ContentBody value={album.body!} />
            </div>
          ) : null}
        </div>
      ) : null}

      {album.sources && album.sources.length > 0 ? (
        <ContentSources sources={album.sources} headingId="album-sources" />
      ) : null}
    </SiteContainer>
  )
}
