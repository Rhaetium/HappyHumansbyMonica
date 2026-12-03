import type { CSSProperties } from 'react'

/** Pages dont la photo de bandeau a un réglage de visibilité propre (clé = `page` passée à EditableImage). */
export const HERO_PHOTO_PAGES: { key: string; label: string }[] = [
  { key: 'home', label: 'Accueil' },
  { key: 'a-propos', label: 'À propos' },
  { key: 'coaching', label: 'Coaching' },
  { key: 'entreprises', label: 'Entreprises' },
  { key: 'sparring-partner', label: 'Sparring partner' },
  { key: 'happiness-design', label: 'Happiness Design' },
  { key: 'relations', label: 'Relations' },
  { key: 'faq', label: 'FAQ' },
  { key: 'contact', label: 'Contact' },
  { key: 'blog', label: 'Blog' },
]

export const HERO_OPACITY_OPTIONS = ['0.2', '0.35', '0.5', '0.65', '0.8', '1']
export const HERO_OPACITY_LABELS = ['Discrète (ancien réglage)', 'Légère', 'Marquée (recommandé)', 'Forte', 'Très forte (texte moins lisible)', 'Pleine (photo sans transparence)']
export const HERO_BLUR_OPTIONS = ['0', '2', '4', '8']
export const HERO_BLUR_LABELS = ['Nette', 'Très léger flou', 'Léger flou', 'Flou marqué']
export const HERO_POSITION_OPTIONS = ['center', 'top', 'bottom']
export const HERO_POSITION_LABELS = ['Centrée', 'Plutôt le haut de la photo', 'Plutôt le bas de la photo']

export const HERO_STYLE_OPTIONS = ['light', 'dark']
export const HERO_STYLE_LABELS = ['Blanc — texte sombre', 'Sombre — texte clair']
/** Halo blanc derrière le texte des bandeaux blancs : 0 = aucun (photo entière) à 1 = très marqué. Curseur de l'admin. */
export const HERO_VEIL_DEFAULT = '0.55'
export const heroVeilValue = (v: string | undefined): string => {
  const n = v === undefined || v === '' ? NaN : Number(v)
  return Number.isFinite(n) ? String(Math.min(1, Math.max(0, Math.round(n * 100) / 100))) : HERO_VEIL_DEFAULT
}

export const heroOpacityKey = (page: string) => `photo_hero_opacity_${page}`

/** Tous les réglages de photo de fond (affichés par un panneau dédié, pas dans la liste générale). */
export const HERO_PHOTO_KEYS = ['hero_style', 'hero_veil', 'photo_hero_opacity', 'photo_hero_blur', 'photo_hero_position', ...HERO_PHOTO_PAGES.map(p => heroOpacityKey(p.key))]

const num = (v: string | undefined): number | null => {
  if (v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Style de la photo de fond d'un bandeau : le réglage de la page l'emporte sur le réglage général. Undefined = rien à changer. */
export function heroPhotoStyle(settings: Record<string, string | undefined>, page: string): CSSProperties | undefined {
  const o = num(settings[heroOpacityKey(page)]) ?? num(settings.photo_hero_opacity)
  const blur = num(settings.photo_hero_blur)
  const pos = settings.photo_hero_position
  const style: CSSProperties = {}
  if (o !== null && o >= 0.1 && o <= 1) style.opacity = o
  if (blur !== null && blur > 0 && blur <= 20) {
    style.filter = `blur(${blur}px)`
    style.transform = 'scale(1.06)' // masque les bords flous
  }
  if (pos === 'top' || pos === 'bottom') style.objectPosition = `center ${pos}`
  return Object.keys(style).length ? style : undefined
}
