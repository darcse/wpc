import {HomeAlbumGrid} from '@/components/home/HomeAlbumGrid'
import {HomeArtistCards} from '@/components/home/HomeArtistCards'
import {HomeLineage} from '@/components/home/HomeLineage'
import {HomeSide} from '@/components/home/HomeSide'
import {HomeTop} from '@/components/home/HomeFeatured'
import {
  buildDecadeChart,
  buildLineage,
  pickFeaturedAlbums,
  pickGenreChips,
  pickGridAlbums,
  pickHomeArtists,
  pickNewArtists,
  toAlbumView,
} from '@/components/home/compute'
import {SiteContainer} from '@/components/site/SiteContainer'
import {SITE_NAME} from '@/lib/site'
import {getHomeData} from '@/sanity/queries/home'

export default async function HomePage() {
  const {albums, artists, genres} = await getHomeData()
  const featured = pickFeaturedAlbums(albums).map(toAlbumView)
  const gridAlbums = pickGridAlbums(albums).map(toAlbumView)
  const chips = pickGenreChips(gridAlbums)
  const newArtists = pickNewArtists(artists, albums)
  const decades = buildDecadeChart(artists)
  const lineage = buildLineage(genres, artists, albums)
  const homeArtists = pickHomeArtists(
    artists,
    albums,
    new Set(newArtists.map((artist) => artist.id)),
  )
  const showTop =
    featured.length > 0 || decades.length > 0 || newArtists.length > 0

  return (
    <>
      <h1 className="sr-only">{SITE_NAME}</h1>
      {showTop ? (
        <HomeTop albums={featured}>
          <HomeSide
            decades={decades}
            artists={newArtists}
            wide={featured.length === 0}
          />
        </HomeTop>
      ) : null}
      <SiteContainer className="flex flex-1 flex-col pb-space-xl">
        {gridAlbums.length > 0 ? (
          <HomeAlbumGrid albums={gridAlbums} chips={chips} total={albums.length} />
        ) : null}
        <HomeLineage columns={lineage} />
        <HomeArtistCards artists={homeArtists} total={artists.length} />
      </SiteContainer>
    </>
  )
}
