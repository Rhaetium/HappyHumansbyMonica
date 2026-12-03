import { describe, it, expect } from 'vitest'
import { isWideLogo, readImageSize, WIDE_LOGO_RATIO, WIDE_LOGO_SETTINGS } from '@/lib/logo-shape'

describe('isWideLogo', () => {
  it('« HAPPY HUMANS » sur une ligne (9,3 fois plus large que haut) est large', () => {
    expect(isWideLogo({ width: 1835, height: 223 })).toBe(true)
  })

  it('un logo carré ou presque ne l’est pas : il garde son découpage', () => {
    expect(isWideLogo({ width: 500, height: 500 })).toBe(false)
    expect(isWideLogo({ width: 640, height: 450 })).toBe(false)
  })

  it('le seuil est inclus', () => {
    expect(isWideLogo({ width: WIDE_LOGO_RATIO * 100, height: 100 })).toBe(true)
    expect(isWideLogo({ width: WIDE_LOGO_RATIO * 100 - 1, height: 100 })).toBe(false)
  })

  it('dimensions inconnues ou absurdes : on ne change rien', () => {
    expect(isWideLogo(null)).toBe(false)
    expect(isWideLogo(undefined)).toBe(false)
    expect(isWideLogo({ width: 0, height: 0 })).toBe(false)
    expect(isWideLogo({ width: 500, height: 0 })).toBe(false)
  })
})

describe('readImageSize', () => {
  it('ne plante jamais : fichier illisible ou environnement sans image → null', async () => {
    const file = new File(['pas une image'], 'logo.png', { type: 'image/png' })
    await expect(readImageSize(file, 50)).resolves.toBeNull()
  })

  it('ne bloque pas l’envoi du logo si le navigateur ne répond jamais : délai maximum', async () => {
    const started = Date.now()
    await readImageSize(new File(['x'], 'logo.png', { type: 'image/png' }), 80)
    expect(Date.now() - started).toBeLessThan(1000)
  })
})

describe('réglages posés avec un logo large', () => {
  it('sans découpe, et sans répéter le nom du site à côté du logo', () => {
    expect(WIDE_LOGO_SETTINGS).toEqual({ logo_shape: 'square', logo_show_name: 'false' })
  })
})

