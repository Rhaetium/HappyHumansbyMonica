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
      { key: 'blocs', label: 'Sections', type: 'sections' },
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
  it('exclut le texte riche, les sections et les listes', () => {
    expect(writableFields(config).coaching.map(f => f.key)).toEqual(['seo_title', 'hero_image', 'style'])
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
