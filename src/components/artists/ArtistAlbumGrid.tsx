import {Cover} from '@/components/home/Cover'
import type {AlbumView} from '@/components/home/compute'

const GRID_SIZES =
  '(max-width: 700px) 31vw, (max-width: 1100px) 23vw, 180px'

export function ArtistAlbumGrid({
  albums,
  currentArtistSlug,
}: {
  albums: AlbumView[]
  currentArtistSlug: string
}) {
  if (albums.length === 0) return null

  return (
    <section aria-labelledby="artist-albums" className="space-y-space-md">
      <h2 id="artist-albums" className="text-meta-code text-text-muted">
        앨범
      </h2>
      <ul className="grid grid-cols-3 gap-x-2.5 gap-y-4 min-[701px]:grid-cols-4 min-[701px]:gap-x-3.5 min-[701px]:gap-y-5 min-[1101px]:grid-cols-6">
        {albums.map((album) => {
          const coArtists = album.artists
            .filter((artist) => artist.slug && artist.name)
            .filter((artist) => artist.slug !== currentArtistSlug)
          const meta = [album.year, ...coArtists.map((artist) => artist.name)]
            .filter(Boolean)
            .join(' · ')
          const body = (
            <>
              <span className="relative block aspect-square overflow-hidden rounded-sm bg-surface-hover">
                <Cover
                  src={album.cover.src}
                  alt={album.cover.alt}
                  sizes={GRID_SIZES}
                  className="transition-[scale,filter] duration-200 group-hover:scale-105 group-hover:brightness-110"
                />
              </span>
              <span className="mt-2 block truncate text-body-md font-medium text-text">
                {album.title}
              </span>
              {meta ? (
                <small className="block truncate text-meta-code text-text-muted">
                  {meta}
                </small>
              ) : null}
              {album.appleMusic ? (
                <small className="mt-0.5 block text-meta-badge text-text-muted">
                  Apple Music
                </small>
              ) : null}
            </>
          )

          return (
            <li key={album.id} className="min-w-0">
              {album.appleMusic ? (
                <a
                  href={album.appleMusic}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${album.title}, Apple Music에서 듣기 (새 탭)`}
                  className="group block min-h-11"
                >
                  {body}
                </a>
              ) : (
                <div className="group min-h-11">{body}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
