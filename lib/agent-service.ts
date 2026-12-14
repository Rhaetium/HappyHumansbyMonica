// Opérations de l'API agent, partagées par les routes REST (/api/agent/pages, /content) et par le serveur MCP (/api/agent/mcp).
import type { SupabaseClient } from '@supabase/supabase-js'
import { PAGES_CONFIG } from '@/components/cms/admin/config'
import { validateAgentWrite, writableFields } from '@/lib/agent-api'
import { DEFAULTS_BY_PAGE } from '@/lib/cms-defaults/by-page'
import { draftPage } from '@/lib/cms-drafts'
import { LIST_DEFS, readList } from '@/lib/cms-lists'
import { PAGE_SECTIONS, resolveSections } from '@/lib/cms-sections'

export type ServiceResult<T> = { ok: true; value: T } | { ok: false; status: number; error: string; details?: string[] }

type Row = { page: string; block_key: string; value: string | null }

/**
 * Pour une liste ou une disposition de sections : la forme attendue et le contenu actuellement affiché, afin qu'un
 * agent écrive un JSON valide sans deviner. `current` = ce que voit le visiteur (JSON enregistré, sinon anciens champs).
 */
function structureOf(page: string, key: string, type: string, rows: Row[]): Record<string, unknown> {
  const content: Record<string, string> = { ...(DEFAULTS_BY_PAGE[page] ?? {}) }
  for (const r of rows) if (r.page === page && typeof r.value === 'string') content[r.block_key] = r.value
  if (type === 'list' && LIST_DEFS[key]) {
    const def = LIST_DEFS[key]
    return {
      itemFields: def.fields.map(f => ({ key: f.key, label: f.label, ...(f.options ? { options: f.options } : {}), ...(f.hint ? { hint: f.hint } : {}) })),
      format: `JSON : un tableau d'éléments { ${def.fields.map(f => f.key).join(', ')} }. Vous remplacez TOUTE la liste : reprenez les éléments à garder.`,
      current: readList(content, key),
    }
  }
  if (type === 'sections' && PAGE_SECTIONS[page]) {
    return {
      sections: PAGE_SECTIONS[page].map(d => ({ id: d.id, label: d.label, ...(d.pin ? { locked: d.pin } : {}) })),
      format: 'JSON : { "order": [ids dans l\'ordre voulu], "hidden": [ids à masquer] }. Les sections verrouillées (locked) ne bougent pas.',
      currentOrder: resolveSections(PAGE_SECTIONS[page], content[key]),
    }
  }
  return {}
}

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
          ...structureOf(p, f.key, f.type, rows),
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
