import { describe, it, expect } from 'vitest'
import { safeEditorHref, buildTableHtml, buildButtonHtml } from '@/components/RichEditor'
import { sanitizeHtml } from '@/lib/sanitize-html'

describe('éditeur riche : aides pures', () => {
  it('refuse les adresses dangereuses', () => {
    expect(safeEditorHref('javascript:alert(1)')).toBe('')
    expect(safeEditorHref('/contact')).toBe('/contact')
    expect(safeEditorHref('exemple.fr')).toBe('https://exemple.fr')
    expect(safeEditorHref('')).toBe('')
  })
  it('borne le tableau', () => {
    expect(buildTableHtml(99, 99).match(/<tr>/g)?.length).toBe(12)
    expect(buildTableHtml(2, 2)).toContain('<th>Titre</th><th>Titre</th>')
  })
  it('crée un bouton seulement avec une adresse valide', () => {
    expect(buildButtonHtml('Go', 'javascript:x')).toBe('')
    expect(buildButtonHtml('<b>Go', '/contact')).toContain('href="/contact"')
  })
  it('le nettoyage public garde tableau, séparateur et alignement', () => {
    const out = sanitizeHtml(buildTableHtml(2, 2) + '<hr><p style="text-align:center">x</p>')
    expect(out).toContain('<table>')
    expect(out).toContain('<hr>')
    expect(out).toContain('text-align')
  })
})
