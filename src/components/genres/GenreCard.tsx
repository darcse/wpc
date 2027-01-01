import Image from 'next/image'
import Link from 'next/link'

import {urlFor} from '@/sanity/lib/image'
import type {GenreListItem} from '@/sanity/queries/genres'

export function GenreCard({genre}: {genre: GenreListItem}) {
  const hasImage = Boolean(genre.image?.asset?._ref)
  const imageUrl = hasImage
    ? urlFor(genre.image!)
        .width(336)
        .height(336)
        .fit('crop')
        .auto('format')
        .url()
    : null
  const alt = genre.image?.alt?.trim() || genre.name

  return (
    <Link
      href={`/genres/${genre.slug}`}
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
          {genre.name}
        </h2>
        {genre.nameAlt ? (
          <p className="break-words text-meta-code text-text-muted">
            {genre.nameAlt}
          </p>
        ) : null}
        {genre.parentGenre?.name ? (
          <p className="break-words text-meta-timestamp text-text-muted">
            {genre.parentGenre.name}
          </p>
        ) : null}
        {genre.summary ? (
          <p className="break-words text-body-md text-text-muted">{genre.summary}</p>
        ) : null}
      </div>
    </Link>
  )
}
