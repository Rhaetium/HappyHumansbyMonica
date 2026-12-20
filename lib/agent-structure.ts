// Menu et redirections proposés par un agent (Claude via MCP) : mis en brouillon, appliqués seulement après « Publier ».
// Pas de migration : un brouillon est une ligne de site_content dont la colonne « page » vaut « draft:<page> », comme pour les textes.
import type { SupabaseClient } from '@supabase/supabase-js'
import { DEFAULT_NAV, type NavItem } from '@/lib/default-nav'
import { NAV_KEY } from '@/lib/cms-nav'
import { MAX_REDIRECTS, REDIRECTS_KEY, REDIRECTS_PAGE, checkRedirects, normalizePath, normalizeTarget, parseRedirects, type RedirectRule } from '@/lib/redirects'
import { safeHref } from '@/lib/safe-href'
import { draftPage } from '@/lib/cms-drafts'
import type { ReviewItem } from '@/lib/agent-review'

export type StructureId = 'menu' | 'redirects'
export const STRUCTURES: Record<StructureId, { page: string; key: string; label: string }> = {
  menu: { page: 'navigation', key: NAV_KEY, label: 'Menu du site' },
  redirects: { page: REDIRECTS_PAGE, key: REDIRECTS_KEY, label: 'Redirections' },
}
export const isStructureId = (v: unknown): v is StructureId => v === 'menu' || v === 'redirects'

export const MENU_LIMITS = { items: 12, sub: 12, label: 60 } as const
type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] }

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, max) : '')

function cleanItem(raw: unknown, where: string, errors: string[], sub: boolean): NavItem | null {
  if (!raw || typeof raw !== 'object') { errors.push(`${where} : un lien est attendu.`); return null }
  const r = raw as Record<string, unknown>
  const label = str(r.label, MENU_LIMITS.label)
  if (!label) { errors.push(`${where} : « label » est obligatoire.`); return null }
  const item: NavItem = { id: str(r.id, 40) || `n${Math.random().toString(36).slice(2, 8)}`, label, visible: r.visible !== false, position: 0 }
  const kids = r.dropdownItems
  if (Array.isArray(kids) && kids.length) {
    if (sub) { errors.push(`${where} : un sous-menu ne peut pas avoir de sous-menu.`); return null }
    if (kids.length > MENU_LIMITS.sub) { errors.push(`${where} : ${MENU_LIMITS.sub} sous-liens au plus.`); return null }
    item.isDropdown = true
    item.dropdownItems = kids.map((k, i) => cleanItem(k, `${where} › ${i + 1}`, errors, true)).filter((k): k is NavItem => !!k).map((k, i) => ({ ...k, position: i + 1 }))
  } else {
    const href = safeHref(r.href, '')
    if (!href) { errors.push(`${where} « ${label} » : « href » doit être une adresse du site (/page) ou https://…`); return null }
    item.href = href
  }
  if (r.isCta === true && !sub) item.isCta = true
  if (typeof r.icon === 'string' && /^[a-z-]{1,20}$/.test(r.icon)) item.icon = r.icon
  return item
}

/** Valide un menu proposé : liens sûrs (safeHref), tailles bornées, positions renumérotées. */
export function validateMenu(input: unknown): Result<NavItem[]> {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, errors: ['Un tableau de liens est attendu (au moins un).'] }
  if (input.length > MENU_LIMITS.items) return { ok: false, errors: [`${MENU_LIMITS.items} liens au plus.`] }
  const errors: string[] = []
  const items = input.map((r, i) => cleanItem(r, `Lien ${i + 1}`, errors, false)).filter((x): x is NavItem => !!x).map((x, i) => ({ ...x, position: i + 1 }))
  if (errors.length) return { ok: false, errors }
  if (!items.some(i => i.visible)) return { ok: false, errors: ['Au moins un lien doit rester visible.'] }
  return { ok: true, value: items }
}

/** Valide des redirections proposées : mêmes règles que l'admin (pas de boucle, pas d'adresse réservée), erreurs refusées. */
export function validateRedirects(input: unknown): Result<RedirectRule[]> {
  if (!Array.isArray(input) || input.length > MAX_REDIRECTS) return { ok: false, errors: [`Un tableau de redirections est attendu (${MAX_REDIRECTS} au plus).`] }
  const rules: RedirectRule[] = []
  for (const r of input) {
    if (!r || typeof (r as { from?: unknown }).from !== 'string' || typeof (r as { to?: unknown }).to !== 'string') return { ok: false, errors: ['Chaque redirection est { "from": "/ancienne", "to": "/nouvelle" }.'] }
    rules.push({ from: (r as RedirectRule).from, to: (r as RedirectRule).to })
  }
  const errors = checkRedirects(rules).filter(p => p.level === 'error').map(p => (p.index >= 0 ? `Ligne ${p.index + 1} : ${p.message}` : p.message))
  if (errors.length) return { ok: false, errors }
  return { ok: true, value: rules.map(r => ({ from: normalizePath(r.from), to: normalizeTarget(r.to) })) }
}

/** Texte lisible (le JSON brut n'a aucun sens pour Monica). */
export function describeMenu(value: string | null | undefined): string {
  let items: NavItem[] = []
  try { const d = JSON.parse(value ?? ''); if (Array.isArray(d)) items = d } catch { /* menu d'origine */ }
  if (!items.length) items = DEFAULT_NAV
  return [...items].sort((a, b) => a.position - b.position).map(i => {
    const head = `${i.position}. ${i.label}${i.visible ? '' : ' (masqué)'}${i.isCta ? ' [bouton]' : ''}${i.href ? ` → ${i.href}` : ''}`
    const kids = (i.dropdownItems ?? []).map(k => `     – ${k.label}${k.visible ? '' : ' (masqué)'} → ${k.href ?? ''}`)
    return [head, ...kids].join('\n')
  }).join('\n')
}
export function describeRedirects(value: string | null | undefined): string {
  const rules = parseRedirects(value)
  return rules.length ? rules.map(r => `${r.from} → ${r.to}`).join('\n') : '(aucune redirection)'
}
const describe = (id: StructureId, v: string | null | undefined) => (id === 'menu' ? describeMenu(v) : describeRedirects(v))

type Row = { page: string; block_key: string; value: string | null }

/** Propositions de menu / redirections à relire, comparées à ce qui est en ligne. */
export function buildStructureReviewItems(rows: Row[]): ReviewItem[] {
  const items: ReviewItem[] = []
  for (const id of Object.keys(STRUCTURES) as StructureId[]) {
    const s = STRUCTURES[id]
    const draft = rows.find(r => r.page === draftPage(s.page) && r.block_key === s.key)
    if (!draft || draft.value == null) continue
    const live = rows.find(r => r.page === s.page && r.block_key === s.key)?.value
    const before = describe(id, live), after = describe(id, draft.value)
    if (before === after) continue
    items.push({ kind: 'structure', page: id, pageLabel: 'Structure du site', key: id, label: s.label, current: before, proposed: after })
  }
  return items
}

export async function readStructures(db: SupabaseClient): Promise<Row[] | null> {
  const pages = Object.values(STRUCTURES).flatMap(s => [s.page, draftPage(s.page)])
  const { data, error } = await db.from('site_content').select('page, block_key, value').in('page', pages)
  return error ? null : ((data ?? []) as Row[]).filter(r => Object.values(STRUCTURES).some(s => s.key === r.block_key))
}

export async function getStructuresForAgent(db: SupabaseClient) {
  const rows = await readStructures(db)
  if (!rows) return { ok: false as const, status: 500, error: 'Lecture impossible' }
  const get = (id: StructureId, draft: boolean) => rows.find(r => r.page === (draft ? draftPage(STRUCTURES[id].page) : STRUCTURES[id].page) && r.block_key === STRUCTURES[id].key)?.value ?? null
  let menu: unknown = DEFAULT_NAV
  try { const d = JSON.parse(get('menu', false) ?? ''); if (Array.isArray(d) && d.length) menu = d } catch { /* menu d'origine */ }
  return {
    ok: true as const,
    value: {
      menu, menuPending: get('menu', true) ? JSON.parse(get('menu', true)!) : null,
      redirects: parseRedirects(get('redirects', false)), redirectsPending: get('redirects', true) ? parseRedirects(get('redirects', true)) : null,
      note: 'Proposer avec propose_menu / propose_redirects : la liste COMPLÈTE remplace l’actuelle, partir de ce qui est ci-dessus. Rien n’est en ligne avant le clic « Publier » de Monica.',
    },
  }
}

export async function proposeStructure(db: SupabaseClient, id: StructureId, input: unknown) {
  const v = id === 'menu' ? validateMenu(input) : validateRedirects(input)
  if (!v.ok) return { ok: false as const, status: 400, error: `Demande refusée — ${v.errors.join(' ')}` }
  const s = STRUCTURES[id]
  const { error } = await db.from('site_content').upsert({ page: draftPage(s.page), block_key: s.key, value: JSON.stringify(v.value) }, { onConflict: 'page,block_key' })
  if (error) return { ok: false as const, status: 500, error: 'Écriture impossible' }
  return { ok: true as const, value: { target: id, count: v.value.length, next: `${s.label} : proposition enregistrée. Rien ne change sur le site tant que Monica n’a pas cliqué sur « Publier » dans l’admin (Connexions → propositions à relire).` } }
}

/** Publie (recopie le brouillon en ligne) ou rejette. Réservé à l'admin. */
export async function decideStructure(db: SupabaseClient, ids: StructureId[], action: 'publish' | 'discard') {
  for (const id of ids) {
    const s = STRUCTURES[id]
    if (action === 'publish') {
      const { data, error } = await db.from('site_content').select('value').eq('page', draftPage(s.page)).eq('block_key', s.key).maybeSingle()
      if (error) return { ok: false as const, status: 500, error: 'Lecture impossible' }
      const value = (data as { value: string | null } | null)?.value
      if (value == null) continue
      // Le brouillon est revalidé : on ne publie jamais une valeur qui ne passerait plus les contrôles.
      let parsed: unknown
      try { parsed = JSON.parse(value) } catch { return { ok: false as const, status: 400, error: `${s.label} : brouillon illisible, rejetez-le.` } }
      const check = id === 'menu' ? validateMenu(parsed) : validateRedirects(parsed)
      if (!check.ok) return { ok: false as const, status: 400, error: `${s.label} : ${check.errors.join(' ')}` }
      const up = await db.from('site_content').upsert({ page: s.page, block_key: s.key, value: JSON.stringify(check.value) }, { onConflict: 'page,block_key' })
      if (up.error) return { ok: false as const, status: 500, error: 'Publication impossible' }
    }
    await db.from('site_content').delete().eq('page', draftPage(s.page)).eq('block_key', s.key)
  }
  return { ok: true as const, value: { count: ids.length } }
}
