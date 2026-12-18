// Mode vitrine : le site n'affiche plus que quelques pages (les pages libres et celles choisies dans l'admin) ;
// toutes les autres renvoient TEMPORAIREMENT (307) vers l'accueil. Rien n'est supprimé : en coupant le mode
// (admin → Paramètres → Mode vitrine), le site redevient exactement celui d'avant.
//
// Réglages (cms_settings_kv) : vitrine_mode ('true' | 'false'), vitrine_home (adresse de la page libre affichée à
// l'accueil, ex. « conference »), vitrine_keep (autres adresses gardées visibles, séparées par des virgules).
// Logique pure, testée dans __tests__/lib/vitrine.test.ts.

import { normalizePath } from './redirects'

export const VITRINE_KEYS = ['vitrine_mode', 'vitrine_home', 'vitrine_keep'] as const
export const VITRINE_KEEP_DEFAULT = '/contact'

export type VitrineSettings = { on: boolean; home: string; keep: string[] }

/** Toujours visibles en mode vitrine : obligations légales, page de remerciement des formulaires, maintenance. */
const ALWAYS_VISIBLE = ['/', '/mentions-legales', '/politique-confidentialite', '/merci', '/maintenance']
/** Jamais concernées : technique, admin, fichiers de référencement, pages libres. */
const NEVER_TOUCHED_PREFIXES = ['/api', '/_next', '/cms-admin', '/admin', '/auth', '/p']
const NEVER_TOUCHED_FILES = ['/sitemap.xml', '/robots.txt', '/llms.txt']

/** « Conférence 7 outils » ou « /p/conference » → « conference » (adresse d'une page libre). */
export function cleanHomeSlug(raw: string | undefined): string {
  return (raw ?? '').trim().toLowerCase().replace(/^https?:\/\/[^/]+/, '').replace(/^\/?(p\/)?/, '').replace(/\/+$/, '')
    .replace(/[^a-z0-9-]/g, '')
}

export function readVitrine(kv: Record<string, string | undefined>): VitrineSettings {
  const keepRaw = kv.vitrine_keep === undefined ? VITRINE_KEEP_DEFAULT : kv.vitrine_keep
  const keep = keepRaw.split(/[,\n]/).map(s => s.trim()).filter(Boolean).map(normalizePath)
  return { on: (kv.vitrine_mode ?? '').trim() === 'true', home: cleanHomeSlug(kv.vitrine_home), keep }
}

function matches(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`)
}

/** Adresse vers laquelle renvoyer un visiteur, ou null si la page reste visible. */
export function vitrineRedirect(pathname: string, v: VitrineSettings): string | null {
  if (!v.on) return null
  const path = normalizePath(pathname)
  if (path.includes('.') || NEVER_TOUCHED_FILES.includes(path)) return null
  if (NEVER_TOUCHED_PREFIXES.some(p => matches(path, p))) return null
  if (ALWAYS_VISIBLE.includes(path)) return null
  if (v.keep.some(k => matches(path, k))) return null
  return '/'
}
