import type {ReactNode} from 'react'

/**
 * Shared content width for site pages (1240px content + 24px side padding).
 * Padding matches header margin tokens.
 */
export function SiteContainer({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`mx-auto w-full max-w-site px-margin-mobile md:px-gutter ${className}`.trim()}
    >
      {children}
    </div>
  )
}
