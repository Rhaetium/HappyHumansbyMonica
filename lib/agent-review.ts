// « Propositions à relire » : brouillons en attente, avec le texte actuel à côté, pour publier ou rejeter en un clic.
// Logique pure (testée) ; la lecture en base est dans /api/cms/agent-drafts.
import { writableFields, type AgentPagesConfig } from '@/lib/agent-api'

export type ReviewItem = {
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
