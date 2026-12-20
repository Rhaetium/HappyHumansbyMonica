'use client';

import { useEffect, useState } from 'react';
import type { SupabaseKpis, VercelKpis } from '@/lib/site-kpis';

type Data = { supabase: SupabaseKpis | null; vercel: VercelKpis | null; vercelConfigured: boolean };

const tile: React.CSSProperties = { background: '#faf9f7', border: '1px solid #e8e3dc', borderRadius: '.75rem', padding: '.8rem 1rem', minWidth: 130, flex: '1 1 130px' };
const num: React.CSSProperties = { fontSize: '1.5rem', fontWeight: 700, color: '#1e3a34', lineHeight: 1.1 };
const lbl: React.CSSProperties = { fontSize: '.78rem', color: '#777', marginTop: '.2rem' };

function Tile({ value, label }: { value: string | number; label: string }) {
  return <div style={tile}><div style={num}>{value}</div><div style={lbl}>{label}</div></div>;
}

/** Chiffres du site (Supabase + Vercel) sur le tableau de bord. Lecture seule. */
export default function KpiCard() {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/cms/kpis', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (alive) setData(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!data) return null;
  const s = data.supabase;
  const v = data.vercel;
  return (
    <div style={{ background: 'white', border: '1.5px solid #e8e3dc', borderRadius: '1rem', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
      <p style={{ margin: '0 0 .75rem', fontSize: '.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#2d5f54' }}>📈 Chiffres du site</p>
      {s && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.6rem', marginBottom: v || data.vercelConfigured ? '.6rem' : 0 }}>
          <Tile value={s.articles.published} label={`articles en ligne (${s.articles.draft} brouillon${s.articles.draft > 1 ? 's' : ''})`} />
          <Tile value={s.messages.last30Days} label="messages reçus en 30 jours" />
          <Tile value={s.bookingRequests.last30Days} label="demandes de rendez-vous en 30 jours" />
          <Tile value={s.draftPagesWaiting} label="textes en brouillon à relire" />
        </div>
      )}
      {v && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.6rem' }}>
          <Tile value={`${v.ready}/${v.recent}`} label="derniers déploiements réussis" />
          <Tile value={v.failed} label="déploiements en échec" />
          {v.lastProduction && <Tile value={v.lastProduction.state === 'READY' ? 'En ligne' : v.lastProduction.state} label={`dernier déploiement${v.lastProduction.buildSeconds != null ? ` (${v.lastProduction.buildSeconds} s)` : ''}`} />}
        </div>
      )}
      {!data.vercelConfigured && (
        <p style={{ margin: '.6rem 0 0', fontSize: '.82rem', color: '#777' }}>Pour voir aussi les déploiements, enregistrez le jeton dans Connexions → Hébergement.</p>
      )}
    </div>
  );
}
