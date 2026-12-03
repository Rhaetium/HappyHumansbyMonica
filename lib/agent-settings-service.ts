// Réglages proposés par un agent : mis en attente (pending_<clé>), appliqués seulement après « Publier » dans l'admin.
import type { SupabaseClient } from '@supabase/supabase-js'
import { SETTINGS_CATALOG } from '@/lib/settings-catalog'
import { THEMES } from '@/lib/themes'
import { PENDING_SETTING_PREFIX, agentSettingDefs, validateAgentSettings, type AgentSettingDef } from '@/lib/agent-api'
import type { ServiceResult } from '@/lib/agent-service'

const catalog = SETTINGS_CATALOG as unknown as readonly AgentSettingDef[]

export async function listAgentSettings(db: SupabaseClient): Promise<ServiceResult<unknown>> {
  const { data, error } = await db.from('cms_settings_kv').select('key, value')
  if (error) return { ok: false, status: 500, error: 'Lecture impossible' }
  const kv: Record<string, string> = {}
  ;(data ?? []).forEach((r: { key: string; value: string }) => { kv[r.key] = r.value ?? '' })
  return {
    ok: true,
    value: {
      themes: Object.keys(THEMES),
      settings: agentSettingDefs(catalog).map(d => ({
        key: d.key, label: d.label, group: d.group_name, type: d.type,
        ...(d.options ? { options: d.options } : {}),
        current: kv[d.key] ?? d.value, default: d.value, pending: kv[PENDING_SETTING_PREFIX + d.key] ?? null,
      })),
    },
  }
}

export async function writeAgentSettings(db: SupabaseClient, body: unknown): Promise<ServiceResult<{ saved: number; next: string }>> {
  const check = validateAgentSettings(catalog, body, Object.keys(THEMES))
  if (!check.ok) return { ok: false, status: 400, error: 'Demande refusée', details: check.errors }
  const now = new Date().toISOString()
  const rows = Object.entries(check.values).map(([key, value]) => ({ key: PENDING_SETTING_PREFIX + key, value, updated_at: now }))
  const { error } = await db.from('cms_settings_kv').upsert(rows, { onConflict: 'key' })
  if (error) return { ok: false, status: 500, error: 'Écriture impossible' }
  return { ok: true, value: { saved: rows.length, next: 'Proposition enregistrée. Rien ne change sur le site tant que Monica n’a pas cliqué sur « Publier » dans l’admin.' } }
}

/** Publie (applique) ou rejette des réglages en attente. Réservé à l'admin (route /api/cms/agent-settings). */
export async function decidePendingSettings(db: SupabaseClient, keys: string[], action: 'publish' | 'discard'): Promise<ServiceResult<{ count: number }>> {
  const allowed = new Set(agentSettingDefs(catalog).map(d => d.key))
  const wanted = keys.filter(k => allowed.has(k))
  if (wanted.length === 0) return { ok: true, value: { count: 0 } }
  const pendingKeys = wanted.map(k => PENDING_SETTING_PREFIX + k)
  if (action === 'publish') {
    const { data, error } = await db.from('cms_settings_kv').select('key, value').in('key', pendingKeys)
    if (error) return { ok: false, status: 500, error: 'Lecture impossible' }
    const now = new Date().toISOString()
    const rows = ((data ?? []) as { key: string; value: string }[]).map(r => ({ key: r.key.slice(PENDING_SETTING_PREFIX.length), value: r.value ?? '', updated_at: now }))
    if (rows.length) {
      const up = await db.from('cms_settings_kv').upsert(rows, { onConflict: 'key' })
      if (up.error) return { ok: false, status: 500, error: 'Publication impossible' }
    }
  }
  await db.from('cms_settings_kv').delete().in('key', pendingKeys)
  return { ok: true, value: { count: wanted.length } }
}
