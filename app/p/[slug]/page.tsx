import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CustomPageView from '@/components/CustomPageView'
import { getPublishedCustomPage } from '@/lib/custom-pages-server'
import { pageHref } from '@/lib/custom-pages'
import { SITE_URL } from '@/lib/site-url'
import { getPageContent } from '@/lib/cms-content-server'
import { SITE_DEFAULTS } from '@/lib/cms-defaults/site'

export const revalidate = 60

interface Props {
  params: Promise<{ slug: string }>
}

const DEFAULT_OG = `${SITE_URL}/og-happy-humans.jpg`

/**
 * Page créée entièrement dans le CMS (admin → « 📄 Pages libres »).
 * Contenu, adresse et SEO viennent de Supabase ; hors ligne ou supprimée → 404.
 */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params
  const page = await getPublishedCustomPage(slug)
  if (!page) return { title: (await getPageContent('site', SITE_DEFAULTS)).notfound_badge }

  const title = page.seoTitle || page.title
  const description = page.seoDescription || page.intro
  const image = page.seoImage || DEFAULT_OG
  const canonical = `${SITE_URL}${pageHref(page.slug)}`

  return {
    title,
    description: description || undefined,
    alternates: { canonical },
    openGraph: {
      title,
      description: description || undefined,
      url: canonical,
      siteName: 'Happy Humans',
      locale: 'fr_FR',
      type: 'website',
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description: description || undefined, images: [image] },
  }
}

export default async function CustomCmsPage(props: Props) {
  const { slug } = await props.params
  const page = await getPublishedCustomPage(slug)
  if (!page) notFound()

  return <CustomPageView page={page} />
}
