import Script from 'next/script'
import { SEARCHABLE_SCRIPT_URL, cleanSearchableToken, searchableDomain } from '@/lib/searchable-analytics'

/** Script Searchable Analytics, chargé seulement si un jeton valide est réglé dans le CMS. */
export default function SearchableAnalytics({ token, siteUrl }: { token?: string; siteUrl: string }) {
  const clean = cleanSearchableToken(token)
  const domain = searchableDomain(siteUrl)
  if (!clean || !domain) return null
  return (
    <>
      <Script id="searchable-queue" strategy="afterInteractive">
        {`window.sa=window.sa||function(){(sa.q=sa.q||[]).push(arguments)}`}
      </Script>
      <Script src={SEARCHABLE_SCRIPT_URL} strategy="afterInteractive" data-domain={domain} data-site-token={clean} />
    </>
  )
}
