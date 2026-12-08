import { describe, it, expect } from 'vitest'
import { parseLinkCardLines, parseStepLines, parseTimelineLines } from '@/lib/block-options'
import { blankBlock, parseBlocks, serializeBlocks } from '@/lib/custom-sections'
import { pageFromTemplate } from '@/lib/page-templates'
import { LANDING_TEMPLATES } from '@/lib/page-templates-landing'

describe('blocs landing', () => {
  it('étapes : phases avec « # », numérotation continue', () => {
    const g = parseStepLines('# Phase 1\nA | texte a\nB\n# Phase 2\nC | texte c\n# Vide')
    expect(g.map(x => x.heading)).toEqual(['Phase 1', 'Phase 2'])
    expect(g[1].steps[0]).toEqual({ n: 3, title: 'C', text: 'texte c' })
  })
  it('étapes sans phase', () => {
    expect(parseStepLines('A | a\nB | b')[0].steps.map(s => s.n)).toEqual([1, 2])
  })
  it('frise : date | texte', () => {
    expect(parseTimelineLines('2020 | Timișoara\n\n2025')).toEqual([{ when: '2020', text: 'Timișoara' }, { when: '2025', text: '' }])
  })
  it('cartes-liens : une carte sans lien sûr n’est pas affichée', () => {
    const c = parseLinkCardLines('Particulier | HD | texte | /p/happiness-design\nX | Y | Z | javascript:alert(1)\nA | B | C')
    expect(c).toHaveLength(1)
    expect(c[0].href).toBe('/p/happiness-design')
  })
  it('les nouveaux blocs survivent à l’enregistrement', () => {
    const types = ['ouverture', 'bandeau', 'etapes', 'frise', 'offre', 'liens'] as const
    const blocks = types.map(t => blankBlock(t))
    expect(parseBlocks(serializeBlocks(blocks)).map(b => b.type)).toEqual([...types])
  })
  it('les modèles landing commencent par une ouverture et ne contiennent aucun montant', () => {
    for (const t of LANDING_TEMPLATES) {
      const page = pageFromTemplate([], t.id)
      expect(page.blocks[0].type, t.id).toBe('ouverture')
      expect(page.published).toBe(false)
    }
    expect(JSON.stringify(LANDING_TEMPLATES)).not.toMatch(/\d\s?€/)
  })
})
