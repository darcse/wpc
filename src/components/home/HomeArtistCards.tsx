import Link from 'next/link'

import {Cover} from './Cover'
import type {ArtistCardView} from './compute'

export function HomeArtistCards({
  artists,
  total,
}: {
  artists: ArtistCardView[]
  total: number
}) {
  if (artists.length === 0) return null

  return (
    <section
      aria-labelledby="home-artists"
      className="mt-3.5 rounded-xl border border-border bg-surface px-3.5 pt-3 pb-4 min-[701px]:mt-6 min-[701px]:px-6 min-[701px]:pt-4 min-[701px]:pb-6"
    >
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id="home-artists" className="text-body-lg font-semibold text-text">
          아티스트
        </h2>
        <Link
          href="/artists"
          className="inline-flex min-h-11 items-center text-body-md text-accent transition-colors duration-200 hover:underline hover:underline-offset-4"
        >
          아티스트 {total}팀 모두 보기
        </Link>
      </div>
      <ul className="mt-1.5 grid grid-cols-1 gap-3.5 min-[701px]:grid-cols-2 min-[1101px]:grid-cols-3">
        {artists.map((artist) => (
          <li key={artist.id} className="h-full min-w-0">
            <Link
              href={`/artists/${artist.slug}`}
              className="group grid h-full min-h-11 content-start grid-cols-[88px_1fr] gap-4 rounded-lg border border-border bg-surface-hover p-3 transition-colors duration-200 hover:border-accent min-[701px]:grid-cols-[112px_1fr]"
            >
              <span className="relative h-[88px] w-[88px] overflow-hidden rounded-sm min-[701px]:h-[112px] min-[701px]:w-[112px]">
                <Cover
                  src={artist.cover.src}
                  alt={artist.cover.alt}
                  sizes="(max-width: 700px) 88px, 112px"
                  className="transition-[scale,filter] duration-200 group-hover:scale-105 group-hover:brightness-110"
                />
              </span>
              <span className="flex min-w-0 flex-col gap-space-xs">
                <h3 className="font-display text-title-editorial text-text group-hover:text-accent">
                  {artist.name}
                </h3>
                {artist.nameAlt ? (
                  <span className="text-meta-code text-text-muted">
                    {artist.nameAlt}
                  </span>
                ) : null}
                {artist.genres.length > 0 ? (
                  <span className="text-meta-timestamp text-text-muted">
                    {artist.genres.join(' · ')}
                  </span>
                ) : null}
                {artist.summary ? (
                  <>
                    <span className="line-clamp-4 text-body-md text-text-muted">
                      {artist.summary}
                    </span>
                    {artist.aiGenerated ? (
                      <span className="text-meta-badge text-text-muted">
                        AI 작성
                      </span>
                    ) : null}
                  </>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
