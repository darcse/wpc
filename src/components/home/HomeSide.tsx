import Link from 'next/link'

import {Cover} from './Cover'
import type {DecadeBar, NewArtistView} from './compute'

export function HomeSide({
  decades,
  artists,
  wide = false,
}: {
  decades: DecadeBar[]
  artists: NewArtistView[]
  wide?: boolean
}) {
  if (decades.length === 0 && artists.length === 0) return null

  const maxCount = Math.max(0, ...decades.map((bar) => bar.count))

  return (
    <aside
      className={
        wide
          ? 'grid gap-6 min-[1101px]:grid-cols-2 min-[1101px]:gap-11'
          : 'min-[1101px]:border-l min-[1101px]:border-border min-[1101px]:pl-8'
      }
    >
      {decades.length > 0 ? (
        <div>
          <div className="flex min-h-11 items-center">
            <h2 className="text-body-lg font-semibold text-text">
              활동을 시작한 시기
            </h2>
          </div>
          <div className="mt-2 mb-4 flex h-28 items-end gap-1.5">
            {decades.map((bar) => {
              const height =
                maxCount > 0 ? Math.max(bar.count > 0 ? 8 : 2, Math.round((bar.count / maxCount) * 68)) : 2
              return (
                <div
                  key={bar.label}
                  className="min-w-0 flex-1 text-center text-meta-badge text-text-muted"
                >
                  <b className="font-medium text-text">{bar.count}</b>
                  <i
                    className={`mt-1 block rounded-t-sm transition-colors duration-150 ${
                      bar.max ? 'bg-accent' : 'bg-chart-bar hover:bg-accent'
                    }`}
                    style={{height}}
                  />
                  {bar.label}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {artists.length > 0 ? (
        <div>
          <div className="flex min-h-11 items-center">
            <h2 className="text-body-lg font-semibold text-text">
              새로 들어온 아티스트
            </h2>
          </div>
          <ul>
            {artists.map((artist) => (
              <li key={artist.id} className="border-t border-border">
                <Link
                  href={`/artists/${artist.slug}`}
                  className="group grid min-h-11 grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 py-2"
                >
                  <span className="relative h-12 w-12 overflow-hidden rounded-sm">
                    <Cover
                      src={artist.cover.src}
                      alt=""
                      sizes="48px"
                    />
                  </span>
                  <p className="min-w-0 leading-snug font-medium text-text group-hover:text-accent">
                    {artist.name}
                    {artist.genres.length > 0 ? (
                      <small className="mt-0.5 block text-meta-code font-normal text-text-muted">
                        {artist.genres.join(', ')}
                      </small>
                    ) : null}
                  </p>
                  {artist.year ? (
                    <em className="text-meta-code not-italic text-text-muted">
                      {artist.year}
                    </em>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  )
}
