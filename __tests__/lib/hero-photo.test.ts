import { describe, expect, it } from 'vitest'
import { heroPhotoStyle, heroOpacityKey, HERO_PHOTO_KEYS } from '@/lib/hero-photo'

describe('heroPhotoStyle', () => {
  it('rien à changer sans réglage', () => {
    expect(heroPhotoStyle({}, 'home')).toBeUndefined()
  })
  it('applique le réglage général', () => {
    expect(heroPhotoStyle({ photo_hero_opacity: '0.5' }, 'home')).toEqual({ opacity: 0.5 })
  })
  it('le réglage de la page l\'emporte, vide = général', () => {
    const s = { photo_hero_opacity: '0.5', [heroOpacityKey('faq')]: '0.8', [heroOpacityKey('home')]: '' }
    expect(heroPhotoStyle(s, 'faq')?.opacity).toBe(0.8)
    expect(heroPhotoStyle(s, 'home')?.opacity).toBe(0.5)
  })
  it('flou et cadrage', () => {
    const st = heroPhotoStyle({ photo_hero_blur: '4', photo_hero_position: 'top' }, 'home')
    expect(st).toMatchObject({ filter: 'blur(4px)', objectPosition: 'center top' })
  })
  it('ignore les valeurs absurdes', () => {
    expect(heroPhotoStyle({ photo_hero_opacity: 'abc', photo_hero_blur: '999', photo_hero_position: 'x' }, 'home')).toBeUndefined()
  })
  it('chaque page a sa clé exposée au site public', () => {
    expect(HERO_PHOTO_KEYS).toContain('photo_hero_opacity_home')
  })
})
