// API « agent » : permet à un outil externe (Searchable, un assistant IA…) de PROPOSER des modifications de texte
// pour le SEO / GEO, sans mot de passe CMS. Règles de sécurité (voir docs/CMS_ARCHITECTURE.md) :
//  • jeton long aléatoire, créé dans l'admin ; seule son empreinte (SHA-256) est conservée, il n'est montré qu'une fois ;
//  • l'agent n'écrit QUE dans le brouillon : rien n'est publié sans que Monica clique sur « Publier » ;
//  • champs texte / image / choix uniquement (pas de HTML libre, de sections ni de listes) ;
//  • aucune clé, aucun réglage, aucun secret n'est accessible.
// Logique pure (sans réseau ni base) : testée dans __tests__/lib/agent-api.test.ts.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export const AGENT_TOKEN_PREFIX = 'hhag_'
export const AGENT_TOKEN_KV_KEY = 'secret_agent_token_hash'
export const AGENT_TOKEN_DATE_KV_KEY = 'agent_token_created_at'

export const AGENT_LIMITS = { fieldsPerCall: 40, valueMax: 5000, imageMax: 600 } as const

/** Types de champs que l'agent a le droit de modifier. */
export const AGENT_WRITABLE_TYPES = ['text', 'textarea', 'image', 'select'] as const

export function generateAgentToken(): string {
  return AGENT_TOKEN_PREFIX + randomBytes(32).toString('base64url')
}

export function hashAgentToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function bearerToken(header: string | null | undefined): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(header ?? '')
  return m && m[1].startsWith(AGENT_TOKEN_PREFIX) && m[1].length <= 200 ? m[1] : null
}

/** Compare le jeton reçu à l'empreinte enregistrée, en temps constant. */
export function tokenMatchesHash(token: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !/^[0-9a-f]{64}$/.test(storedHash)) return false
  const a = Buffer.from(hashAgentToken(token), 'hex')
  const b = Buffer.from(storedHash, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

export type AgentField = { key: string; label: string; type: string; options?: string[] }
export type AgentPagesConfig = Record<string, { label: string; sections: AgentField[] }>

/** Champs modifiables par page (sans les types réservés à l'admin). */
export function writableFields(config: AgentPagesConfig): Record<string, AgentField[]> {
  const out: Record<string, AgentField[]> = {}
  for (const [page, def] of Object.entries(config)) {
    const fields = def.sections.filter(s => (AGENT_WRITABLE_TYPES as readonly string[]).includes(s.type))
    if (fields.length) out[page] = fields
  }
  return out
}

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

function safeImage(v: string): boolean {
  return v === '' || v.startsWith('/') && !v.startsWith('//') || /^https:\/\/[^\s<>"']+$/.test(v)
}

export type AgentWriteResult =
  | { ok: true; page: string; values: Record<string, string> }
  | { ok: false; errors: string[] }

/** Valide une demande { page, fields: { clé: valeur } } contre les champs que l'admin expose. */
export function validateAgentWrite(config: AgentPagesConfig, body: unknown): AgentWriteResult {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const page = typeof b.page === 'string' ? b.page : ''
  const allowed = writableFields(config)[page]
  if (!allowed) return { ok: false, errors: [`Page inconnue ou non modifiable : « ${page} ».`] }
  const fields = b.fields && typeof b.fields === 'object' && !Array.isArray(b.fields) ? (b.fields as Record<string, unknown>) : null
  if (!fields) return { ok: false, errors: ['« fields » doit être un objet { clé: valeur }.'] }
  const entries = Object.entries(fields)
  if (entries.length === 0) return { ok: false, errors: ['Aucun champ à modifier.'] }
  if (entries.length > AGENT_LIMITS.fieldsPerCall) return { ok: false, errors: [`${AGENT_LIMITS.fieldsPerCall} champs maximum par appel.`] }

  const errors: string[] = []
  const values: Record<string, string> = {}
  for (const [key, raw] of entries) {
    const def = allowed.find(f => f.key === key)
    if (!def) { errors.push(`Champ inconnu pour la page « ${page} » : « ${key} ».`); continue }
    if (typeof raw !== 'string') { errors.push(`« ${key} » : une chaîne de texte est attendue.`); continue }
    const v = raw.replace(CONTROL_CHARS, '').trim()
    if (def.type === 'image') {
      if (v.length > AGENT_LIMITS.imageMax || !safeImage(v)) errors.push(`« ${key} » : adresse d'image invalide (https:// ou chemin du site).`)
    } else if (v.length > AGENT_LIMITS.valueMax) {
      errors.push(`« ${key} » : ${AGENT_LIMITS.valueMax} caractères maximum.`)
    } else if (def.type === 'select' && def.options && !def.options.includes(v)) {
      errors.push(`« ${key} » : valeur non proposée (${def.options.join(', ')}).`)
    }
    values[key] = v
  }
  return errors.length ? { ok: false, errors } : { ok: true, page, values }
}
