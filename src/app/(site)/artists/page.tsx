import type {Metadata} from 'next'

import {ArtistList} from '@/components/artists/ArtistList'
import {SiteContainer} from '@/components/site/SiteContainer'
import {getArtistsList} from '@/sanity/queries/artists'

export const metadata: Metadata = {
  title: {absolute: 'Artists — Wet Pillow Club'},
  description: '슈게이징과 주변 장르의 아티스트를 이름순으로 모은 목록',
}

export default async function ArtistsPage() {
  const artists = await getArtistsList()

  return (
    <SiteContainer className="flex flex-1 flex-col gap-space-lg py-space-xl">
      <header className="space-y-space-sm">
        <p className="font-mono text-meta-badge uppercase tracking-widest text-accent">
          Index
        </p>
        <h1 className="font-display text-headline-lg-mobile text-text md:text-headline-lg">
          Artists
        </h1>
      </header>
      <ArtistList artists={artists} />
    </SiteContainer>
  )
}
