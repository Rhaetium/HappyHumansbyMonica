// Pages libres (/p/<adresse>) pour l'API agent et le serveur MCP.
// Règle de la maison : Claude propose, Monica publie. Une page créée ici est TOUJOURS hors ligne ; seule Monica la met en
// ligne (admin → Pages libres → « En ligne »). Stockage : une seule ligne de site_content (page « custom-pages »), comme l'admin.
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  CUSTOM_PAGES_KEY, CUSTOM_PAGES_PAGE, blankPage, isValidSlug, pageHref, parsePages, serializePages, slugify, uniqueSlug,
  type CustomPage,
} from '@/lib/custom-pages'
import { parseBlocks } from '@/lib/custom-sections'

export const AGENT_PAGE_LIMITS = { pages: 30, title: 120, intro: 600, seoTitle: 70, seoDescription: 170, blocks: 30 } as const

export type PageResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string }

async function readPages(db: SupabaseClient): Promise<CustomPage[] | null> {
  const { data, error } = await db.from('site_content').select('value').eq('page', CUSTOM_PAGES_PAGE).eq('block_key', CUSTOM_PAGES_KEY).maybeSingle()
  if (error) return null
  return parsePages((data as { value: string | null } | null)?.value)
}

const summary = (p: CustomPage) => ({ slug: p.slug, title: p.title, published: p.published, url: pageHref(p.slug), blocks: p.blocks.length })

export async function listCustomPagesForAgent(db: SupabaseClient): Promise<PageResult<unknown>> {
  const pages = await readPages(db)
  if (!pages) return { ok: false, status: 500, error: 'Lecture impossible' }
  return { ok: true, value: { pages: pages.map(summary), note: 'published=false : hors ligne, seule Monica la met en ligne dans l’admin (Pages libres).' } }
}

const text = (v: unknown, max: number): string | null => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max + 1) : null)

/** Pure : valide les arguments et renvoie la nouvelle page (hors ligne), ou la liste des erreurs. */
export function buildAgentPage(existing: CustomPage[], args: unknown): { ok: true; page: CustomPage } | { ok: false; errors: string[] } {
  const a = (args && typeof args === 'object' ? args : {}) as Record<string, unknown>
  const L = AGENT_PAGE_LIMITS
  const errors: string[] = []
  if (existing.length >= L.pages) errors.push(`${L.pages} pages libres au maximum.`)

  const title = text(a.title, L.title)
  if (!title) errors.push('« title » est obligatoire.')
  else if (title.length > L.title) errors.push(`« title » : ${L.title} caractères au plus.`)

  const optional = (key: 'intro' | 'seoTitle' | 'seoDescription'): string => {
    if (a[key] === undefined) return ''
    const v = text(a[key], L[key])
    if (v === null) { errors.push(`« ${key} » : du texte est attendu.`); return '' }
    if (v.length > L[key]) errors.push(`« ${key} » : ${L[key]} caractères au plus.`)
    return v
  }
  const intro = optional('intro')
  const seoTitle = optional('seoTitle')
  const seoDescription = optional('seoDescription')

  let slug = ''
  if (a.slug !== undefined) {
    if (typeof a.slug !== 'string' || !isValidSlug(a.slug)) errors.push('« slug » : lettres minuscules, chiffres et tirets seulement.')
    else slug = a.slug
  }

  let blocks: CustomPage['blocks'] = []
  if (a.blocks !== undefined) {
    if (!Array.isArray(a.blocks) || a.blocks.length > L.blocks) errors.push(`« blocks » : un tableau de ${L.blocks} blocs au plus.`)
    else {
      blocks = parseBlocks(JSON.stringify(a.blocks))
      if (blocks.length !== a.blocks.length) errors.push('« blocks » : un bloc est invalide (type ou champs inconnus). Voir la forme des blocs dans l’admin.')
    }
  }
  if (errors.length || !title) return { ok: false, errors }

  const page: CustomPage = {
    ...blankPage(existing),
    slug: uniqueSlug(existing, slug || slugify(title)),
    title, intro, blocks, seoTitle, seoDescription,
    published: false, // jamais en ligne tant que Monica n'a pas cliqué
  }
  return { ok: true, page }
}

export async function createCustomPageForAgent(db: SupabaseClient, args: unknown): Promise<PageResult<unknown>> {
  const existing = await readPages(db)
  if (!existing) return { ok: false, status: 500, error: 'Lecture impossible' }
  const built = buildAgentPage(existing, args)
  if (!built.ok) return { ok: false, status: 400, error: `Demande refusée — ${built.errors.join(' ')}` }
  const { error } = await db.from('site_content').upsert(
    { page: CUSTOM_PAGES_PAGE, block_key: CUSTOM_PAGES_KEY, value: serializePages([...existing, built.page]) },
    { onConflict: 'page,block_key' },
  )
  if (error) return { ok: false, status: 500, error: 'Écriture impossible' }
  return {
    ok: true,
    value: {
      ...summary(built.page),
      next: 'Page créée HORS LIGNE. Monica la relit puis la met en ligne dans l’admin (Pages libres). Une fois en ligne, elle entre toute seule dans le sitemap et dans llms.txt.',
    },
  }
}
