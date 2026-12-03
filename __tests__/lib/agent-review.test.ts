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
