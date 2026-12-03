import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/page-seo'
import { TEMOIGNAGES_DEFAULTS } from '@/lib/cms-defaults/temoignages'

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata('temoignages', TEMOIGNAGES_DEFAULTS)
}

export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</> }
