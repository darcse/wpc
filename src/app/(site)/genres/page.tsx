import type {Metadata} from 'next'

import {GenreList} from '@/components/genres/GenreList'
import {SiteContainer} from '@/components/site/SiteContainer'
import {getGenresList} from '@/sanity/queries/genres'

export const metadata: Metadata = {
  title: {absolute: '장르 — Wet Pillow Club'},
  description: '슈게이징과 주변 장르를 이름순으로 모은 목록',
}

export default async function GenresPage() {
  const genres = await getGenresList()

  return (
    <SiteContainer className="flex flex-1 flex-col gap-space-lg py-space-xl">
      <header>
        <h1 className="break-words font-display text-headline-lg-mobile text-text md:text-headline-lg">
          장르
        </h1>
      </header>
      <GenreList genres={genres} />
    </SiteContainer>
  )
}
