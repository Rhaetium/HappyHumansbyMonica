'use client'

import React, { useCallback, useEffect, useState } from 'react'

/**
 * Carte « API pour agents » (onglet Connexions) : crée / révoque le jeton qui permet à Searchable ou à un assistant IA
 * de proposer des textes SEO / GEO. Le jeton n'est affiché qu'une fois ; l'agent n'écrit que dans le brouillon.
 */
const card: React.CSSProperties = { background: 'white', borderRadius: '1rem', padding: '1.25rem 1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,.06)' }
const btn: React.CSSProperties = { padding: '.5rem 1rem', borderRadius: '.5rem', border: '1.5px solid #2d5f54', background: 'white', color: '#2d5f54', fontWeight: 600, cursor: 'pointer', fontSize: '.88rem' }
const btnPrimary: React.CSSProperties = { ...btn, background: '#2d5f54', color: 'white' }

export default function AgentApiPanel() {
  const [active, setActive] = useState<boolean | null>(null)
  const [createdAt, setCreatedAt] = useState<string | null>(null)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const res = await fetch('/api/cms/agent-token', { cache: 'no-store' }).catch(() => null)
    if (!res?.ok) return setMsg('Impossible de lire l’état du jeton.')
    const d = await res.json()
    setActive(!!d.active)
    setCreatedAt(d.createdAt ?? null)
  }, [])
  useEffect(() => { void load() }, [load])

  const create = async () => {
    if (active && !window.confirm('Un jeton existe déjà. En créer un nouveau désactive l’ancien. Continuer ?')) return
    setBusy(true); setMsg('')
    const res = await fetch('/api/cms/agent-token', { method: 'POST' }).catch(() => null)
    const d = await res?.json().catch(() => ({}))
    setBusy(false)
    if (!res?.ok) return setMsg(d?.error || 'Création impossible.')
    setToken(d.token); void load()
  }
  const revoke = async () => {
    if (!window.confirm('Révoquer le jeton ? L’outil connecté perdra son accès.')) return
    setBusy(true); setMsg('')
    const res = await fetch('/api/cms/agent-token', { method: 'DELETE' }).catch(() => null)
    setBusy(false)
    setToken('')
    if (!res?.ok) return setMsg('Révocation impossible.')
    void load()
  }

  return (
    <div style={card}>
      <h3 style={{ margin: '0 0 .35rem', fontSize: '1.05rem' }}>🤖 API pour agents (Searchable, assistants IA)</h3>
      <p style={{ margin: '0 0 .8rem', fontSize: '.88rem', color: '#555', lineHeight: 1.5 }}>
        Permet à un outil externe de <strong>proposer</strong> des textes (titres et descriptions Google, textes de pages) pour le SEO et le GEO.
        Il écrit <strong>uniquement dans le brouillon</strong> : rien n’est en ligne tant que vous n’avez pas cliqué sur « Publier ».
        Il n’accède ni aux clés, ni aux réglages, ni aux messages des visiteurs.
      </p>
      <p style={{ margin: '0 0 .8rem', fontSize: '.84rem', color: active ? '#1e7a4d' : '#777' }}>
        {active === null ? 'Chargement…' : active ? `✓ Un jeton est actif${createdAt ? ` (créé le ${new Date(createdAt).toLocaleDateString('fr-FR')})` : ''}` : 'Aucun jeton : l’API est fermée.'}
      </p>
      {token && (
        <div style={{ background: '#fff8e6', border: '1.5px solid #e0b84a', borderRadius: '.6rem', padding: '.8rem', marginBottom: '.8rem' }}>
          <p style={{ margin: '0 0 .4rem', fontSize: '.84rem', fontWeight: 600 }}>Copiez ce jeton maintenant : il ne sera plus jamais affiché.</p>
          <input readOnly value={token} onFocus={e => e.currentTarget.select()} style={{ width: '100%', padding: '.5rem', fontFamily: 'monospace', fontSize: '.82rem', boxSizing: 'border-box' }} />
          <p style={{ margin: '.5rem 0 0', fontSize: '.8rem', color: '#555' }}>
            À donner à l’outil, avec l’adresse de description : <code>/api/agent/openapi</code> sur votre site. Ne le partagez pas par message.
          </p>
        </div>
      )}
      <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button style={btnPrimary} onClick={() => void create()} disabled={busy}>{active ? 'Créer un nouveau jeton' : 'Créer un jeton'}</button>
        {active && <button style={btn} onClick={() => void revoke()} disabled={busy}>Révoquer</button>}
        {msg && <span style={{ fontSize: '.84rem', color: '#b3261e' }}>{msg}</span>}
      </div>
    </div>
  )
}
