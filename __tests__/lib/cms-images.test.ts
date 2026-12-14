import { describe, it, expect } from 'vitest'
import { PAGES_CONFIG } from '@/components/cms/admin/config'
import { imageFieldsByPage, imageMatches, packFallback, shortImageLabel } from '@/lib/cms-images'

describe('cms-images', () => {
  it('liste les champs image de chaque page, et seulement eux', () => {
    const groups = imageFieldsByPage({
      a: { label: 'A', emoji: '🅰️', sections: [{ key: 'x', label: 'X', type: 'text' }, { key: 'img', label: 'Image', type: 'image' }] },
      b: { label: 'B', emoji: '🅱️', sections: [{ key: 'y', label: 'Y', type: 'text' }] },
    })
    expect(groups).toEqual([{ page: 'a', label: 'A', emoji: '🅰️', fields: [{ key: 'img', label: 'Image' }] }])
  })
  it('couvre chaque image déclarée dans PAGES_CONFIG', () => {
    const declared = Object.values(PAGES_CONFIG).flatMap(c => c.sections.filter(s => s.type === 'image')).length
    const listed = imageFieldsByPage(PAGES_CONFIG).reduce((n, g) => n + g.fields.length, 0)
    expect(listed).toBe(declared)
    expect(listed).toBeGreaterThan(20)
  })
  it('retire l’aide entre parenthèses du libellé', () => {
    expect(shortImageLabel('Outil 3 — Image (vide = illustration du pack)')).toBe('Outil 3 — Image')
    expect(shortImageLabel('Photo')).toBe('Photo')
  })
  it('cherche sans accents ni casse, mots dans le désordre', () => {
    expect(imageMatches('Happiness Design', 'Bandeau d’ouverture — Photo de fond', 'BANDEAU happiness')).toBe(true)
    expect(imageMatches('Coaching', 'Outil 3 — Image', 'outil 4')).toBe(false)
    expect(imageMatches('Accueil', 'Image', '')).toBe(true)
  })
})

describe('packFallback', () => {
  it('rend l’illustration du pack pour les 7 outils, la seconde image pour l’outil 7', () => {
    expect(packFallback('happiness-design', 'outil_3_image')).toContain('outil-3')
    expect(packFallback('happiness-design', 'outil_7_image')).toContain('outil-7-v1')
    expect(packFallback('happiness-design', 'outil_7_image_2')).toContain('outil-7-v2')
  })
  it('rend vide pour tout autre champ ou une autre page', () => {
    expect(packFallback('happiness-design', 'hero_image')).toBe('')
    expect(packFallback('coaching', 'outil_3_image')).toBe('')
    expect(packFallback('happiness-design', 'outil_3_image_2')).toBe('')
  })
})

