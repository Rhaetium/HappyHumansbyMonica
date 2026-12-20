import { describe, expect, it } from 'vitest'
import { buildAgentPage } from '@/lib/agent-pages'
import { blankPage } from '@/lib/custom-pages'

describe('pages libres créées par l’agent', () => {
  it('crée toujours une page hors ligne, avec une adresse déduite du titre', () => {
    const r = buildAgentPage([], { title: 'Nos ateliers 2026', intro: 'Une accroche', published: true })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.page.published).toBe(false)
      expect(r.page.slug).toBe('nos-ateliers-2026')
    }
  })
  it('évite une adresse déjà prise', () => {
    const taken = { ...blankPage([]), slug: 'ateliers' }
    const r = buildAgentPage([taken], { title: 'Ateliers', slug: 'ateliers' })
    expect(r.ok && r.page.slug).toBe('ateliers-2')
  })
  it('refuse un titre absent, une adresse invalide, trop de texte et un bloc inconnu', () => {
    for (const args of [{}, { title: 'x', slug: 'Pas Valide' }, { title: 'x'.repeat(121) }, { title: 'x', seoTitle: 'y'.repeat(71) }, { title: 'x', blocks: [{ type: 'script' }] }]) {
      expect(buildAgentPage([], args).ok).toBe(false)
    }
  })
  it('limite le nombre de pages', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...blankPage([]), slug: `p-${i}` }))
    expect(buildAgentPage(many, { title: 'De trop' }).ok).toBe(false)
  })
})
