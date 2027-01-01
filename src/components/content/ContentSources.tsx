export type ContentSource = {
  _key: string
  title?: string | null
  url?: string | null
}

export function ContentSources({
  sources,
  headingId = 'genre-sources',
}: {
  sources: ContentSource[]
  headingId?: string
}) {
  const items = sources.filter((source) => source.title?.trim())
  if (items.length === 0) return null

  return (
    <section aria-labelledby={headingId} className="space-y-space-md">
      <h2
        id={headingId}
        className="text-meta-code text-text-muted"
      >
        출처
      </h2>
      <ul className="max-w-3xl space-y-space-sm text-body-md text-text-muted">
        {items.map((source) => (
          <li key={source._key} className="min-w-0">
            {source.url ? (
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 max-w-full min-w-0 items-center text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
