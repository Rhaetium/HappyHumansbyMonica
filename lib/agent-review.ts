// « Propositions à relire » : brouillons en attente, avec le texte actuel à côté, pour publier ou rejeter en un clic.
// Logique pure (testée) ; la lecture en base est dans /api/cms/agent-drafts.
import { writableFields, type AgentPagesConfig } from '@/lib/agent-api'

export type ReviewItem = {
  /** 'text' : texte d'une page (brouillon) ; 'setting' : réglage du site (look, logos, visibilité…) en attente */
  kind?: 'text' | 'setting'
  page: string
  pageLabel: string
  key: string
  label: string
  /** Ce que voit le visiteur aujourd'hui : valeur enregistrée, sinon texte par défaut du site */
  current: string
  proposed: string
}

type Row = { page: string; block_key: string; value: string | null }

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
