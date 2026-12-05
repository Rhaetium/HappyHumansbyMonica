'use client'

import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { PAGES_CONFIG } from '@/components/cms/admin/config'
import { PAGE_DEFAULTS } from '@/lib/cms-page-defaults'
import { SETTINGS_CATALOG } from '@/lib/settings-catalog'
import { invalidateSiteSettings } from '@/hooks/useSiteSettings'
import { uploadImage } from '@/lib/upload-client'
import { imageFieldsByPage, imageMatches, packFallback, shortImageLabel } from '@/lib/cms-images'

type Props = {
  editedContent: Record<string, string>
  baseline: Record<string, string>
  drafts: Record<string, string>
  setEditedContent: (updater: (prev: Record<string, string>) => Record<string, string>) => void
  onUpload: (e: ChangeEvent<HTMLInputElement>, onUrl: (url: string) => void) => void
  onSaveDraft: (page: string) => void
  onPublish: (page: string) => void
  onOpenField: (page: string, key: string) => void
  busy: boolean
}

const card: React.CSSProperties = { background: 'white', border: '1px solid #e8e4df', borderRadius: '.75rem', padding: '1.1rem 1.25rem', marginBottom: '1rem' }
const btn: React.CSSProperties = { padding: '.45rem .9rem', background: '#2d5f54', color: 'white', border: 'none', borderRadius: '.45rem', fontSize: '.82rem', fontWeight: 600, cursor: 'pointer' }
const btnGhost: React.CSSProperties = { padding: '.45rem .9rem', background: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '.45rem', fontSize: '.82rem', cursor: 'pointer' }
const thumb: React.CSSProperties = { width: 120, height: 76, objectFit: 'cover', borderRadius: '.4rem', border: '1px solid #e8e4df', background: '#f5f3ef', flexShrink: 0 }

/** Logos et icônes du site : les réglages de type « image » (logo, logo du pied de page, favicon, image de partage). */
const BRAND_SETTINGS = SETTINGS_CATALOG.filter(s => s.type === 'image')

export default function ImagesTab({ editedContent, baseline, drafts, setEditedContent, onUpload, onSaveDraft, onPublish, onOpenField, busy }: Props) {
  const [query, setQuery] = useState('')
  const groups = useMemo(() => imageFieldsByPage(PAGES_CONFIG), [])
  const visible = useMemo(
    () => groups.map(g => ({ ...g, fields: g.fields.filter(f => imageMatches(g.label, f.label, query)) })).filter(g => g.fields.length > 0),
    [groups, query],
  )

  const id = (page: string, key: string) => `${page}__${key}`
  const original = (page: string, key: string) => PAGE_DEFAULTS[page]?.[key] || packFallback(page, key)
  const current = (page: string, key: string) => editedContent[id(page, key)] ?? ''
  const set = (page: string, key: string, url: string) => setEditedContent(prev => ({ ...prev, [id(page, key)]: url }))

  return (
    <div>
      <p style={{ margin: '0 0 1rem', fontSize: '.88rem', color: '#555', lineHeight: 1.55 }}>
        Toutes les images du site au même endroit : logos et icônes, puis les photos de chaque page.
        Les logos et icônes sont en ligne tout de suite ; les images des pages passent par le brouillon, puis « Publier ».
      </p>

      <BrandImages />

      <div style={{ ...card, display: 'flex', gap: '.75rem', alignItems: 'center' }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Chercher une image ou une page (ex. bandeau, outil 3, coaching)…"
          aria-label="Chercher une image"
          style={{ flex: 1, padding: '.55rem .8rem', border: '1px solid #ddd', borderRadius: '.5rem', fontSize: '.9rem' }}
        />
        {query && <button type="button" style={btnGhost} onClick={() => setQuery('')}>Effacer</button>}
      </div>

      {visible.length === 0 && <p style={{ color: '#888', fontSize: '.9rem' }}>Aucune image ne correspond à « {query} ».</p>}

      {visible.map(group => {
        const pageFields = groups.find(g => g.page === group.page)?.fields ?? []
        const unsaved = pageFields.filter(f => current(group.page, f.key) !== (drafts[id(group.page, f.key)] ?? baseline[id(group.page, f.key)] ?? ''))
        const pending = pageFields.filter(f => id(group.page, f.key) in drafts)
        return (
          <div key={group.page} style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap', marginBottom: '.8rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', color: '#2d5f54' }}>{group.emoji} {group.label} <span style={{ color: '#999', fontWeight: 400, fontSize: '.8rem' }}>({pageFields.length} image{pageFields.length > 1 ? 's' : ''})</span></h3>
              <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                {unsaved.length > 0 && (
                  <button type="button" style={btn} disabled={busy} onClick={() => onSaveDraft(group.page)}>
                    📝 Enregistrer en brouillon ({unsaved.length})
                  </button>
                )}
                {unsaved.length === 0 && pending.length > 0 && (
                  <button type="button" style={{ ...btn, background: '#01696f' }} disabled={busy} onClick={() => onPublish(group.page)}>
                    🚀 Publier la page
                  </button>
                )}
              </div>
            </div>
            {group.fields.map(f => {
              const value = current(group.page, f.key)
              const shown = value || original(group.page, f.key)
              const isCustom = !!value && value !== original(group.page, f.key)
              const isUnsaved = unsaved.some(u => u.key === f.key)
              const isDraft = !isUnsaved && id(group.page, f.key) in drafts
              return (
                <div key={f.key} style={{ display: 'flex', gap: '.9rem', alignItems: 'center', padding: '.65rem 0', borderTop: '1px solid #f0ece8', flexWrap: 'wrap' }}>
                  {shown ? <img src={shown} alt={f.label} style={thumb} /> : <div style={{ ...thumb, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: '.72rem' }}>aucune</div>}
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontSize: '.88rem', fontWeight: 600, color: '#333' }}>{shortImageLabel(f.label)}</div>
                    <div style={{ fontSize: '.75rem', color: '#888' }}>
                      {isCustom ? 'Image personnalisée' : 'Image d’origine du site'}
                      {isUnsaved && <span style={{ marginLeft: '.5rem', color: '#c2410c', fontWeight: 700 }}>● modifiée, pas enregistrée</span>}
                      {isDraft && <span style={{ marginLeft: '.5rem', color: '#01696f', fontWeight: 700 }}>📝 en brouillon</span>}
                    </div>
                  </div>
                  <label style={{ ...btn, display: 'inline-block' }}>
                    ⬆️ Remplacer
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => onUpload(e, url => set(group.page, f.key, url))} />
                  </label>
                  {isCustom && <button type="button" style={btnGhost} onClick={() => set(group.page, f.key, '')}>↩ Rétablir l’original</button>}
                  <button type="button" style={btnGhost} onClick={() => onOpenField(group.page, f.key)}>Ouvrir dans la page</button>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

/** Logos et icônes : enregistrés tout de suite dans les réglages (comme Paramètres → Logo & Identité). */
function BrandImages() {
  const [values, setValues] = useState<Record<string, string>>({})
  const [loaded, setLoaded] = useState(false)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/cms/settings')
      .then(r => (r.ok ? r.json() : { settings: [] }))
      .then((d: { settings?: { key: string; value: string | null }[] }) => {
        if (!active) return
        setValues(Object.fromEntries((d.settings ?? []).map(s => [s.key, s.value ?? ''])))
        setLoaded(true)
      })
      .catch(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [])

  const save = async (key: string, value: string) => {
    setBusyKey(key)
    setMessage(null)
    try {
      const res = await fetch('/api/cms/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ updates: [{ key, value }] }) })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(res.status === 401 ? 'Session expirée : reconnectez-vous puis réessayez.' : data.error || `Erreur ${res.status}`)
      }
      setValues(prev => ({ ...prev, [key]: value }))
      invalidateSiteSettings()
      setMessage({ ok: true, text: value ? 'Image enregistrée : elle est déjà en place sur le site.' : 'Image d’origine rétablie.' })
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Envoi impossible. Réessayez.' })
    } finally {
      setBusyKey(null)
    }
  }

  const onFile = async (key: string, e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    setBusyKey(key)
    try {
      await save(key, await uploadImage(file))
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : 'Envoi impossible. Réessayez.' })
      setBusyKey(null)
    } finally {
      input.value = ''
    }
  }

  return (
    <div style={card}>
      <h3 style={{ margin: '0 0 .6rem', fontSize: '1rem', color: '#2d5f54' }}>🏷️ Logos et icônes</h3>
      {!loaded && <p style={{ color: '#888', fontSize: '.85rem' }}>Chargement…</p>}
      {BRAND_SETTINGS.map(s => {
        const value = values[s.key] ?? ''
        return (
          <div key={s.key} style={{ display: 'flex', gap: '.9rem', alignItems: 'center', padding: '.65rem 0', borderTop: '1px solid #f0ece8', flexWrap: 'wrap' }}>
            {value
              ? <img src={value} alt={s.label} style={{ ...thumb, objectFit: 'contain', background: s.key === 'logo_footer_url' ? '#1e3a34' : 'white' }} />
              : <div style={{ ...thumb, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: '.72rem' }}>par défaut</div>}
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ fontSize: '.88rem', fontWeight: 600, color: '#333' }}>{s.label.replace(/\s*\(image\)\s*$/, '')}</div>
              <div style={{ fontSize: '.75rem', color: '#888' }}>{value ? 'Image personnalisée' : 'Image d’origine du site'}</div>
            </div>
            <label style={{ ...btn, display: 'inline-block', opacity: busyKey === s.key ? 0.6 : 1 }}>
              {busyKey === s.key ? 'Envoi…' : '⬆️ Remplacer'}
              <input type="file" accept="image/*" style={{ display: 'none' }} disabled={busyKey !== null} onChange={e => void onFile(s.key, e)} />
            </label>
            {value && (
              <button type="button" style={btnGhost} disabled={busyKey !== null}
                onClick={() => { if (confirm('Revenir à l’image d’origine ?')) void save(s.key, '') }}>
                ↩ Rétablir l’original
              </button>
            )}
          </div>
        )
      })}
      <p style={{ margin: '.6rem 0 0', fontSize: '.78rem', color: '#888' }}>
        Taille, forme et position du logo : Paramètres → Logo &amp; Identité.
      </p>
      {message && <p style={{ margin: '.5rem 0 0', fontSize: '.85rem', color: message.ok ? '#047857' : '#dc2626' }}>{message.ok ? '✅' : '❌'} {message.text}</p>}
    </div>
  )
}
