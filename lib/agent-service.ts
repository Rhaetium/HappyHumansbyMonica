// Opérations de l'API agent, partagées par les routes REST (/api/agent/pages, /content) et par le serveur MCP (/api/agent/mcp).
import type { SupabaseClient } from '@supabase/supabase-js'
import { PAGES_CONFIG } from '@/components/cms/admin/config'
import { validateAgentWrite, writableFields } from '@/lib/agent-api'
import { DEFAULTS_BY_PAGE } from '@/lib/cms-defaults/by-page'
import { draftPage } from '@/lib/cms-drafts'

export type ServiceResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string; details?: string[] }

export async function listAgentPages(db: SupabaseClient, only?: string | null): Promise<ServiceResult<unknown>> {
  const fieldsByPage = writableFields(PAGES_CONFIG as never)
  const pages = Object.keys(fieldsByPage).filter(p => !only || p === only)
  if (only && pages.length === 0) return { ok: false, status: 404, error: 'Page inconnue' }
  const { data, error } = await db.from('site_content').select('page, block_key, value').in('page', pages.flatMap(p => [p, draftPage(p)]))
  if (error) return { ok: false, status: 500, error: 'Lecture impossible' }
  const rows = (data ?? []) as { page: string; block_key: string; value: string | null }[]
  const find = (page: string, key: string) => rows.find(r => r.page === page && r.block_key === key)?.value ?? null
  return {
    ok: true,
    value: {
      pages: pages.map(p => ({
        page: p,
        label: (PAGES_CONFIG as Record<string, { label: string }>)[p].label,
        fields: fieldsByPage[p].map(f => ({
          key: f.key, label: f.label, type: f.type,
          ...(f.options ? { options: f.options } : {}),
          published: find(p, f.key), draft: find(draftPage(p), f.key), default: DEFAULTS_BY_PAGE[p]?.[f.key] ?? null,
        })),
      })),
    },
  }
}

export async function writeAgentDraft(db: SupabaseClient, body: unknown): Promise<ServiceResult<{ page: string; saved: number; next: string }>> {
  const check = validateAgentWrite(PAGES_CONFIG as never, body)
  if (!check.ok) return { ok: false, status: 400, error: 'Demande refusée', details: check.errors }
  const rows = Object.entries(check.values).map(([block_key, value]) => ({ page: draftPage(check.page), block_key, value }))
  const { error } = await db.from('site_content').upsert(rows, { onConflict: 'page,block_key' })
  if (error) return { ok: false, status: 500, error: 'Écriture impossible' }
  return {
    ok: true,
    value: { page: check.page, saved: rows.length, next: 'Brouillon enregistré. Rien n’est en ligne tant que Monica n’a pas cliqué sur « Publier » dans l’admin.' },
  }
}
