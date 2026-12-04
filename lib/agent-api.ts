// API « agent » : permet à un outil externe (Searchable, un assistant IA…) de PROPOSER des modifications de texte
// pour le SEO / GEO, sans mot de passe CMS. Règles de sécurité (voir docs/CMS_ARCHITECTURE.md) :
//  • jeton long aléatoire, créé dans l'admin ; seule son empreinte (SHA-256) est conservée, il n'est montré qu'une fois ;
//  • l'agent n'écrit QUE dans le brouillon : rien n'est publié sans que Monica clique sur « Publier » ;
//  • champs texte / image / choix uniquement (pas de HTML libre, de sections ni de listes) ;
//  • aucune clé, aucun réglage, aucun secret n'est accessible.
// Logique pure (sans réseau ni base) : testée dans __tests__/lib/agent-api.test.ts.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { LIST_DEFS, clampItems, parseItems, serializeList } from '@/lib/cms-lists'
import { PAGE_SECTIONS, parseLayout, serializeLayout } from '@/lib/cms-sections'
import { safeHref } from '@/lib/safe-href'

export const AGENT_TOKEN_PREFIX = 'hhag_'
export const AGENT_TOKEN_KV_KEY = 'secret_agent_token_hash'
export const AGENT_TOKEN_DATE_KV_KEY = 'agent_token_created_at'

export const AGENT_LIMITS = { fieldsPerCall: 40, valueMax: 5000, imageMax: 600, listItems: 30, listValueMax: 20000 } as const

/**
 * Types de champs que l'agent a le droit de modifier. Les listes (FAQ, programmes, témoignages…) et la disposition
 * des sections sont acceptées : elles sont validées contre le registre du CMS (`LIST_DEFS`, `PAGE_SECTIONS`), donc un
 * agent ne peut ni inventer de champ ni masquer le bandeau d'ouverture ou l'appel à l'action final.
 * Le texte riche (HTML) et les blocs libres restent réservés à l'admin.
 */
export const AGENT_WRITABLE_TYPES = ['text', 'textarea', 'image', 'select', 'list', 'sections'] as const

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

type StructuredResult = { ok: true; value: string } | { ok: false; errors: string[] }

/** Accepte un JSON (texte) ou directement un tableau / objet, comme un client MCP peut l'envoyer. */
function asJson(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw
  const t = raw.trim()
  if (t === '') return ''
  try { return JSON.parse(t) } catch { return undefined }
}

/**
 * Listes et disposition des sections : la valeur est relue puis réécrite par les mêmes fonctions que l'admin
 * (`clampItems`/`serializeList`, `parseLayout`/`serializeLayout`). Seuls les champs déclarés sont conservés.
 */
function validateStructured(page: string, def: AgentField, raw: unknown): StructuredResult {
  const key = def.key
  const parsed = asJson(raw)
  if (parsed === undefined) return { ok: false, errors: [`« ${key} » : JSON invalide.`] }
  if (def.type === 'sections') {
    const defs = PAGE_SECTIONS[page]
    if (!defs) return { ok: false, errors: [`« ${key} » : cette page n'a pas de sections réordonnables.`] }
    if (parsed === '') return { ok: true, value: '' } // retour à l'ordre d'origine
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, errors: [`« ${key} » : attendu { "order": [ids], "hidden": [ids] }.`] }
    const known = new Set(defs.map(d => d.id))
    const o = parsed as { order?: unknown; hidden?: unknown }
    const ids = [...(Array.isArray(o.order) ? o.order : []), ...(Array.isArray(o.hidden) ? o.hidden : [])]
    const unknown = ids.filter(id => typeof id !== 'string' || !known.has(id))
    if (unknown.length) return { ok: false, errors: [`« ${key} » : section inconnue (${unknown.map(String).join(', ')}). Sections valides : ${[...known].join(', ')}.`] }
    return { ok: true, value: serializeLayout(defs, parseLayout(JSON.stringify(parsed))) }
  }
  const listDef = LIST_DEFS[key]
  if (!listDef) return { ok: false, errors: [`« ${key} » : liste inconnue.`] }
  if (!Array.isArray(parsed)) return { ok: false, errors: [`« ${key} » : attendu un tableau d'éléments { ${listDef.fields.map(f => f.key).join(', ')} }.`] }
  if (parsed.length > AGENT_LIMITS.listItems) return { ok: false, errors: [`« ${key} » : ${AGENT_LIMITS.listItems} éléments maximum.`] }
  const items = parseItems(JSON.stringify(parsed)) ?? []
  const allowedKeys = new Set(listDef.fields.map(f => f.key))
  const strays = [...new Set(items.flatMap(i => Object.keys(i)).filter(k => !allowedKeys.has(k)))]
  if (strays.length) return { ok: false, errors: [`« ${key} » : champ(s) inconnu(s) ${strays.join(', ')}. Champs valides : ${[...allowedKeys].join(', ')}.`] }
  const clean = clampItems(items, listDef).map(item => {
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(item)) out[k] = v.replace(CONTROL_CHARS, '').trim()
    return out
  })
  const errors: string[] = []
  clean.forEach((item, i) => listDef.fields.forEach(f => {
    const v = item[f.key] ?? ''
    if (v.length > AGENT_LIMITS.valueMax) errors.push(`« ${key} » élément ${i + 1}, « ${f.key} » : ${AGENT_LIMITS.valueMax} caractères maximum.`)
    // Lien de bouton (« calendly », « /booking », https://…) : jamais d'adresse douteuse, même si la page filtre aussi à l'affichage.
    if (f.noReplace && f.key.endsWith('href') && v !== '' && v !== 'calendly' && safeHref(v, '') !== v) errors.push(`« ${key} » élément ${i + 1}, « ${f.key} » : lien refusé (une page du site, #ancre, https://, mailto: ou tel:).`)
    if (f.type === 'select' && f.options && v !== '' && !f.options.includes(v)) errors.push(`« ${key} » élément ${i + 1}, « ${f.key} » : valeur non proposée (${f.options.join(', ')}).`)
  }))
  const value = serializeList(clean)
  if (value.length > AGENT_LIMITS.listValueMax) errors.push(`« ${key} » : liste trop longue.`)
  return errors.length ? { ok: false, errors } : { ok: true, value }
}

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
    if (def.type === 'list' || def.type === 'sections') {
      const r = validateStructured(page, def, raw)
      if (r.ok) values[key] = r.value; else errors.push(...r.errors)
      continue
    }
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

// ── Réglages (look, visibilité, logos, SEO…) ─────────────────────────────────────────────
// Un agent ne les change pas directement : sa proposition est mise en attente (clé « pending_<réglage> ») et ne
// s'applique que quand Monica clique sur « Publier » dans l'admin. Seuls ces groupes sont accessibles :
// pas les adresses e-mail, la réservation, la mesure d'audience ni les connexions (risque de détournement) ; seuls les
// TEXTES des e-mails automatiques (clés email_text_*) sont accessibles.
export const AGENT_SETTING_GROUPS = ['theme', 'branding', 'seo', 'visibility', 'geo', 'ai-robots', 'footer', 'social'] as const
export const PENDING_SETTING_PREFIX = 'pending_'

export type AgentSettingDef = { key: string; label: string; group_name: string; type: string; value: string; options?: string[] }

export function agentSettingDefs(catalog: readonly AgentSettingDef[]): AgentSettingDef[] {
  return catalog.filter(s => !s.key.startsWith('secret_') && ((AGENT_SETTING_GROUPS as readonly string[]).includes(s.group_name) || s.key.startsWith('email_text_')))
}

const COLOR_KEY = /^theme_(primary|accent|dark|light|bg|bg_card|text)$/
const COLOR_VALUE = /^(#[0-9a-f]{3,8}|(rgb|hsl)a?\([0-9a-z .,%/-]{3,50}\))$/i
const FONT_VALUE = /^[A-Za-z0-9:_ +'-]{0,80}$/

export type AgentSettingsResult = { ok: true; values: Record<string, string> } | { ok: false; errors: string[] }

/** Valide { settings: { clé: valeur } } contre le catalogue : clé connue et autorisée, valeur du bon format. */
export function validateAgentSettings(catalog: readonly AgentSettingDef[], body: unknown, presets: readonly string[] = []): AgentSettingsResult {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const input = b.settings && typeof b.settings === 'object' && !Array.isArray(b.settings) ? (b.settings as Record<string, unknown>) : null
  if (!input) return { ok: false, errors: ['« settings » doit être un objet { clé: valeur }.'] }
  const entries = Object.entries(input)
  if (entries.length === 0) return { ok: false, errors: ['Aucun réglage à modifier.'] }
  if (entries.length > AGENT_LIMITS.fieldsPerCall) return { ok: false, errors: [`${AGENT_LIMITS.fieldsPerCall} réglages maximum par appel.`] }
  const allowed = agentSettingDefs(catalog)
  const errors: string[] = []
  const values: Record<string, string> = {}
  for (const [key, raw] of entries) {
    const def = allowed.find(d => d.key === key)
    if (!def) { errors.push(`Réglage inconnu ou non modifiable : « ${key} ».`); continue }
    if (typeof raw !== 'string') { errors.push(`« ${key} » : une chaîne de texte est attendue.`); continue }
    const v = raw.replace(CONTROL_CHARS, '').trim()
    if (COLOR_KEY.test(key)) {
      if (v !== '' && !COLOR_VALUE.test(v)) errors.push(`« ${key} » : couleur invalide (ex. #2d5f54).`)
    } else if (key === 'theme_preset') {
      if (v !== '' && !presets.includes(v)) errors.push(`« ${key} » : thème inconnu (${presets.join(', ')}).`)
    } else if (/^theme_font/.test(key)) {
      if (!FONT_VALUE.test(v)) errors.push(`« ${key} » : nom de police invalide.`)
    } else if (def.type === 'image' || /_url$/.test(key)) {
      if (v.length > AGENT_LIMITS.imageMax || !safeImage(v)) errors.push(`« ${key} » : adresse d'image invalide (https:// ou chemin du site).`)
    } else if (def.type === 'select' && def.options) {
      if (!def.options.includes(v)) errors.push(`« ${key} » : valeur non proposée (${def.options.join(', ')}).`)
    } else if (v.length > (def.type === 'textarea' ? AGENT_LIMITS.valueMax : 500)) {
      errors.push(`« ${key} » : trop long.`)
    }
    values[key] = v
  }
  return errors.length ? { ok: false, errors } : { ok: true, values }
}
