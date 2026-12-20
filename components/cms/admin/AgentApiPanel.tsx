'use client'

import React, { useCallback, useEffect, useState } from 'react'
import type { ReviewItem } from '@/lib/agent-review'

/**
 * « Searchable & assistants IA » : (1) connecter l'outil en un clic, (2) relire ses propositions et les publier ou les rejeter.
 * L'outil n'écrit que dans le brouillon ; le jeton n'est affiché qu'une fois.
 */
const card: React.CSSProperties = { background: 'white', borderRadius: '1rem', padding: '1.25rem 1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,.06)' }
const btn: React.CSSProperties = { padding: '.5rem 1rem', borderRadius: '.5rem', border: '1.5px solid #2d5f54', background: 'white', color: '#2d5f54', fontWeight: 600, cursor: 'pointer', fontSize: '.88rem' }
const btnPrimary: React.CSSProperties = { ...btn, background: '#2d5f54', color: 'white' }
const field: React.CSSProperties = { width: '100%', padding: '.5rem', fontFamily: 'monospace', fontSize: '.8rem', boxSizing: 'border-box', border: '1.5px solid #ddd', borderRadius: '.4rem' }

function CopyField({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 2000) } catch { /* l'utilisateur peut copier à la main */ }
  }
  return (
    <div style={{ marginBottom: '.5rem' }}>
      <div style={{ fontSize: '.78rem', color: '#555', marginBottom: '.2rem' }}>{label}</div>
      <div style={{ display: 'flex', gap: '.4rem' }}>
        <input readOnly value={value} onFocus={e => e.currentTarget.select()} style={field} />
        <button style={btn} onClick={() => void copy()}>{done ? '✓ Copié' : 'Copier'}</button>
      </div>
    </div>
  )
}

export default function AgentApiPanel() {
  const [active, setActive] = useState<boolean | null>(null)
  const [createdAt, setCreatedAt] = useState<string | null>(null)
  const [token, setToken] = useState('')
  const [items, setItems] = useState<ReviewItem[]>([])
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const [t, d] = await Promise.all([
      fetch('/api/cms/agent-token', { cache: 'no-store' }).catch(() => null),
      fetch('/api/cms/agent-drafts', { cache: 'no-store' }).catch(() => null),
    ])
    if (t?.ok) { const j = await t.json(); setActive(!!j.active); setCreatedAt(j.createdAt ?? null) } else setMsg('Impossible de lire l’état de la connexion.')
    if (d?.ok) setItems((await d.json()).items ?? [])
  }, [])
  useEffect(() => { void load() }, [load])

  const connect = async () => {
    if (active && !window.confirm('Une connexion existe déjà. En créer une nouvelle désactive l’ancienne. Continuer ?')) return
    setBusy('token'); setMsg('')
    const res = await fetch('/api/cms/agent-token', { method: 'POST' }).catch(() => null)
    const d = await res?.json().catch(() => ({}))
    setBusy('')
    if (!res?.ok) return setMsg(d?.error || 'Création impossible.')
    setToken(d.token); void load()
  }
  const revoke = async () => {
    if (!window.confirm('Couper la connexion ? L’outil perdra son accès.')) return
    setBusy('token'); setMsg('')
    const res = await fetch('/api/cms/agent-token', { method: 'DELETE' }).catch(() => null)
    setBusy(''); setToken('')
    if (!res?.ok) return setMsg('Impossible de couper la connexion.')
    void load()
  }
  const decide = async (list: ReviewItem[], action: 'publish' | 'discard') => {
    setBusy(action); setMsg('')
    const texts = list.filter(i => i.kind !== 'setting' && i.kind !== 'structure')
    const structures = list.filter(i => i.kind === 'structure')
    const settings = list.filter(i => i.kind === 'setting')
    const byPage = new Map<string, string[]>()
    texts.forEach(i => byPage.set(i.page, [...(byPage.get(i.page) ?? []), i.key]))
    const fail = () => { setBusy(''); setMsg(action === 'publish' ? 'Publication impossible, réessayez.' : 'Rejet impossible, réessayez.') }
    for (const [page, keys] of byPage) {
      const res = await fetch('/api/cms/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page, action, keys }) }).catch(() => null)
      if (!res?.ok) return fail()
    }
    if (settings.length) {
      const res = await fetch('/api/cms/agent-settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, keys: settings.map(i => i.key) }) }).catch(() => null)
      if (!res?.ok) return fail()
    }
    if (structures.length) {
      const res = await fetch('/api/cms/agent-structure', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, targets: structures.map(i => i.key) }) }).catch(() => null)
      if (!res?.ok) return fail()
    }
    setBusy(''); void load()
  }

  const origin = typeof window === 'undefined' ? '' : window.location.origin

  return (
    <div style={card}>
      <h3 style={{ margin: '0 0 .35rem', fontSize: '1.05rem', color: '#2d5f54' }}>🤝 Claude, Searchable &amp; assistants IA : propositions de modifications</h3>
      <p style={{ margin: '0 0 .6rem', fontSize: '.88rem', color: '#555', lineHeight: 1.5 }}>
        L’outil propose des textes, des listes (FAQ, programmes, témoignages…), l’ordre des sections et des réglages du site. Rien n’est publié sans votre accord : vous relisez ci-dessous, puis vous publiez ou vous rejetez.
      </p>
      <p style={{ margin: '0 0 1rem', fontSize: '.84rem', color: '#555', lineHeight: 1.5 }}>
        <strong>Avec votre abonnement Claude (Pro), sans clé API :</strong> connectez Claude à ce site ci-dessous. Tout ce qu’il écrit va dans la base Supabase, qui reste la source de vérité du site : le code n’est jamais modifié pour un simple changement de texte.
      </p>

      <p style={{ margin: '0 0 .4rem', fontWeight: 700, fontSize: '.92rem' }}>1. Connecter l’outil</p>
      <p style={{ margin: '0 0 .6rem', fontSize: '.84rem', color: active ? '#1e7a4d' : '#777' }}>
        {active === null ? 'Chargement…' : active ? `✓ Connecté${createdAt ? ` (depuis le ${new Date(createdAt).toLocaleDateString('fr-FR')})` : ''}` : 'Pas encore connecté.'}
      </p>
      {token && (
        <div style={{ background: '#fff8e6', border: '1.5px solid #e0b84a', borderRadius: '.6rem', padding: '.8rem', marginBottom: '.8rem' }}>
          <p style={{ margin: '0 0 .5rem', fontSize: '.84rem', fontWeight: 600 }}>Copiez ces deux lignes dans l’outil maintenant : le jeton ne sera plus jamais affiché.</p>
          <CopyField label="Adresse du serveur (MCP)" value={`${origin}/api/agent/mcp`} />
          <CopyField label="Jeton (en-tête Authorization : Bearer …)" value={token} />
          <CopyField
            label="Claude Desktop (abonnement Pro) : à ajouter dans claude_desktop_config.json"
            value={JSON.stringify({ mcpServers: { 'happy-humans': { command: 'npx', args: ['-y', 'mcp-remote', `${origin}/api/agent/mcp`, '--header', 'Authorization:${HH_AUTH}'], env: { HH_AUTH: `Bearer ${token}` } } } })}
          />
          <CopyField label="Claude Code (terminal) : une seule commande" value={`claude mcp add --transport http happy-humans ${origin}/api/agent/mcp --header "Authorization: Bearer ${token}"`} />
          <p style={{ margin: '.4rem 0 0', fontSize: '.78rem', color: '#555' }}>Ne le partagez pas par message. Vous pouvez couper la connexion à tout moment.</p>
        </div>
      )}
      <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.25rem' }}>
        <button style={btnPrimary} onClick={() => void connect()} disabled={busy === 'token'}>{active ? 'Refaire une connexion' : 'Connecter l’outil'}</button>
        {active && <button style={btn} onClick={() => void revoke()} disabled={busy === 'token'}>Couper la connexion</button>}
      </div>

      <p style={{ margin: '0 0 .5rem', fontWeight: 700, fontSize: '.92rem' }}>2. Propositions à relire{items.length ? ` (${items.length})` : ''}</p>
      {items.length === 0 ? (
        <p style={{ margin: 0, fontSize: '.86rem', color: '#777' }}>Aucune proposition en attente.</p>
      ) : (
        <>
          <div style={{ display: 'grid', gap: '.7rem' }}>
            {items.map(i => (
              <div key={`${i.page}/${i.key}`} style={{ border: '1.5px solid #e8e2d6', borderRadius: '.7rem', padding: '.8rem' }}>
                <div style={{ fontSize: '.8rem', color: '#777', marginBottom: '.4rem' }}>{i.pageLabel} · {i.label}</div>
                <div style={{ fontSize: '.84rem', color: '#777', textDecoration: 'line-through', whiteSpace: 'pre-wrap' }}>{i.current || '(vide)'}</div>
                <div style={{ fontSize: '.9rem', color: '#1f4d42', margin: '.35rem 0 .6rem', whiteSpace: 'pre-wrap' }}>{i.proposed || '(vide)'}</div>
                <div style={{ display: 'flex', gap: '.5rem' }}>
                  <button style={btnPrimary} disabled={!!busy} onClick={() => void decide([i], 'publish')}>Publier</button>
                  <button style={btn} disabled={!!busy} onClick={() => void decide([i], 'discard')}>Rejeter</button>
                </div>
              </div>
            ))}
          </div>
          {items.length > 1 && (
            <div style={{ display: 'flex', gap: '.5rem', marginTop: '.8rem' }}>
              <button style={btnPrimary} disabled={!!busy} onClick={() => window.confirm(`Publier les ${items.length} propositions ?`) && void decide(items, 'publish')}>Tout publier</button>
              <button style={btn} disabled={!!busy} onClick={() => window.confirm(`Rejeter les ${items.length} propositions ?`) && void decide(items, 'discard')}>Tout rejeter</button>
            </div>
          )}
        </>
      )}
      {msg && <p style={{ margin: '.8rem 0 0', fontSize: '.84rem', color: '#b3261e' }}>{msg}</p>}
    </div>
  )
}
