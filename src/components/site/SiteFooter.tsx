import Link from 'next/link'

import {AI_DISCLAIMER, NAV_LINKS, SITE_NAME, SITE_TAGLINE} from '@/lib/site'

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface-canvas">
      <div className="mx-auto flex w-full max-w-site flex-col gap-space-md px-margin-mobile py-space-xl md:px-gutter">
        <p className="font-display text-logo text-text">{SITE_NAME}</p>
        <p className="text-body-md text-text-muted">{SITE_TAGLINE}</p>
        <p className="text-body-md text-text-muted">
          앨범 커버는 Apple Music에서 불러옵니다.
        </p>
        <nav className="-ml-4 flex flex-wrap" aria-label="바닥글 메뉴">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex min-h-11 min-w-11 items-center px-4 text-body-md text-text-muted transition-colors duration-200 hover:text-text"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="text-meta-code text-text-muted">{AI_DISCLAIMER}</p>
      </div>
    </footer>
  )
}
