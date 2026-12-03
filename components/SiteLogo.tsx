'use client'
import { useState } from 'react'
import LogoSVG from '@/components/LogoSVG'

export type LogoShape = 'circle' | 'rounded' | 'square'

/** Hauteur maximale du logo dans l'en-tête fixe (au-delà, il recouvrirait le haut des pages). */
export const HEADER_LOGO_MAX = 64

/** Taille saisie dans le CMS → nombre utilisable (valeur par défaut si vide ou invalide, bornée à `max`). */
export function logoPx(raw: string | undefined, fallback: number, max = HEADER_LOGO_MAX): number {
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= 0) return fallback
  return Math.min(Math.max(Math.round(n), 16), max)
}

export function logoShape(raw: string | undefined): LogoShape {
  return raw === 'rounded' || raw === 'square' ? raw : 'circle'
}

/** Logo de la charte graphique (« HAPPY HUMANS »), affiché tant qu'aucun logo n'est envoyé dans le CMS. */
export const DEFAULT_LOGO = '/logo-happy-humans.png'
/** Même logo en crème, pour le pied de page (fond vert foncé). */
export const DEFAULT_LOGO_LIGHT = '/logo-happy-humans-clair.png'

/**
 * Logo à afficher d'après les réglages du CMS : le logo envoyé par Monica (avec ses réglages de forme, de taille
 * et d'affichage du nom), sinon le logo de la charte, toujours sans découpe et sans le nom (il le contient déjà).
 */
export function resolveLogo(
  s: Record<string, string | undefined>,
  opts: { sizeKey?: string; fallbackSize?: number; maxSize?: number; onDark?: boolean } = {},
): { url: string; shape: LogoShape; size: number; showName: boolean; isDefault: boolean } {
  // fond sombre (pied de page) : logo du pied de page s'il existe, sinon le logo de l'en-tête, sinon celui de la charte
  const custom = (opts.onDark && s.logo_footer_url) || s.logo_url || ''
  const size = logoPx(s[opts.sizeKey ?? 'logo_size'], opts.fallbackSize ?? 52, opts.maxSize)
  if (custom) return { url: custom, shape: logoShape(s.logo_shape), size, showName: s.logo_show_name !== 'false', isDefault: false }
  return { url: opts.onDark ? DEFAULT_LOGO_LIGHT : DEFAULT_LOGO, shape: 'square', size, showName: false, isDefault: true }
}

const RADIUS: Record<LogoShape, string> = { circle: '50%', rounded: '12px', square: '0' }

/**
 * Un logo « sans découpe » est souvent très large (« HAPPY HUMANS » sur une seule ligne, comme celui de la charte) :
 * on lui laisse plus de place qu'à un logo carré, que ce soit le logo de la charte ou un logo envoyé dans le CMS.
 */
/** Largeur maximale, en multiples de la hauteur : 5,5 garde les petits visages des deux « A » lisibles. */
const WORDMARK_MAX_RATIO = 5.5

/**
 * Largeur d'un logo « sans découpe » :
 *  - jamais plus de 62 % de l'écran (sur mobile, il ne doit pas pousser le bouton du menu hors de l'en-tête) ;
 *  - dans l'en-tête, dès que le menu complet s'affiche (≥ 1024 px), la place qui reste après le menu :
 *    100vw − 990 px (mesuré avec les 7 liens et le bouton « Réserver »), entre 118 px et la largeur maximale.
 *    Avant : à 1024–1280 px le logo touchait « Coaching » et le menu passait sur plusieurs lignes.
 * Les classes sont écrites en entier pour que Tailwind les détecte.
 */
const WORDMARK_WIDTH_CLASS = 'max-w-[min(var(--hh-logo-max),62vw)]'
const WORDMARK_WIDTH_CLASS_WITH_NAV = 'lg:max-w-[clamp(118px,calc(100vw-990px),var(--hh-logo-max))]'

/**
 * Logo du site : l'image téléversée dans le CMS (Paramètres → Logo & Identité), sinon le logo d'origine.
 * Formes « cercle » et « arrondi » : l'image est découpée au carré. « Sans découpe » : l'image garde ses
 * proportions (utile pour un logo large).
 */
export default function SiteLogo({
  url,
  size = 44,
  shape = 'circle',
  alt = '',
  className = '',
  withNav = false,
}: {
  url?: string
  size?: number
  shape?: LogoShape
  alt?: string
  className?: string
  /** Logo placé à côté du menu (en-tête) : le logo de la charte rétrécit entre 1024 et 1280 px pour laisser la place au menu. */
  withNav?: boolean
}) {
  // adresse dont le chargement a échoué : on revient alors au logo d'origine (sans effet, sans état à réinitialiser)
  const [failedUrl, setFailedUrl] = useState<string | undefined>()

  if (!url || failedUrl === url) return <LogoSVG size={size} className={className} />

  const wordmark = shape === 'square'
  const classes = wordmark ? `${className} ${WORDMARK_WIDTH_CLASS}${withNav ? ` ${WORDMARK_WIDTH_CLASS_WITH_NAV}` : ''}`.trim() : className

  const style: React.CSSProperties =
    shape === 'square'
      ? wordmark
        ? ({ height: size, width: 'auto', objectFit: 'contain', '--hh-logo-max': `${Math.round(size * WORDMARK_MAX_RATIO)}px` } as React.CSSProperties)
        : { height: size, width: 'auto', maxWidth: size * 4, objectFit: 'contain' }
      : { height: size, width: size, borderRadius: RADIUS[shape], objectFit: 'cover' }

  return (
    <img src={url} alt={alt} style={style} className={classes} onError={() => setFailedUrl(url)} />
  )
}
