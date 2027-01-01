import {SiteContainer} from '@/components/site/SiteContainer'
import {SITE_NAME, SITE_TAGLINE} from '@/lib/site'

export default function HomePage() {
  return (
    <SiteContainer className="flex flex-1 flex-col justify-center py-space-xl">
      <div className="max-w-2xl space-y-space-md rounded-xl border border-border bg-surface p-space-lg md:p-space-xl">
        <h1 className="break-words font-display text-headline-lg-mobile text-text md:text-headline-lg">
          {SITE_NAME}
        </h1>
        <p className="text-body-lg text-text-muted">{SITE_TAGLINE}</p>
      </div>
    </SiteContainer>
  )
}
