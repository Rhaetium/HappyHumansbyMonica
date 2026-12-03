import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { renderToString } from 'react-dom/server'
import SiteLogo, { DEFAULT_LOGO, DEFAULT_LOGO_LIGHT, resolveLogo } from '@/components/SiteLogo'

const root = path.resolve(__dirname, '../..')
const png = (file: string) => {
  const b = fs.readFileSync(path.join(root, 'public', file))
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25], bytes: b.length, signature: b.subarray(1, 4).toString() }
}

describe('fichiers du logo de la charte', () => {
  for (const file of ['logo-happy-humans.png', 'logo-happy-humans-clair.png']) {
    it(`${file} : PNG transparent, large, léger`, () => {
      const p = png(file)
      expect(p.signature).toBe('PNG')
      expect(p.colorType).toBe(6) // RGBA : un fond blanc opaque dessinerait un rectangle sur le pied de page vert
      expect(p.width / p.height).toBeGreaterThan(5) // logo sur une seule ligne
      expect(p.width).toBeGreaterThanOrEqual(800) // net sur écran Retina
      expect(p.bytes).toBeLessThan(250_000)
    })
  }

  it('les deux fichiers ont les mêmes dimensions (même cadrage dans l’en-tête et le pied de page)', () => {
    const a = png('logo-happy-humans.png'), b = png('logo-happy-humans-clair.png')
    expect([a.width, a.height]).toEqual([b.width, b.height])
  })
})

describe('resolveLogo', () => {
  it('sans logo envoyé : le logo de la charte, sans découpe et sans le nom (il le contient)', () => {
    expect(resolveLogo({})).toMatchObject({ url: DEFAULT_LOGO, shape: 'square', showName: false, isDefault: true })
  })

  it('sur fond sombre : la version claire', () => {
    expect(resolveLogo({}, { onDark: true }).url).toBe(DEFAULT_LOGO_LIGHT)
  })

  it('un logo envoyé dans le CMS passe avant, avec sa forme', () => {
    const l = resolveLogo({ logo_url: 'https://cdn.test/logo.png', logo_shape: 'square' })
    expect(l).toMatchObject({ url: 'https://cdn.test/logo.png', shape: 'square', isDefault: false })
  })
})

describe('SiteLogo', () => {
  const style = (html: string) => html.match(/style="([^"]*)"/)?.[1] ?? ''

  const cls = (html: string) => html.match(/class="([^"]*)"/)?.[1] ?? ''

  it('le logo de la charte (très large) dispose de plus de place : 5,5 fois sa hauteur, sans dépasser 62 % de l’écran', () => {
    const html = renderToString(<SiteLogo url={DEFAULT_LOGO} size={52} shape="square" />)
    expect(style(html)).toContain('--hh-logo-max:286px')
    expect(style(html)).toContain('height:52px')
    expect(cls(html)).toContain('max-w-[min(var(--hh-logo-max),62vw)]')
  })

  it('la version claire a la même règle, à sa propre taille', () => {
    expect(style(renderToString(<SiteLogo url={DEFAULT_LOGO_LIGHT} size={48} shape="square" />))).toContain('--hh-logo-max:264px')
  })

  it('dans l’en-tête, le logo de la charte rétrécit avec la largeur de l’écran pour laisser la place au menu (1024–1280 px)', () => {
    const html = renderToString(<SiteLogo url={DEFAULT_LOGO} size={52} shape="square" withNav />)
    expect(cls(html)).toContain('lg:max-w-[clamp(118px,calc(100vw-990px),var(--hh-logo-max))]')
  })

  it('hors en-tête (pied de page), pas de règle liée au menu', () => {
    expect(cls(renderToString(<SiteLogo url={DEFAULT_LOGO_LIGHT} size={48} shape="square" />))).not.toContain('lg:max-w')
  })

  it('un logo large envoyé dans le CMS (« sans découpe ») est traité comme celui de la charte : même place, même adaptation au menu', () => {
    const html = renderToString(<SiteLogo url="https://cdn.test/mon-logo.png" size={52} shape="square" withNav />)
    expect(style(html)).toContain('--hh-logo-max:286px')
    expect(cls(html)).toContain('max-w-[min(var(--hh-logo-max),62vw)]')
    expect(cls(html)).toContain('lg:max-w-[clamp(118px,calc(100vw-990px),var(--hh-logo-max))]')
  })

  it('« cercle » et « arrondi » : l’image reste découpée au carré, sans règle de largeur', () => {
    for (const shape of ['circle', 'rounded'] as const) {
      const html = renderToString(<SiteLogo url="https://cdn.test/rond.png" size={52} shape={shape} withNav />)
      expect(style(html)).toContain('width:52px')
      expect(style(html)).not.toContain('--hh-logo-max')
      expect(cls(html)).not.toContain('max-w-')
    }
  })

  it('sans adresse : le logo dessiné d’origine, pas d’image cassée', () => {
    expect(renderToString(<SiteLogo size={52} />)).not.toContain('<img')
  })

  it('forme « cercle » : l’image est découpée au carré', () => {
    const s = style(renderToString(<SiteLogo url="https://cdn.test/rond.png" size={40} shape="circle" />))
    expect(s).toContain('border-radius:50%')
    expect(s).toContain('width:40px')
  })
})
