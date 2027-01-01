import type {Metadata} from 'next'
import Link from 'next/link'

import {SiteContainer} from '@/components/site/SiteContainer'
import {SiteShell} from '@/components/site/SiteShell'
import {SITE_NAME} from '@/lib/site'

import './(site)/site.css'

export const metadata: Metadata = {
  title: `페이지를 찾을 수 없습니다 — ${SITE_NAME}`,
}

export default function NotFound() {
  return (
    <SiteShell>
      <SiteContainer className="flex flex-1 flex-col justify-center py-space-xl">
        <div className="max-w-xl space-y-space-md rounded-xl border border-border bg-surface p-space-lg">
          <p className="text-meta-badge text-text-muted">404</p>
          <h1 className="break-words font-display text-headline-sm text-text">
            페이지를 찾을 수 없습니다
          </h1>
          <p className="text-body-md text-text-muted">
            요청한 페이지를 찾을 수 없습니다.
          </p>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-md border border-border bg-surface-hover px-space-md text-body-md text-text transition-colors duration-200 hover:border-accent hover:text-accent"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </SiteContainer>
    </SiteShell>
  )
}
