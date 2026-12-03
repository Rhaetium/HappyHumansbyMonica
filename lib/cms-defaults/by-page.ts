// Valeurs par défaut du code, par page de l'admin (clé = clé de PAGES_CONFIG).
// Sert à l'API agent : montrer le texte réellement affiché quand rien n'a encore été enregistré dans le CMS.
import { A_PROPOS_DEFAULTS } from './a-propos'
import { BLOG_DEFAULTS } from './blog'
import { BOOKING_DEFAULTS } from './booking'
import { COACHING_DEFAULTS } from './coaching'
import { COMPTE_DEFAULTS } from './compte'
import { CONTACT_DEFAULTS } from './contact'
import { ENTREPRISES_DEFAULTS } from './entreprises'
import { FAQ_DEFAULTS, FAQ_ITEMS } from './faq'
import { FIL_ARIANE_DEFAULTS } from './fil-ariane'
import { FOOTER_DEFAULTS } from './footer'
import { HAPPINESS_DESIGN_DEFAULTS } from './happiness-design'
import { HOME_DEFAULTS } from './home'
import { MENTIONS_LEGALES_DEFAULTS } from './mentions-legales'
import { MERCI_DEFAULTS } from './merci'
import { POLITIQUE_CONFIDENTIALITE_DEFAULTS } from './politique-confidentialite'
import { RELATIONS_DEFAULTS } from './relations'
import { SITE_DEFAULTS } from './site'
import { SPARRING_PARTNER_DEFAULTS } from './sparring-partner'
import { TEST_ATTACHEMENT_DEFAULTS } from './test-attachement'
import { TEMOIGNAGES_DEFAULTS } from './temoignages'

export const DEFAULTS_BY_PAGE: Record<string, Record<string, string>> = {
  home: HOME_DEFAULTS,
  'a-propos': A_PROPOS_DEFAULTS,
  coaching: COACHING_DEFAULTS,
  entreprises: ENTREPRISES_DEFAULTS,
  'happiness-design': HAPPINESS_DESIGN_DEFAULTS,
  relations: RELATIONS_DEFAULTS,
  booking: BOOKING_DEFAULTS,
  contact: CONTACT_DEFAULTS,
  'fil-ariane': FIL_ARIANE_DEFAULTS as Record<string, string>,
  footer: FOOTER_DEFAULTS,
  'sparring-partner': SPARRING_PARTNER_DEFAULTS,
  faq: { ...FAQ_DEFAULTS, ...FAQ_ITEMS },
  blog: BLOG_DEFAULTS,
  'mentions-legales': MENTIONS_LEGALES_DEFAULTS,
  'politique-confidentialite': POLITIQUE_CONFIDENTIALITE_DEFAULTS,
  site: SITE_DEFAULTS,
  'test-attachement': TEST_ATTACHEMENT_DEFAULTS,
  temoignages: TEMOIGNAGES_DEFAULTS,
  compte: COMPTE_DEFAULTS,
  merci: MERCI_DEFAULTS,
}
