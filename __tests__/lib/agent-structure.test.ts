import { describe, expect, it } from 'vitest'
import { buildStructureReviewItems, describeMenu, validateMenu, validateRedirects } from '@/lib/agent-structure'

describe('menu proposé par l’agent', () => {
  it('accepte un menu valide et renumérote', () => {
    const r = validateMenu([{ label: 'Accueil', href: '/' }, { label: 'Offres', dropdownItems: [{ label: 'Coaching', href: '/coaching' }] }])
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value.map(i => i.position)).toEqual([1, 2])
      expect(r.value[1].isDropdown).toBe(true)
      expect(r.value[1].dropdownItems?.[0].href).toBe('/coaching')
    }
  })
  it('refuse les liens dangereux ou absents, trop de liens, un menu tout masqué', () => {
    expect(validateMenu([{ label: 'x', href: 'javascript:alert(1)' }]).ok).toBe(false)
    expect(validateMenu([{ label: 'x', href: '//evil.com' }]).ok).toBe(false)
    expect(validateMenu([{ label: 'x' }]).ok).toBe(false)
    expect(validateMenu([]).ok).toBe(false)
    expect(validateMenu(Array.from({ length: 13 }, (_, i) => ({ label: `L${i}`, href: '/' }))).ok).toBe(false)
    expect(validateMenu([{ label: 'x', href: '/', visible: false }]).ok).toBe(false)
  })
})

describe('redirections proposées par l’agent', () => {
  it('normalise les adresses', () => {
    const r = validateRedirects([{ from: '/Ancienne/', to: '/nouvelle' }])
    expect(r.ok && r.value).toEqual([{ from: '/ancienne', to: '/nouvelle' }])
  })
  it('refuse boucle, adresse réservée, accueil et http', () => {
    expect(validateRedirects([{ from: '/a', to: '/b' }, { from: '/b', to: '/a' }]).ok).toBe(false)
    expect(validateRedirects([{ from: '/cms-admin', to: '/x' }]).ok).toBe(false)
    expect(validateRedirects([{ from: '/', to: '/x' }]).ok).toBe(false)
    expect(validateRedirects([{ from: '/a', to: 'http://x.fr' }]).ok).toBe(false)
    expect(validateRedirects('nope').ok).toBe(false)
  })
})

describe('propositions à relire', () => {
  it('montre avant / après lisibles, et rien si identique', () => {
    const draft = JSON.stringify([{ id: '1', label: 'Accueil', href: '/', visible: true, position: 1 }])
    const items = buildStructureReviewItems([{ page: 'draft:navigation', block_key: 'nav_items', value: draft }])
    expect(items).toHaveLength(1)
    expect(items[0].kind).toBe('structure')
    expect(items[0].proposed).toContain('1. Accueil → /')
    expect(items[0].current).toContain('Coaching') // menu d'origine
    expect(buildStructureReviewItems([{ page: 'draft:settings', block_key: 'redirects', value: '[]' }])).toHaveLength(0)
  })
  it('décrit un menu masqué et un sous-menu', () => {
    const txt = describeMenu(JSON.stringify([{ id: 'a', label: 'Offres', visible: false, position: 1, dropdownItems: [{ id: 'b', label: 'Coaching', href: '/coaching', visible: true, position: 1 }] }]))
    expect(txt).toContain('(masqué)')
    expect(txt).toContain('– Coaching → /coaching')
  })
})
