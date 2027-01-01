import type {Metadata} from 'next'

import {AlbumList} from '@/components/albums/AlbumList'
import {toAlbumView} from '@/components/home/compute'
import {SiteContainer} from '@/components/site/SiteContainer'
import {getAlbumsList} from '@/sanity/queries/albums'

export const metadata: Metadata = {
  title: {absolute: '앨범 — Wet Pillow Club'},
  description: '슈게이징과 주변 장르의 앨범을 발매일순으로 모은 목록',
}

export default async function AlbumsPage() {
  const albums = (await getAlbumsList()).map(toAlbumView)

  return (
    <SiteContainer className="flex flex-1 flex-col gap-space-lg py-space-xl">
      <header>
        <h1 className="break-words font-display text-headline-lg-mobile text-text md:text-headline-lg">
          앨범
        </h1>
      </header>
      <AlbumList albums={albums} />
    </SiteContainer>
  )
}
