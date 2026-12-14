// Searchable Analytics (visiteurs humains et trafic venant des IA) : script sans cookie, sans donnée personnelle.
// Le jeton du site n'est pas un secret : il apparaît dans le code envoyé aux visiteurs. Réglage CMS :
// Paramètres → Mesure d'audience → « Searchable Analytics — jeton du site ». Vide = script non chargé.

export const SEARCHABLE_SCRIPT_URL = 'https://tracker.searchableanalytics.com/s.js'

/** Jeton d'origine : utilisé tant que le réglage n'a jamais été enregistré ; un champ vidé dans l'admin désactive le script. */
export const DEFAULT_SEARCHABLE_TOKEN = 'pst_409db3f65dbbc9df758b38d1'

const TOKEN_RE = /^pst_[a-z0-9]{10,64}$/i

/** Jeton valide, ou '' : on ne charge jamais un script avec une valeur douteuse. */
export function cleanSearchableToken(value: string | null | undefined): string {
  const v = (value ?? '').trim()
  return TOKEN_RE.test(v) ? v : ''
}

/** Nom de domaine déclaré à Searchable, déduit de l'adresse du site (jamais écrit en dur). */
export function searchableDomain(siteUrl: string): string {
  try { return new URL(siteUrl).hostname.replace(/^www\./, '') } catch { return '' }
}
