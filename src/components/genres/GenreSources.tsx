import type {GenreDetail} from '@/sanity/queries/genres'

type Source = NonNullable<GenreDetail['sources']>[number]

export function GenreSources({sources}: {sources: Source[]}) {
  const items = sources.filter((source) => source.title?.trim())
  if (items.length === 0) return null

  return (
    <section aria-labelledby="genre-sources" className="space-y-space-md">
      <h2
        id="genre-sources"
        className="font-mono text-meta-badge uppercase tracking-widest text-text-subtle"
      >
        출처
      </h2>
      <ul className="max-w-3xl space-y-space-sm text-body-md text-text-muted">
        {items.map((source) => (
          <li key={source._key} className="break-words">
            {source.url ? (
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {source.title}
              </a>
            ) : (
              source.title
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
