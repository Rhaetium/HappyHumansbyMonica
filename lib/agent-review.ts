// « Propositions à relire » : brouillons en attente, avec le texte actuel à côté, pour publier ou rejeter en un clic.
// Logique pure (testée) ; la lecture en base est dans /api/cms/agent-drafts.
import { writableFields, type AgentPagesConfig } from '@/lib/agent-api'
import { LIST_DEFS, listItemName, readList } from '@/lib/cms-lists'
import { PAGE_SECTIONS, resolveSections } from '@/lib/cms-sections'

export type ReviewItem = {
  /** 'text' : texte d'une page (brouillon) ; 'setting' : réglage du site (look, logos, visibilité…) en attente */
  kind?: 'text' | 'setting' | 'structure'
  page: string
  pageLabel: string
  key: string
  label: string
  /** Ce que voit le visiteur aujourd'hui : valeur enregistrée, sinon texte par défaut du site */
  current: string
  proposed: string
}

type Row = { page: string; block_key: string; value: string | null }

/** Liste ou disposition de sections : rendues en texte lisible (le JSON brut n'a aucun sens pour Monica). */
function describeStructured(type: string, page: string, key: string, value: string, base: Record<string, string>): string {
  const content = { ...base, [key]: value }
  if (type === 'list' && LIST_DEFS[key]) {
    const def = LIST_DEFS[key]
    const items = readList(content, key)
    if (items.length === 0) return '(liste vide)'
    return items.map((item, i) => {
      const detail = def.fields.filter(f => f.key !== def.titleKey && (item[f.key] ?? '').trim()).map(f => `${f.label} : ${item[f.key].replace(/\s+/g, ' ').trim()}`)
      return [`${i + 1}. ${listItemName(def, item, i)}`, ...detail.map(d => `   ${d}`)].join('\n')
    }).join('\n')
  }
  if (type === 'sections' && PAGE_SECTIONS[page]) {
    const defs = PAGE_SECTIONS[page]
    const shown = resolveSections(defs, value || undefined)
    const label = (id: string) => defs.find(d => d.id === id)?.label ?? id
    const hidden = defs.filter(d => !shown.includes(d.id)).map(d => label(d.id))
    return [...shown.map((id, i) => `${i + 1}. ${label(id)}`), ...(hidden.length ? [`Masquées : ${hidden.join(', ')}`] : [])].join('\n')
  }
  return value
}

export function buildReviewItems(
  config: AgentPagesConfig,
  published: Row[],
  drafts: Row[],
  defaults: Record<string, Record<string, string>>,
): ReviewItem[] {
  const fieldsByPage = writableFields(config)
  const items: ReviewItem[] = []
  for (const d of drafts) {
    const page = d.page.replace(/^draft:/, '')
    const field = fieldsByPage[page]?.find(f => f.key === d.block_key)
    if (!field) continue
    const pub = published.find(r => r.page === page && r.block_key === d.block_key)?.value
    const current = (pub ?? defaults[page]?.[d.block_key] ?? '') as string
    const proposed = d.value ?? ''
    if (proposed === current) continue // brouillon identique à l'en ligne : rien à relire
    if (field.type === 'list' || field.type === 'sections') {
      // Le contenu en ligne = défauts de la page + valeurs publiées (anciens champs numérotés compris).
      const base: Record<string, string> = { ...(defaults[page] ?? {}) }
      for (const r of published) if (r.page === page && typeof r.value === 'string') base[r.block_key] = r.value
      const before = describeStructured(field.type, page, d.block_key, current, base)
      const after = describeStructured(field.type, page, d.block_key, proposed, base)
      if (before === after) continue // même rendu : rien à relire
      items.push({ page, pageLabel: config[page].label, key: d.block_key, label: field.label, current: before, proposed: after })
      continue
    }
    items.push({ page, pageLabel: config[page].label, key: d.block_key, label: field.label, current, proposed })
  }
  return items.sort((a, b) => a.pageLabel.localeCompare(b.pageLabel, 'fr') || a.label.localeCompare(b.label, 'fr'))
}

type SettingDef = { key: string; label: string; group_name: string }
const GROUP_LABELS: Record<string, string> = {
  theme: 'Look du site', branding: 'Logo et identité', seo: 'Référencement', visibility: 'Visibilité des pages',
  geo: 'Référencement IA (GEO)', 'ai-robots': 'Robots IA', footer: 'Pied de page', social: 'Réseaux sociaux', emails: 'E-mails automatiques',
}

/** Réglages proposés (clés pending_*) comparés à la valeur actuelle. */
export function buildSettingReviewItems(defs: SettingDef[], kv: Record<string, string>, pendingPrefix: string): ReviewItem[] {
  const items: ReviewItem[] = []
  for (const d of defs) {
    const proposed = kv[pendingPrefix + d.key]
    if (proposed === undefined) continue
    const current = kv[d.key] ?? ''
    if (proposed === current) continue
    items.push({ kind: 'setting', page: d.key, pageLabel: GROUP_LABELS[d.group_name] ?? d.group_name, key: d.key, label: d.label, current, proposed })
  }
  return items
}
