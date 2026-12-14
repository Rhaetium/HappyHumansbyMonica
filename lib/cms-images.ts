/**
 * Toutes les images des pages, regroupées par page, pour l'onglet « 🖼️ Images ».
 * La liste vient de PAGES_CONFIG (champs de type « image ») : une image ajoutée à une page apparaît
 * toute seule dans l'onglet. Fichier SANS dépendance (ni React ni Next), testé.
 */

import { resolvePack } from './theme-packs'

type PageCfg = {
  label: string
  emoji: string
  sections: { key: string; label: string; type: string }[]
}

export type ImageField = { key: string; label: string }
export type ImagePageGroup = { page: string; label: string; emoji: string; fields: ImageField[] }

/** Les pages qui ont au moins une image, avec leurs champs image, dans l'ordre de l'admin. */
export function imageFieldsByPage(config: Record<string, PageCfg>): ImagePageGroup[] {
  return Object.entries(config)
    .map(([page, cfg]) => ({
      page,
      label: cfg.label,
      emoji: cfg.emoji,
      fields: cfg.sections.filter(s => s.type === 'image').map(s => ({ key: s.key, label: s.label })),
    }))
    .filter(g => g.fields.length > 0)
}

/** « Outil 3 — Image (vide = illustration du pack) » → « Outil 3 — Image » : l'aide entre parenthèses est retirée. */
export function shortImageLabel(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '').trim() || label
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Recherche sans accents ni casse, sur le nom de la page et celui de l'image. Vide = tout. */
export function imageMatches(pageLabel: string, fieldLabel: string, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const hay = fold(`${pageLabel} ${fieldLabel}`)
  return words.every(w => hay.includes(w))
}

/**
 * Image d'origine d'un champ quand la valeur par défaut de la page est vide : les 7 outils de Happiness Design
 * retombent sur l'illustration du pack actif (outil_3_image → 3ᵉ illustration, outil_7_image_2 → seconde image de l'outil 7).
 */
export function packFallback(page: string, key: string, packId?: string): string {
  if (page !== 'happiness-design') return ''
  const m = /^outil_(\d)_image(_2)?$/.exec(key)
  if (!m) return ''
  return resolvePack(packId).slots.outils[Number(m[1]) - 1]?.[m[2] ? 1 : 0] ?? ''
}