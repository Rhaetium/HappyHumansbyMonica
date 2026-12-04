import { describe, it, expect } from 'vitest'
import { buildReviewItems } from '@/lib/agent-review'
import type { AgentPagesConfig } from '@/lib/agent-api'

const config: AgentPagesConfig = {
  coaching: { label: 'Coaching', sections: [{ key: 'seo_title', label: 'Titre Google', type: 'text' }, { key: 'body', label: 'Texte', type: 'richtext' }] },
}
const defaults = { coaching: { seo_title: 'Titre par défaut' } }

describe('propositions à relire', () => {
  it('compare au texte en ligne, sinon au texte par défaut', () => {
    const a = buildReviewItems(config, [{ page: 'coaching', block_key: 'seo_title', value: 'En ligne' }], [{ page: 'draft:coaching', block_key: 'seo_title', value: 'Proposé' }], defaults)
    expect(a).toEqual([{ page: 'coaching', pageLabel: 'Coaching', key: 'seo_title', label: 'Titre Google', current: 'En ligne', proposed: 'Proposé' }])
    const b = buildReviewItems(config, [], [{ page: 'draft:coaching', block_key: 'seo_title', value: 'Proposé' }], defaults)
    expect(b[0].current).toBe('Titre par défaut')
  })
  it('ignore un brouillon identique au texte actuel et les champs non modifiables par un agent', () => {
    expect(buildReviewItems(config, [], [{ page: 'draft:coaching', block_key: 'seo_title', value: 'Titre par défaut' }], defaults)).toEqual([])
    expect(buildReviewItems(config, [], [{ page: 'draft:coaching', block_key: 'body', value: 'x' }], defaults)).toEqual([])
    expect(buildReviewItems(config, [], [{ page: 'draft:inconnue', block_key: 'a', value: 'x' }], defaults)).toEqual([])
  })
})

import { buildSettingReviewItems } from '@/lib/agent-review'
describe('réglages à relire', () => {
  const defs = [{ key: 'theme_accent', label: 'Couleur accent', group_name: 'theme' }, { key: 'ui_button', label: 'Forme des boutons', group_name: 'theme' }]
  it('liste les réglages en attente qui diffèrent de la valeur actuelle', () => {
    const items = buildSettingReviewItems(defs, { theme_accent: '#c9a96e', pending_theme_accent: '#ff0000', ui_button: 'pill', pending_ui_button: 'pill' }, 'pending_')
    expect(items).toEqual([{ kind: 'setting', page: 'theme_accent', pageLabel: 'Look du site', key: 'theme_accent', label: 'Couleur accent', current: '#c9a96e', proposed: '#ff0000' }])
  })
})

describe('relecture des listes et des sections', () => {
  const cfg: AgentPagesConfig = { coaching: { label: 'Coaching', sections: [{ key: 'coaching_programs', label: 'Programmes', type: 'list' }, { key: 'sections_layout', label: 'Sections', type: 'sections' }] } }
  it('affiche une liste proposée en texte lisible plutôt qu\'en JSON', () => {
    const items = buildReviewItems(cfg, [], [{ page: 'draft:coaching', block_key: 'coaching_programs', value: JSON.stringify([{ label: 'Séance découverte', desc: 'Faire connaissance' }]) }], { coaching: {} })
    expect(items).toHaveLength(1)
    expect(items[0].proposed).toContain('Programme 1 — Séance découverte')
    expect(items[0].proposed).not.toContain('{')
  })
  it('ignore un brouillon de liste qui rend la même chose que l\'en ligne', () => {
    const json = JSON.stringify([{ label: 'A', desc: 'b' }])
    expect(buildReviewItems(cfg, [{ page: 'coaching', block_key: 'coaching_programs', value: json }], [{ page: 'draft:coaching', block_key: 'coaching_programs', value: json }], { coaching: {} })).toEqual([])
  })
  it('décrit l\'ordre des sections et celles qui sont masquées', () => {
    const items = buildReviewItems(cfg, [], [{ page: 'draft:coaching', block_key: 'sections_layout', value: JSON.stringify({ order: [], hidden: ['temoignages'] }) }], { coaching: {} })
    expect(items).toHaveLength(1)
    expect(items[0].proposed).toContain('Masquées')
  })
})
