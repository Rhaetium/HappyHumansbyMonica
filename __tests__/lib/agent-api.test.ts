import { describe, it, expect } from 'vitest'
import {
  AGENT_LIMITS, bearerToken, generateAgentToken, hashAgentToken, tokenMatchesHash, validateAgentWrite, writableFields,
  type AgentPagesConfig,
} from '@/lib/agent-api'

const config: AgentPagesConfig = {
  coaching: {
    label: 'Coaching',
    sections: [
      { key: 'seo_title', label: 'Titre Google', type: 'text' },
      { key: 'hero_image', label: 'Photo', type: 'image' },
      { key: 'style', label: 'Style', type: 'select', options: ['a', 'b'] },
      { key: 'body', label: 'Texte riche', type: 'richtext' },
      { key: 'sections_layout', label: 'Sections', type: 'sections' },
      { key: 'coaching_programs', label: 'Programmes', type: 'list' },
    ],
  },
}

describe('jeton agent', () => {
  it('est aléatoire, préfixé, et seule son empreinte permet de le vérifier', () => {
    const a = generateAgentToken(), b = generateAgentToken()
    expect(a).not.toBe(b)
    expect(a.startsWith('hhag_')).toBe(true)
    expect(a.length).toBeGreaterThan(40)
    expect(tokenMatchesHash(a, hashAgentToken(a))).toBe(true)
    expect(tokenMatchesHash(b, hashAgentToken(a))).toBe(false)
    expect(tokenMatchesHash(a, null)).toBe(false)
    expect(tokenMatchesHash(a, 'pas-une-empreinte')).toBe(false)
    expect(hashAgentToken(a)).not.toContain(a)
  })
  it('lit l\'en-tête Authorization', () => {
    const t = generateAgentToken()
    expect(bearerToken(`Bearer ${t}`)).toBe(t)
    expect(bearerToken(`bearer ${t}`)).toBe(t)
    expect(bearerToken('Bearer autre_chose')).toBeNull()
    expect(bearerToken(null)).toBeNull()
    expect(bearerToken(`Basic ${t}`)).toBeNull()
  })
})

describe('champs modifiables par un agent', () => {
  it('exclut le texte riche mais accepte les listes et la disposition des sections', () => {
    expect(writableFields(config).coaching.map(f => f.key)).toEqual(['seo_title', 'hero_image', 'style', 'sections_layout', 'coaching_programs'])
  })
})

describe('validateAgentWrite', () => {
  it('accepte des champs valides', () => {
    const r = validateAgentWrite(config, { page: 'coaching', fields: { seo_title: '  Coaching  ', hero_image: 'https://exemple.fr/a.webp', style: 'a' } })
    expect(r).toEqual({ ok: true, page: 'coaching', values: { seo_title: 'Coaching', hero_image: 'https://exemple.fr/a.webp', style: 'a' } })
  })
  it('refuse page ou champ inconnu, champ réservé, mauvais type', () => {
    expect(validateAgentWrite(config, { page: 'nope', fields: { x: 'y' } }).ok).toBe(false)
    expect(validateAgentWrite(config, { page: 'coaching', fields: { secret_x: 'y' } }).ok).toBe(false)
    expect(validateAgentWrite(config, { page: 'coaching', fields: { body: '<p>x</p>' } }).ok).toBe(false)
    expect(validateAgentWrite(config, { page: 'coaching', fields: { seo_title: 3 } }).ok).toBe(false)
    expect(validateAgentWrite(config, { page: 'coaching', fields: {} }).ok).toBe(false)
    expect(validateAgentWrite(config, { page: 'coaching', fields: ['a'] }).ok).toBe(false)
    expect(validateAgentWrite(config, null).ok).toBe(false)
  })
  it('refuse une image dangereuse ou un choix non proposé, et limite la taille', () => {
    for (const bad of ['javascript:alert(1)', 'http://x.fr/a.png', '//evil.fr/a.png', 'data:image/png;base64,AAA']) {
      expect(validateAgentWrite(config, { page: 'coaching', fields: { hero_image: bad } }).ok).toBe(false)
    }
    expect(validateAgentWrite(config, { page: 'coaching', fields: { hero_image: '/images/a.webp' } }).ok).toBe(true)
    expect(validateAgentWrite(config, { page: 'coaching', fields: { style: 'z' } }).ok).toBe(false)
    expect(validateAgentWrite(config, { page: 'coaching', fields: { seo_title: 'a'.repeat(AGENT_LIMITS.valueMax + 1) } }).ok).toBe(false)
  })
  it('retire les caractères de contrôle', () => {
    const r = validateAgentWrite(config, { page: 'coaching', fields: { seo_title: 'a\u0000b\u0007c' } })
    expect(r.ok && r.values.seo_title).toBe('abc')
  })
})

import { agentSettingDefs, validateAgentSettings, type AgentSettingDef } from '@/lib/agent-api'
describe('réglages proposés par un agent', () => {
  const catalog: AgentSettingDef[] = [
    { key: 'theme_accent', label: 'Accent', group_name: 'theme', type: 'text', value: '' },
    { key: 'theme_preset', label: 'Thème', group_name: 'theme', type: 'text', value: 'forest' },
    { key: 'ui_button', label: 'Boutons', group_name: 'theme', type: 'select', value: 'pill', options: ['pill', 'square'] },
    { key: 'logo_url', label: 'Logo', group_name: 'branding', type: 'image', value: '' },
    { key: 'page_home_indexable', label: 'Accueil indexé', group_name: 'visibility', type: 'text', value: 'true' },
    { key: 'admin_email', label: 'E-mail admin', group_name: 'emails', type: 'text', value: '' },
    { key: 'secret_x', label: 'Secret', group_name: 'theme', type: 'text', value: '' },
  ]
  it('exclut les groupes sensibles et les secrets', () => {
    expect(agentSettingDefs(catalog).map(d => d.key)).not.toContain('admin_email')
    expect(agentSettingDefs(catalog).map(d => d.key)).not.toContain('secret_x')
  })
  it('accepte des valeurs valables', () => {
    const r = validateAgentSettings(catalog, { settings: { theme_accent: '#C9A96E', ui_button: 'square', logo_url: '/logo.png', page_home_indexable: 'false', theme_preset: 'forest' } }, ['forest'])
    expect(r.ok).toBe(true)
  })
  it('refuse les couleurs piégées, les choix hors liste, les images dangereuses, les réglages sensibles', () => {
    for (const settings of [
      { theme_accent: 'red; } body { display:none' },
      { theme_accent: 'url(http://x)' },
      { ui_button: 'round' },
      { logo_url: 'javascript:alert(1)' },
      { admin_email: 'pirate@x.fr' },
      { secret_x: 'a' },
      { theme_preset: 'inconnu' },
    ]) expect(validateAgentSettings(catalog, { settings }, ['forest']).ok, JSON.stringify(settings)).toBe(false)
  })
})

describe('listes et sections (Supabase reste la source de vérité)', () => {
  const write = (fields: Record<string, unknown>) => validateAgentWrite(config, { page: 'coaching', fields })
  it('relit une liste envoyée en tableau ou en JSON et ne garde que les champs déclarés', () => {
    const items = [{ label: ' Séance découverte ', desc: 'Une heure pour faire connaissance' }]
    const a = write({ coaching_programs: items })
    const b = write({ coaching_programs: JSON.stringify(items) })
    expect(a.ok && b.ok).toBe(true)
    if (a.ok && b.ok) {
      expect(a.values.coaching_programs).toBe(b.values.coaching_programs)
      const saved = JSON.parse(a.values.coaching_programs)
      expect(saved).toHaveLength(1)
      expect(saved[0].label).toBe('Séance découverte')
    }
  })
  it('refuse un champ inconnu, une liste inconnue, un JSON invalide et trop d\'éléments', () => {
    expect(write({ coaching_programs: [{ label: 'a', script: '<script>' }] }).ok).toBe(false)
    expect(write({ coaching_programs: '{pas du json' }).ok).toBe(false)
    expect(write({ coaching_programs: { label: 'a' } }).ok).toBe(false)
    expect(write({ coaching_programs: Array.from({ length: AGENT_LIMITS.listItems + 1 }, () => ({ label: 'a' })) }).ok).toBe(false)
  })
  it('refuse un lien de bouton dangereux et accepte les liens sûrs', () => {
    const entreprises: AgentPagesConfig = { entreprises: { label: 'Entreprises', sections: [{ key: 'entreprises_pricing', label: 'Tarifs', type: 'list' }] } }
    const tryHref = (href: string) => validateAgentWrite(entreprises, { page: 'entreprises', fields: { entreprises_pricing: [{ title: 'Pack', href }] } }).ok
    expect(tryHref('javascript:alert(1)')).toBe(false)
    expect(tryHref('//autre-site.com')).toBe(false)
    expect(tryHref('/booking')).toBe(true)
    expect(tryHref('https://exemple.fr/x')).toBe(true)
    expect(tryHref('calendly')).toBe(true)
  })
  it('valide la disposition des sections : sections connues seulement, ordre d\'origine = valeur vide', () => {
    expect(write({ sections_layout: { order: ['inconnue'], hidden: [] } }).ok).toBe(false)
    expect(write({ sections_layout: { order: ['hero', 'cta'], hidden: [] } })).toMatchObject({ ok: true, values: { sections_layout: '' } })
    expect(write({ sections_layout: '' })).toMatchObject({ ok: true, values: { sections_layout: '' } })
  })
  it('ne masque jamais le bandeau d\'ouverture ni l\'appel à l\'action final', () => {
    const r = write({ sections_layout: { order: [], hidden: ['hero', 'cta'] } })
    expect(r).toMatchObject({ ok: true, values: { sections_layout: '' } })
  })
})
