import Image from 'next/image'
import Link from 'next/link'
import {
  PortableText,
  type PortableTextBlock,
  type PortableTextComponents,
} from 'next-sanity'

import {urlFor} from '@/sanity/lib/image'

type ExternalLinkMark = {href?: string | null}

type InternalLinkMark = {
  reference?: {_type?: string; slug?: string | null} | null
}

type BodyImage = {
  asset?: {_ref?: string} | null
  alt?: string | null
}

const INTERNAL_LINK_PATHS: Record<string, (slug: string) => string> = {
  genre: (slug) => `/genres/${slug}`,
  artist: (slug) => `/artists/${slug}`,
  album: (slug) => `/albums/${slug}`,
}

const IMAGE_REF_DIMENSIONS = /-(\d+)x(\d+)-[a-z0-9]+$/

function getImageSize(ref: string) {
  const match = IMAGE_REF_DIMENSIONS.exec(ref)
  if (!match) return {width: 1200, height: 800}
  return {width: Number(match[1]), height: Number(match[2])}
}

const linkClassName =
  'text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

const components: PortableTextComponents = {
  block: {
    normal: ({children}) => (
      <p className="text-body-lg text-text">{children}</p>
    ),
    h1: () => null,
    h2: ({children}) => (
      <h2 className="pt-space-md font-sans text-headline-sm font-semibold text-text">
        {children}
      </h2>
    ),
    h3: ({children}) => (
      <h3 className="pt-space-sm font-sans text-title-editorial font-semibold text-text">
        {children}
      </h3>
    ),
    blockquote: ({children}) => (
      <blockquote className="border-l-2 border-accent pl-space-md text-body-lg text-text-muted">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({children}) => (
      <ul className="list-disc space-y-space-sm pl-space-lg text-body-lg text-text">
        {children}
      </ul>
    ),
    number: ({children}) => (
      <ol className="list-decimal space-y-space-sm pl-space-lg text-body-lg text-text">
        {children}
      </ol>
    ),
  },
  marks: {
    strong: ({children}) => <strong className="font-semibold">{children}</strong>,
    em: ({children}) => <em className="italic">{children}</em>,
    link: ({children, value}) => {
      const href = (value as ExternalLinkMark | undefined)?.href
      if (!href) return <>{children}</>
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClassName}
        >
          {children}
        </a>
      )
    },
    internalLink: ({children, value}) => {
      const reference = (value as InternalLinkMark | undefined)?.reference
      const slug = reference?.slug
      const toPath = reference?._type
        ? INTERNAL_LINK_PATHS[reference._type]
        : undefined
      if (!slug || !toPath) return <>{children}</>
      return (
        <Link href={toPath(slug)} className={linkClassName}>
          {children}
        </Link>
      )
    },
  },
  types: {
    image: ({value}) => {
      const image = value as BodyImage
      const ref = image.asset?._ref
      if (!ref) return null
      const {width, height} = getImageSize(ref)
      const src = urlFor(image as Parameters<typeof urlFor>[0])
        .width(1200)
        .auto('format')
        .url()
      return (
        <figure>
          <Image
            src={src}
            alt={image.alt?.trim() ?? ''}
            width={width}
            height={height}
            sizes="(max-width: 768px) 100vw, 768px"
            className="h-auto w-full rounded-sm border border-border"
          />
        </figure>
      )
    },
  },
}

export function ContentBody({value}: {value: PortableTextBlock[]}) {
  return (
    <div className="max-w-3xl space-y-space-md">
      <PortableText value={value} components={components} />
    </div>
  )
}
