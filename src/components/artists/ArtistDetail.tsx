import Image from 'next/image'
import Link from 'next/link'

import {ContentBody} from '@/components/content/ContentBody'
import {ContentSources} from '@/components/content/ContentSources'
import {compareAlbums, toAlbumView} from '@/components/home/compute'
import {Cover} from '@/components/home/Cover'
import {SiteContainer} from '@/components/site/SiteContainer'
import {
  ARTIST_LINK_KIND_LABELS,
  ARTIST_TYPE_LABELS,
  formatActivePeriod,
  formatMemberPeriod,
} from '@/lib/artist'
import {urlFor} from '@/sanity/lib/image'
import type {getArtistBySlug} from '@/sanity/queries/artists'

import {ArtistAlbumGrid} from './ArtistAlbumGrid'

type ArtistDetailData = NonNullable<Awaited<ReturnType<typeof getArtistBySlug>>>

const focusClassName =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const HEADER_SIZES =
  '(max-width: 700px) 200px, (max-width: 1100px) 220px, 320px'

function httpHref(value?: string | null): string | null {
  const raw = value?.trim()
  if (!raw) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return raw
  } catch {
    return null
  }
}

export function ArtistDetail({artist}: {artist: ArtistDetailData}) {
  const albums = [...artist.albums].sort(compareAlbums).map(toAlbumView)
  const headerAlbum =
    albums.find((album) => Boolean(album.cover.src)) ?? null
  const hasArtistImage = Boolean(artist.image?.asset?._ref)
  const artistImageUrl = hasArtistImage
    ? urlFor(artist.image!)
        .width(640)
        .height(640)
        .fit('crop')
        .auto('format')
        .url()
    : null
  const showHeaderImage = Boolean(artistImageUrl || headerAlbum)
  const typeLabel = artist.artistType
    ? ARTIST_TYPE_LABELS[artist.artistType]
    : undefined
  const period = formatActivePeriod(artist.activeFrom, artist.activeTo)
  const metaLine = [typeLabel, artist.country?.trim(), artist.city?.trim(), period]
    .filter((value): value is string => Boolean(value))
    .join(' · ')
  const members = artist.members.flatMap((member) => {
    const displayName =
      member.name?.trim() || member.artist?.name?.trim() || ''
    if (!displayName) return []
    const href =
      member.artist?._id && member.artist.slug
        ? `/artists/${member.artist.slug}`
        : null
    const extra = [
      member.role?.trim(),
      formatMemberPeriod(member.from, member.to),
    ]
      .filter((value): value is string => Boolean(value))
      .join(' · ')
    return [{key: member._key, displayName, href, extra}]
  })
  const links = artist.links.flatMap((link) => {
    const href = httpHref(link.url)
    if (!href) return []
    const label =
      (link.kind && ARTIST_LINK_KIND_LABELS[link.kind]) || '기타'
    return [{key: link._key, href, label}]
  })
  const hasBody = Boolean(artist.body && artist.body.length > 0)
  const hasAside = members.length > 0 || links.length > 0

  return (
    <SiteContainer className="flex flex-1 flex-col gap-space-xl py-space-xl">
      <div className="space-y-space-lg">
        <Link
          href="/artists"
          className={`inline-flex min-h-11 min-w-11 items-center text-meta-code text-text-muted transition-colors duration-200 hover:text-accent ${focusClassName}`}
        >
          ← 아티스트
        </Link>

        <header
          className={`flex flex-col gap-space-lg ${
            showHeaderImage
              ? 'min-[701px]:flex-row min-[701px]:items-start'
              : ''
          }`}
        >
          {showHeaderImage ? (
            <div className="w-[200px] shrink-0 min-[701px]:w-[220px] min-[1101px]:w-80">
              <div className="relative aspect-square overflow-hidden rounded-sm border border-border bg-surface">
                {artistImageUrl ? (
                  <Image
                    src={artistImageUrl}
                    alt={artist.image?.alt?.trim() || artist.name}
                    fill
                    priority
                    sizes={HEADER_SIZES}
                    className="object-cover"
                  />
                ) : headerAlbum ? (
                  <Cover
                    src={headerAlbum.cover.src}
                    alt={headerAlbum.cover.alt}
                    sizes={HEADER_SIZES}
                    eager
                  />
                ) : null}
              </div>
              {!artistImageUrl && headerAlbum ? (
                <div className="mt-2 min-w-0">
                  <p className="text-meta-code text-text-muted">
                    {headerAlbum.title}
                  </p>
                  {headerAlbum.appleMusic ? (
                    <a
                      href={headerAlbum.appleMusic}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${headerAlbum.title}, Apple Music에서 듣기 (새 탭)`}
                      className={`inline-flex min-h-11 items-center text-meta-badge text-accent underline underline-offset-4 hover:text-accent-hover ${focusClassName}`}
                    >
                      Apple Music에서 듣기
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="min-w-0 flex-1 space-y-space-md">
            {artist.aiGenerated ? (
              <p className="inline-flex rounded-md border border-border bg-surface px-space-sm text-meta-badge text-text-muted">
                AI 작성
              </p>
            ) : null}
            <h1 className="min-w-0 font-display text-headline-lg-mobile text-text md:text-headline-lg">
              {artist.name}
            </h1>
            {artist.nameAlt ? (
              <p className="min-w-0 text-meta-code text-text-muted">
                {artist.nameAlt}
              </p>
            ) : null}
            {metaLine ? (
              <p className="min-w-0 text-meta-code text-text-muted">{metaLine}</p>
            ) : null}
            {artist.summary ? (
              <p className="min-w-0 text-body-lg text-text-muted">
                {artist.summary}
              </p>
            ) : null}
            {artist.genres.length > 0 ? (
              <ul className="flex flex-wrap gap-space-sm">
                {artist.genres.map((genre) => (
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
          </div>
        </header>
      </div>

      {hasBody || hasAside ? (
        <div
          className={`flex flex-col gap-space-xl ${
            hasBody && hasAside
              ? 'min-[1101px]:flex-row min-[1101px]:items-start'
              : ''
          }`}
        >
          {hasBody ? (
            <div className="min-w-0 flex-1">
              <ContentBody value={artist.body!} />
            </div>
          ) : null}
          {hasAside ? (
            <aside className="min-w-0 w-full space-y-space-lg min-[1101px]:w-64 min-[1101px]:shrink-0">
              {members.length > 0 ? (
                <section aria-labelledby="artist-members" className="space-y-space-sm">
                  <h2
                    id="artist-members"
                    className="text-meta-code text-text-muted"
                  >
                    멤버
                  </h2>
                  <ul className="space-y-space-sm">
                    {members.map((member) => (
                      <li key={member.key} className="min-w-0">
                        {member.href ? (
                          <Link
                            href={member.href}
                            className={`inline-flex min-h-11 items-center text-body-md text-accent transition-colors duration-200 hover:text-accent-hover ${focusClassName}`}
                          >
                            {member.displayName}
                          </Link>
                        ) : (
                          <p className="text-body-md text-text">
                            {member.displayName}
                          </p>
                        )}
                        {member.extra ? (
                          <p className="text-meta-code text-text-muted">
                            {member.extra}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {links.length > 0 ? (
                <section aria-labelledby="artist-links" className="space-y-space-sm">
                  <h2
                    id="artist-links"
                    className="text-meta-code text-text-muted"
                  >
                    링크
                  </h2>
                  <ul className="space-y-space-sm">
                    {links.map((link) => (
                      <li key={link.key} className="min-w-0">
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${link.label} (새 탭)`}
                          className={`inline-flex min-h-11 items-center text-body-md text-accent underline underline-offset-4 hover:text-accent-hover ${focusClassName}`}
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </aside>
          ) : null}
        </div>
      ) : null}

      <ArtistAlbumGrid albums={albums} currentArtistSlug={artist.slug} />

      {artist.sources && artist.sources.length > 0 ? (
        <ContentSources sources={artist.sources} headingId="artist-sources" />
      ) : null}
    </SiteContainer>
  )
}
