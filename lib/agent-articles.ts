// Articles de blog pour l'API agent et le serveur MCP.
// Règle de la maison : Claude propose, Monica publie. Un article créé ici est TOUJOURS un brouillon (published=false) ;
// seule Monica le met en ligne (admin → Articles). Stockage : la table cms_blog_posts, comme l'admin.
import type { SupabaseClient } from '@supabase/supabase-js'
import { sanitizeHtml } from '@/lib/sanitize-html'
import { slugify } from '@/lib/custom-pages'

export const AGENT_ARTICLE_LIMITS = { title: 120, slug: 90, excerpt: 300, content: 60_000, category: 60, tags: 8, tag: 40, seoTitle: 70, seoDescription: 170 } as const

export type ArticleResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string }

const clean = (v: unknown, max: number): string | null =>
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim() : null

export type AgentArticle = {
  title: string; slug: string; excerpt: string | null; content: string; category: string | null; tags: string[]
  seo_title: string | null; seo_description: string | null; published: false; published_at: null; author: string
}

/** Pure : valide les arguments et renvoie la ligne à insérer (brouillon), ou la liste des erreurs. */
export function buildAgentArticle(takenSlugs: string[], args: unknown): { ok: true; article: AgentArticle } | { ok: false; errors: string[] } {
  const a = (args && typeof args === 'object' ? args : {}) as Record<string, unknown>
  const L = AGENT_ARTICLE_LIMITS
  const errors: string[] = []
  const bound = (key: keyof typeof L, v: string | null, required = false): string | null => {
    if (v === null || v === '') { if (required) errors.push(`« ${key} » est obligatoire.`); return null }
    if (v.length > L[key]) { errors.push(`« ${key} » : ${L[key]} caractères au plus.`); return null }
    return v
  }
  const opt = (key: string): string | null => (a[key] === undefined ? null : clean(a[key], 0))

  const title = bound('title', clean(a.title, 0), true)
  const excerpt = bound('excerpt', opt('excerpt'))
  const category = bound('category', opt('category'))
  const seoTitle = bound('seoTitle', opt('seoTitle'))
  const seoDescription = bound('seoDescription', opt('seoDescription'))
  const rawContent = clean(a.content, 0)
  if (!rawContent) errors.push('« content » est obligatoire (HTML simple : p, h2, h3, ul, a, strong…).')
  else if (rawContent.length > L.content) errors.push(`« content » : ${L.content} caractères au plus.`)

  let tags: string[] = []
  if (a.tags !== undefined) {
    if (!Array.isArray(a.tags) || a.tags.length > L.tags || a.tags.some(t => typeof t !== 'string' || t.length > L.tag)) errors.push(`« tags » : ${L.tags} mots au plus, ${L.tag} caractères chacun.`)
    else tags = (a.tags as string[]).map(t => t.trim()).filter(Boolean)
  }

  let slugBase = ''
  if (a.slug !== undefined) {
    const s = typeof a.slug === 'string' ? a.slug : ''
    if (!s || slugify(s) !== s || s.length > L.slug) errors.push('« slug » : lettres minuscules, chiffres et tirets seulement.')
    else slugBase = s
  }
  if (errors.length || !title || !rawContent) return { ok: false, errors }

  const base = (slugBase || slugify(title) || 'article').slice(0, L.slug)
  let slug = base
  for (let i = 2; takenSlugs.includes(slug); i++) slug = `${base}-${i}`

  return {
    ok: true,
    article: {
      title, slug, excerpt, content: sanitizeHtml(rawContent), category, tags,
      seo_title: seoTitle, seo_description: seoDescription,
      published: false, published_at: null, // jamais en ligne tant que Monica n'a pas cliqué
      author: 'Monica Schneider',
    },
  }
}

export async function listArticlesForAgent(db: SupabaseClient): Promise<ArticleResult<unknown>> {
  const { data, error } = await db.from('cms_blog_posts').select('title, slug, category, published, published_at, created_at').order('created_at', { ascending: false }).limit(100)
  if (error) return { ok: false, status: 500, error: 'Lecture impossible' }
  return { ok: true, value: { articles: data ?? [], note: 'published=false : brouillon, seule Monica le met en ligne dans l’admin (Articles).' } }
}

export async function createArticleForAgent(db: SupabaseClient, args: unknown): Promise<ArticleResult<unknown>> {
  const { data: existing, error: readErr } = await db.from('cms_blog_posts').select('slug')
  if (readErr) return { ok: false, status: 500, error: 'Lecture impossible' }
  const built = buildAgentArticle(((existing ?? []) as { slug: string }[]).map(r => r.slug), args)
  if (!built.ok) return { ok: false, status: 400, error: `Demande refusée — ${built.errors.join(' ')}` }
  const now = new Date().toISOString()
  const { data, error } = await db.from('cms_blog_posts').insert({ ...built.article, created_at: now, updated_at: now }).select('id, title, slug').single()
  if (error) return { ok: false, status: 500, error: 'Écriture impossible' }
  return {
    ok: true,
    value: { ...(data as object), published: false, next: 'Article créé en BROUILLON. Monica le relit, le complète (photo, mise en forme) puis le met en ligne dans l’admin (Articles).' },
  }
}
