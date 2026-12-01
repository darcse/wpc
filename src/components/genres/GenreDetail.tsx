import Image from 'next/image'
import Link from 'next/link'

import {SiteContainer} from '@/components/site/SiteContainer'
import {urlFor} from '@/sanity/lib/image'
import type {GenreDetail as GenreDetailData, GenreLink} from '@/sanity/queries/genres'

import {GenreBody} from './GenreBody'
import {GenreSources} from './GenreSources'

const focusClassName =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function GenreLinkSection({
  id,
  title,
  genres,
}: {
  id: string
  title: string
  genres: GenreLink[]
}) {
  if (genres.length === 0) return null

  return (
    <section aria-labelledby={id} className="space-y-space-sm">
      <h2
        id={id}
        className="font-mono text-meta-badge uppercase tracking-widest text-text-subtle"
      >
        {title}
      </h2>
      <ul className="flex flex-wrap gap-space-sm">
        {genres.map((genre) => (
          <li key={genre._id}>
            <Link
              href={`/genres/${genre.slug}`}
              className={`inline-flex min-h-11 items-center border border-border bg-surface px-space-md text-body-md text-text transition-colors hover:bg-surface-hover hover:text-accent ${focusClassName}`}
            >
              {genre.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function GenreDetail({
  genre,
}: {
  genre: Omit<GenreDetailData, 'relatedGenres'> & {relatedGenres: GenreLink[]}
}) {
  const imageUrl = genre.image?.asset?._ref
    ? urlFor(genre.image)
        .width(1200)
        .height(800)
        .fit('crop')
        .auto('format')
        .url()
    : null
  const parent =
    genre.parentGenre?.slug && genre.parentGenre.name
      ? {
          _id: genre.parentGenre._id,
          name: genre.parentGenre.name,
          slug: genre.parentGenre.slug,
        }
      : null
  const childGenres = genre.childGenres ?? []
  const hasBody = Boolean(genre.body && genre.body.length > 0)
  const hasLineage =
    parent !== null || childGenres.length > 0 || genre.relatedGenres.length > 0

  return (
    <SiteContainer className="flex flex-1 flex-col gap-space-xl py-space-xl">
      <div className="space-y-space-lg">
        <Link
          href="/genres"
          className={`inline-flex min-h-11 items-center font-mono text-meta-code text-text-muted transition-colors hover:text-accent ${focusClassName}`}
        >
          ← Genres
        </Link>

        <header className="max-w-3xl space-y-space-md">
          <div className="flex flex-wrap items-center gap-space-sm">
            <p className="font-mono text-meta-badge uppercase tracking-widest text-accent">
              Genre
            </p>
            {genre.aiGenerated ? (
              <p className="border border-border bg-surface px-space-sm font-mono text-meta-badge text-text-muted">
                AI 작성
              </p>
            ) : null}
          </div>
          <h1 className="break-words font-display text-headline-lg-mobile text-text md:text-headline-lg">
            {genre.name}
          </h1>
          {genre.nameAlt ? (
            <p className="break-words font-mono text-meta-code text-text-muted">
              {genre.nameAlt}
            </p>
          ) : null}
          {genre.summary ? (
            <p className="text-body-lg text-text-muted">{genre.summary}</p>
          ) : null}
        </header>
      </div>

      {imageUrl ? (
        <div className="relative aspect-[3/2] w-full max-w-3xl overflow-hidden border border-border bg-surface-canvas">
          <Image
            src={imageUrl}
            alt={genre.image?.alt?.trim() || genre.name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
      ) : null}

      {hasBody ? <GenreBody value={genre.body!} /> : null}

      {hasLineage ? (
        <div className="max-w-3xl space-y-space-lg">
          {parent ? (
            <GenreLinkSection id="genre-parent" title="상위 장르" genres={[parent]} />
          ) : null}
          <GenreLinkSection
            id="genre-children"
            title="하위 장르"
            genres={childGenres}
          />
          <GenreLinkSection
            id="genre-related"
            title="관련 장르"
            genres={genre.relatedGenres}
          />
        </div>
      ) : null}

      {genre.sources && genre.sources.length > 0 ? (
        <GenreSources sources={genre.sources} />
      ) : null}
    </SiteContainer>
  )
}
