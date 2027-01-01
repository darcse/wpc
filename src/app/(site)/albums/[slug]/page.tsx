import type {Metadata} from 'next'
import {notFound} from 'next/navigation'

import {AlbumDetail} from '@/components/albums/AlbumDetail'
import {urlFor} from '@/sanity/lib/image'
import {getAlbumBySlug} from '@/sanity/queries/albums'

type AlbumPageProps = {
  params: Promise<{slug: string}>
}

export async function generateMetadata({
  params,
}: AlbumPageProps): Promise<Metadata> {
  const {slug} = await params
  const album = await getAlbumBySlug(slug)
  if (!album) return {}

  const seenArtistIds = new Set<string>()
  const artistNames = (album.artists ?? []).flatMap((artist) => {
    const name = artist?.name?.trim()
    if (!artist?._id || !name || seenArtistIds.has(artist._id)) return []
    seenArtistIds.add(artist._id)
    return [name]
  })
  const title =
    artistNames.length > 0
      ? `${album.title} — ${artistNames.join(', ')}`
      : album.title
  const summary = album.summary?.trim()
  const ogImage = album.cover?.asset?._ref
    ? urlFor(album.cover)
        .width(1200)
        .height(630)
        .fit('crop')
        .auto('format')
        .url()
    : null

  return {
    title,
    description: summary || null,
    openGraph: {
      title,
      ...(summary ? {description: summary} : {}),
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                alt: album.cover?.alt?.trim() || album.title,
              },
            ],
          }
        : {}),
    },
  }
}

export default async function AlbumPage({params}: AlbumPageProps) {
  const {slug} = await params
  const album = await getAlbumBySlug(slug)
  if (!album) notFound()

  return <AlbumDetail album={album} />
}
