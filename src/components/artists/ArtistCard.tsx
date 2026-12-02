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
        .width(720)
        .height(480)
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
      className="group flex min-h-11 flex-col border border-border bg-surface transition-colors hover:bg-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <div className="relative aspect-[3/2] w-full overflow-hidden bg-surface-canvas">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={alt}
            fill
            sizes="(max-width: 800px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 bg-surface-hover"
            aria-hidden
          />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-space-sm p-space-md">
        <div className="space-y-space-xs">
          <h2 className="font-display text-title-editorial text-text group-hover:text-accent">
            {artist.name}
          </h2>
          {artist.nameAlt ? (
            <p className="font-mono text-meta-code text-text-muted">
              {artist.nameAlt}
            </p>
          ) : null}
        </div>

        {typeLabel ? (
          <p className="font-mono text-meta-timestamp text-text-subtle">
            {typeLabel}
          </p>
        ) : null}

        {genreNames.length > 0 ? (
          <p className="font-mono text-meta-timestamp text-text-subtle">
            {genreNames.join(' · ')}
          </p>
        ) : null}

        {artist.summary ? (
          <p className="text-body-md text-text-muted">{artist.summary}</p>
        ) : null}
      </div>
    </Link>
  )
}
