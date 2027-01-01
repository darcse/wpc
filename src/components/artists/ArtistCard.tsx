import Image from 'next/image'
import Link from 'next/link'

import {urlFor} from '@/sanity/lib/image'
import type {ArtistListItem} from '@/sanity/queries/artists'

const ARTIST_TYPE_LABELS: Record<string, string> = {
  band: '밴드',
  solo: '솔로',
  duo: '듀오',
  project: '프로젝트',
  other: '기타',
}

export function ArtistCard({artist}: {artist: ArtistListItem}) {
  const hasImage = Boolean(artist.image?.asset?._ref)
  const imageUrl = hasImage
    ? urlFor(artist.image!)
        .width(336)
        .height(336)
        .fit('crop')
        .auto('format')
        .url()
    : null
  const alt = artist.image?.alt?.trim() || artist.name
  const typeLabel = artist.artistType
    ? ARTIST_TYPE_LABELS[artist.artistType]
    : undefined
  const genreNames = (artist.genres ?? []).filter(
    (name): name is string => Boolean(name),
  )

  return (
    <Link
      href={`/artists/${artist.slug}`}
      className="group grid h-full min-h-11 content-start grid-cols-[88px_1fr] gap-4 rounded-lg border border-border bg-surface-hover p-3 transition-colors duration-200 hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent min-[701px]:grid-cols-[112px_1fr]"
    >
      <div className="relative h-[88px] w-[88px] overflow-hidden rounded-sm bg-surface min-[701px]:h-[112px] min-[701px]:w-[112px]">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={alt}
            fill
            sizes="(max-width: 700px) 88px, 112px"
            className="object-cover transition-[scale,filter] duration-200 group-hover:scale-105 group-hover:brightness-110"
          />
        ) : (
          <div className="absolute inset-0 bg-surface" aria-hidden />
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-space-xs">
        <h2 className="break-words font-display text-title-editorial text-text group-hover:text-accent">
          {artist.name}
        </h2>
        {artist.nameAlt ? (
          <p className="break-words text-meta-code text-text-muted">
            {artist.nameAlt}
          </p>
        ) : null}
        {typeLabel ? (
          <p className="text-meta-timestamp text-text-muted">{typeLabel}</p>
        ) : null}
        {genreNames.length > 0 ? (
          <p className="break-words text-meta-timestamp text-text-muted">
            {genreNames.join(' · ')}
          </p>
        ) : null}
        {artist.summary ? (
          <p className="break-words text-body-md text-text-muted">
            {artist.summary}
          </p>
        ) : null}
      </div>
    </Link>
  )
}
