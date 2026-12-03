/**
 * Textes et couleurs des e-mails automatiques — réglés dans le CMS (⚙️ Paramètres → 📧 Emails automatiques).
 *
 * Le code ne garde que la mise en page et des valeurs par défaut ; un texte enregistré dans le CMS (clé `email_text_<id>`)
 * le remplace. `{name}`, `{date}`, `{time}` et `{site}` sont remplacés par les valeurs du visiteur ; tout est échappé
 * (voir `esc` dans lib/send-email.ts) avant d'entrer dans le HTML. Les couleurs viennent du thème du site.
 * Sans dépendance React/Next : testé seul (__tests__/lib/email-texts.test.ts).
 */
import { hexToRgb, resolveTheme } from '@/lib/themes'

export const EMAIL_TEXT_DEFAULTS = {
  brand: 'Happy Humans',
  signature: '— Monica Schneider, Happy Humans',
  booking_title: 'Votre demande a bien été reçue.',
  booking_intro: 'Merci {name} — Monica a bien reçu votre demande de séance.',
  booking_date: 'Créneau demandé : {date} à {time}.',
  booking_followup: 'Elle vous confirmera sous 48h à cette adresse.',
  booking_box_title: 'Séance demandée',
  booking_type_discovery: 'Séance découverte — Gratuite — 1h',
  booking_type_coaching: 'Séance coaching — 1h',
  contact_title: 'Votre message est bien arrivé.',
  contact_intro: 'Merci {name} — je réponds personnellement sous 48h.',
  contact_button: 'Réserver une séance →',
  newsletter_subject: 'Bienvenue chez Happy Humans',
  newsletter_title: 'Happy Humans',
  newsletter_tagline: 'Coaching & transformation avec Monica Schneider',
  newsletter_greeting: 'Bienvenue chez Happy Humans',
  newsletter_body_1: 'Merci de vous être inscrit(e). Vous recevrez de temps en temps des idées et des ressources autour du coaching, du leadership et de l’épanouissement au travail.',
  newsletter_body_2: 'En attendant, retrouvez les derniers articles sur le blog :',
  newsletter_button: 'Lire le blog',
  newsletter_footer: 'Vous recevez cet e-mail car vous vous êtes inscrit(e) sur {site}. Conformément au RGPD, vos données ne servent qu’à l’envoi de cette newsletter.',
  newsletter_unsubscribe: 'Se désabonner',
} as const

export type EmailTextId = keyof typeof EMAIL_TEXT_DEFAULTS
export const EMAIL_TEXT_PREFIX = 'email_text_'
export const emailTextKey = (id: EmailTextId) => `${EMAIL_TEXT_PREFIX}${id}`

/** Libellé de chaque texte dans l'admin. */
export const EMAIL_TEXT_LABELS: Record<EmailTextId, string> = {
  brand: 'Email — Nom affiché en haut des messages',
  signature: 'Email — Signature',
  booking_title: 'Email réservation — Titre',
  booking_intro: 'Email réservation — Introduction ({name} = nom du visiteur)',
  booking_date: 'Email réservation — Ligne du créneau ({date}, {time})',
  booking_followup: 'Email réservation — Phrase de suite',
  booking_box_title: 'Email réservation — Titre de l’encadré',
  booking_type_discovery: 'Email réservation — Libellé séance découverte',
  booking_type_coaching: 'Email réservation — Libellé séance coaching',
  contact_title: 'Email contact — Titre',
  contact_intro: 'Email contact — Introduction ({name})',
  contact_button: 'Email contact — Texte du bouton',
  newsletter_subject: 'Newsletter de bienvenue — Objet',
  newsletter_title: 'Newsletter de bienvenue — Titre du bandeau',
  newsletter_tagline: 'Newsletter de bienvenue — Sous-titre du bandeau',
  newsletter_greeting: 'Newsletter de bienvenue — Salutation',
  newsletter_body_1: 'Newsletter de bienvenue — Premier paragraphe',
  newsletter_body_2: 'Newsletter de bienvenue — Second paragraphe',
  newsletter_button: 'Newsletter de bienvenue — Texte du bouton',
  newsletter_footer: 'Newsletter de bienvenue — Mention de bas de message ({site})',
  newsletter_unsubscribe: 'Newsletter de bienvenue — Lien de désabonnement',
}

export type EmailSettings = Record<string, string | undefined>

/** Texte à utiliser : celui du CMS s'il est rempli, sinon le défaut. */
export function emailText(id: EmailTextId, settings: EmailSettings = {}): string {
  const v = (settings[emailTextKey(id)] ?? '').trim()
  return v || EMAIL_TEXT_DEFAULTS[id]
}

/** Remplace {name}, {date}… par des valeurs DÉJÀ échappées (esc) : le gabarit lui-même est échappé par l'appelant. */
export function fillText(template: string, vars: Record<string, string> = {}): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m))
}

export type EmailPalette = { primary: string; dark: string; bg: string; accent: string; text: string }

/** Couleurs du thème du site (les e-mails n'acceptent pas de variables CSS) ; repli sur le thème par défaut si une couleur n'est pas en hexadécimal. */
export function emailPalette(settings: EmailSettings = {}): EmailPalette {
  const t = resolveTheme(settings.theme_preset, {
    primary: settings.theme_primary, dark: settings.theme_dark, accent: settings.theme_accent, bg: settings.theme_bg, text: settings.theme_text,
  }).tokens
  const fallback = resolveTheme(undefined).tokens
  const hex = (v: string, f: string) => (hexToRgb(v) ? v : f)
  return { primary: hex(t.primary, fallback.primary), dark: hex(t.dark, fallback.dark), bg: hex(t.bg, fallback.bg), accent: hex(t.accent, fallback.accent), text: hex(t.text, fallback.text) }
}
