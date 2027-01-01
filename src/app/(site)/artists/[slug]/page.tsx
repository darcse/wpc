import type {Metadata} from 'next'
import {notFound} from 'next/navigation'

import {ArtistDetail} from '@/components/artists/ArtistDetail'
import {urlFor} from '@/sanity/lib/image'
import {getArtistBySlug} from '@/sanity/queries/artists'

type ArtistPageProps = {
  params: Promise<{slug: string}>
}

export async function generateMetadata({
  params,
}: ArtistPageProps): Promise<Metadata> {
  const {slug} = await params
  const artist = await getArtistBySlug(slug)
  if (!artist) return {}

  const summary = artist.summary?.trim()
  const ogImage = artist.image?.asset?._ref
    ? urlFor(artist.image)
        .width(1200)
        .height(630)
        .fit('crop')
        .auto('format')
        .url()
    : null

  return {
    title: artist.name,
    description: summary || null,
    openGraph: {
      title: artist.name,
      ...(summary ? {description: summary} : {}),
      ...(ogImage
        ? {images: [{url: ogImage, alt: artist.image?.alt?.trim() || artist.name}]}
        : {}),
    },
  }
}

export default async function ArtistPage({params}: ArtistPageProps) {
  const {slug} = await params
  const artist = await getArtistBySlug(slug)
  if (!artist) notFound()

  return <ArtistDetail artist={artist} />
}
