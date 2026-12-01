import type {Metadata} from 'next'
import {notFound} from 'next/navigation'

import {GenreDetail} from '@/components/genres/GenreDetail'
import {urlFor} from '@/sanity/lib/image'
import {getGenreBySlug} from '@/sanity/queries/genres'

type GenrePageProps = {
  params: Promise<{slug: string}>
}

export async function generateMetadata({
  params,
}: GenrePageProps): Promise<Metadata> {
  const {slug} = await params
  const genre = await getGenreBySlug(slug)
  if (!genre) return {}

  const summary = genre.summary?.trim()
  const ogImage = genre.image?.asset?._ref
    ? urlFor(genre.image)
        .width(1200)
        .height(630)
        .fit('crop')
        .auto('format')
        .url()
    : null

  return {
    title: genre.name,
    description: summary || null,
    openGraph: {
      title: genre.name,
      ...(summary ? {description: summary} : {}),
      ...(ogImage
        ? {images: [{url: ogImage, alt: genre.image?.alt?.trim() || genre.name}]}
        : {}),
    },
  }
}

export default async function GenrePage({params}: GenrePageProps) {
  const {slug} = await params
  const genre = await getGenreBySlug(slug)
  if (!genre) notFound()

  return <GenreDetail genre={genre} />
}
