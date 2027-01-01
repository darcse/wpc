import {ALBUM_GRID_CLASS, AlbumCard} from '@/components/albums/AlbumCard'
import type {AlbumView} from '@/components/home/compute'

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
      <ul className={ALBUM_GRID_CLASS}>
        {albums.map((album) => {
          const coArtists = album.artists
            .filter((artist) => artist.slug && artist.name)
            .filter((artist) => artist.slug !== currentArtistSlug)
          const meta = [album.year, ...coArtists.map((artist) => artist.name)]
            .filter(Boolean)
            .join(' · ')

          return (
            <li key={album.id} className="min-w-0">
              <AlbumCard album={album} meta={meta} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
