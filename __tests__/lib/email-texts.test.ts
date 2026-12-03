import { describe, it, expect } from 'vitest'
import {
  EMAIL_TEXT_DEFAULTS, emailPalette, emailText, emailTextKey, fillText, type EmailTextId,
} from '@/lib/email-texts'
import { bookingConfirmationHtml, contactConfirmationHtml, newsletterWelcomeHtml } from '@/lib/send-email'
import { SETTINGS_CATALOG } from '@/lib/settings-catalog'
import { agentSettingDefs, validateAgentSettings, type AgentSettingDef } from '@/lib/agent-api'

describe('textes des e-mails', () => {
  it('le texte du CMS remplace le défaut, un texte vide revient au défaut', () => {
    expect(emailText('booking_title')).toBe(EMAIL_TEXT_DEFAULTS.booking_title)
    expect(emailText('booking_title', { email_text_booking_title: 'Bien reçu !' })).toBe('Bien reçu !')
    expect(emailText('booking_title', { email_text_booking_title: '   ' })).toBe(EMAIL_TEXT_DEFAULTS.booking_title)
  })
  it('remplace {name} etc. et laisse intacts les marqueurs inconnus', () => {
    expect(fillText('Merci {name} — {autre}', { name: 'Léa' })).toBe('Merci Léa — {autre}')
  })
  it('chaque texte est un réglage du CMS (admin Paramètres → Emails automatiques)', () => {
    const keys = new Set(SETTINGS_CATALOG.map(s => s.key))
    for (const id of Object.keys(EMAIL_TEXT_DEFAULTS) as EmailTextId[]) expect(keys, id).toContain(emailTextKey(id))
  })
})

describe('gabarits d\'e-mails', () => {
  it('utilisent les textes du CMS et les couleurs du thème', () => {
    const kv = { email_text_booking_title: 'Titre perso', theme_primary: '#112233', email_text_signature: '— Moi' }
    const html = bookingConfirmationHtml({ name: 'Léa', date: '2027-01-05', time: '10:00', slot_type: 'discovery' }, kv)
    expect(html).toContain('Titre perso')
    expect(html).toContain('#112233')
    expect(html).toContain('— Moi')
    expect(html).toContain('<strong>2027-01-05</strong>')
    expect(html).toContain(EMAIL_TEXT_DEFAULTS.booking_type_discovery)
  })
  it('échappent le HTML saisi par les visiteurs ET par le CMS', () => {
    const html = contactConfirmationHtml('<img src=x onerror=alert(1)>', { email_text_contact_title: '<script>alert(1)</script>' })
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;script&gt;')
  })
  it('la newsletter de bienvenue parle de Happy Humans (plus de « slow travel »)', () => {
    const html = newsletterWelcomeHtml()
    expect(html).not.toMatch(/slow travel|voyage|aventure/i)
    expect(html).toContain('Happy Humans')
    expect(html).toContain(EMAIL_TEXT_DEFAULTS.newsletter_button)
  })
  it('une couleur du thème qui n\'est pas en hexadécimal est remplacée par celle du thème par défaut', () => {
    expect(emailPalette({ theme_primary: 'rgb(1,2,3)' }).primary).toMatch(/^#[0-9a-f]{6}$/i)
  })
})

describe('e-mails et API agent', () => {
  const catalog = SETTINGS_CATALOG as unknown as AgentSettingDef[]
  it('l\'agent peut proposer les TEXTES des e-mails, jamais les adresses', () => {
    const keys = agentSettingDefs(catalog).map(d => d.key)
    expect(keys).toContain('email_text_newsletter_body_1')
    expect(keys).not.toContain('email_newsletter_from')
    expect(keys).not.toContain('email_subject_admin_notice')
    expect(validateAgentSettings(catalog, { settings: { email_text_booking_title: 'Merci !' } }).ok).toBe(true)
    expect(validateAgentSettings(catalog, { settings: { email_newsletter_from: 'x <x@y.fr>' } }).ok).toBe(false)
  })
})
