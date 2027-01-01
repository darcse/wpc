'use client'

import Image, {type ImageLoaderProps} from 'next/image'
import {useState} from 'react'

import {resizeCoverSrc} from './cover-src'

function coverLoader({src, width}: ImageLoaderProps) {
  return resizeCoverSrc(src, width)
}

export function Cover({
  src,
  alt,
  sizes,
  eager = false,
  className = '',
}: {
  src: string | null
  alt: string
  sizes: string
  eager?: boolean
  className?: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || failedSrc === src) {
    return (
      <div
        className={`absolute inset-0 bg-surface ${className}`.trim()}
        aria-hidden
      />
    )
  }

  return (
    <Image
      loader={coverLoader}
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      className={`object-cover ${className}`.trim()}
      onError={() => setFailedSrc(src)}
    />
  )
}
