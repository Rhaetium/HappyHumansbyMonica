import { describe, it, expect } from 'vitest'
import { cleanHomeSlug, readVitrine, vitrineRedirect } from '@/lib/vitrine'

const on = readVitrine({ vitrine_mode: 'true', vitrine_home: 'conference', vitrine_keep: '/contact' })

describe('mode vitrine', () => {
  it('coupé par défaut : rien ne bouge', () => {
    const off = readVitrine({})
    expect(off.on).toBe(false)
    expect(vitrineRedirect('/coaching', off)).toBeNull()
  })
  it('activé : les pages non gardées renvoient vers l’accueil', () => {
    expect(vitrineRedirect('/coaching', on)).toBe('/')
    expect(vitrineRedirect('/a-propos', on)).toBe('/')
    expect(vitrineRedirect('/Blog/', on)).toBe('/')
  })
  it('restent visibles : accueil, pages libres, pages gardées, obligations légales', () => {
    for (const p of ['/', '/p/monica', '/p/happiness-design', '/contact', '/mentions-legales', '/politique-confidentialite', '/merci']) {
      expect(vitrineRedirect(p, on), p).toBeNull()
    }
  })
  it('jamais touchés : technique, admin, fichiers', () => {
    for (const p of ['/api/cms/content', '/cms-admin', '/sitemap.xml', '/robots.txt', '/images/landing/cactus-force.webp', '/auth/x']) {
      expect(vitrineRedirect(p, on), p).toBeNull()
    }
  })
  it('pages gardées : liste séparée par des virgules ; vide = aucune', () => {
    const v = readVitrine({ vitrine_mode: 'true', vitrine_keep: '/contact, /blog' })
    expect(vitrineRedirect('/blog/mon-article', v)).toBeNull()
    expect(vitrineRedirect('/contact', readVitrine({ vitrine_mode: 'true', vitrine_keep: '' }))).toBe('/')
    expect(readVitrine({ vitrine_mode: 'true' }).keep).toEqual(['/contact'])
  })
  it('adresse de la page d’accueil nettoyée', () => {
    expect(cleanHomeSlug('/p/conference')).toBe('conference')
    expect(cleanHomeSlug('https://happyhumans.fr/p/monica/')).toBe('monica')
    expect(cleanHomeSlug(' Conference ')).toBe('conference')
  })
})
