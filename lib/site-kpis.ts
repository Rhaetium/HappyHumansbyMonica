// Indicateurs du site : Supabase (contenu, messages, réservations) et Vercel (déploiements).
// Lecture seule. Aucune valeur secrète, aucun contenu de message : uniquement des nombres et des dates.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { VercelConfig } from '@/lib/vercel-admin'

export type SupabaseKpis = {
  articles: { published: number; draft: number }
  messages: { total: number; last30Days: number }
  bookingRequests: { total: number; last30Days: number }
  draftPagesWaiting: number
  contentRows: number
  lastContentUpdate: string | null
}

type Db = Pick<SupabaseClient, 'from'>

async function count(db: Db, table: string, filter?: (q: any) => any): Promise<number> {
  let q = db.from(table).select('*', { count: 'exact', head: true })
  if (filter) q = filter(q)
  const { count: n, error } = await q
  return error ? 0 : n ?? 0
}

export async function loadSupabaseKpis(db: Db, now: Date = new Date()): Promise<SupabaseKpis> {
  const since = new Date(now.getTime() - 30 * 86_400_000).toISOString()
  const [published, drafts, msgs, msgs30, req, req30, draftRows, rows, last] = await Promise.all([
    count(db, 'cms_blog_posts', q => q.eq('published', true)),
    count(db, 'cms_blog_posts', q => q.eq('published', false)),
    count(db, 'contact_messages'),
    count(db, 'contact_messages', q => q.gte('created_at', since)),
    count(db, 'booking_requests'),
    count(db, 'booking_requests', q => q.gte('created_at', since)),
    count(db, 'site_content', q => q.like('page', 'draft:%')),
    count(db, 'site_content'),
    db.from('site_content_history').select('changed_at').order('changed_at', { ascending: false }).limit(1),
  ])
  const lastRow = (last as { data?: { changed_at?: string }[] | null }).data?.[0]
  return {
    articles: { published, draft: drafts },
    messages: { total: msgs, last30Days: msgs30 },
    bookingRequests: { total: req, last30Days: req30 },
    draftPagesWaiting: draftRows,
    contentRows: rows,
    lastContentUpdate: lastRow?.changed_at ?? null,
  }
}

export type VercelKpis = {
  recent: number
  ready: number
  failed: number
  lastProduction: { state: string; createdAt: string | null; buildSeconds: number | null } | null
}

type RawDeployment = { state?: string; readyState?: string; target?: string | null; created?: number; ready?: number; buildingAt?: number }

/** Pure : résume la liste des derniers déploiements renvoyée par Vercel. */
export function summarizeDeployments(list: RawDeployment[]): VercelKpis {
  const stateOf = (d: RawDeployment) => (d.state ?? d.readyState ?? 'UNKNOWN').toUpperCase()
  const prod = list.find(d => d.target === 'production')
  const secs = prod && prod.ready && prod.buildingAt ? Math.max(0, Math.round((prod.ready - prod.buildingAt) / 1000)) : null
  return {
    recent: list.length,
    ready: list.filter(d => stateOf(d) === 'READY').length,
    failed: list.filter(d => stateOf(d) === 'ERROR').length,
    lastProduction: prod ? { state: stateOf(prod), createdAt: prod.created ? new Date(prod.created).toISOString() : null, buildSeconds: secs } : null,
  }
}

export async function loadVercelKpis(cfg: VercelConfig, fetchImpl: typeof fetch = fetch): Promise<VercelKpis> {
  const url = new URL('https://api.vercel.com/v6/deployments')
  url.searchParams.set('projectId', cfg.project)
  url.searchParams.set('limit', '20')
  if (cfg.teamId) url.searchParams.set('teamId', cfg.teamId)
  const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${cfg.token}` }, signal: AbortSignal.timeout(20_000), cache: 'no-store' })
  if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'Vercel refuse ce jeton.' : 'Vercel ne répond pas.')
  const data = (await res.json()) as { deployments?: RawDeployment[] }
  return summarizeDeployments(data.deployments ?? [])
}
