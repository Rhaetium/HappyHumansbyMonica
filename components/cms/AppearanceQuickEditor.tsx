'use client';

import { useEffect, useState } from 'react';
import { invalidateSiteSettings } from '@/hooks/useSiteSettings';
import { UI_STYLE_SETTINGS } from '@/lib/ui-style';
import { HERO_STYLE_LABELS, HERO_STYLE_OPTIONS, HERO_VEIL_DEFAULT, heroVeilValue } from '@/lib/hero-photo';
import { resolveTheme } from '@/lib/themes';

/**
 * Régler le look directement depuis le site (mode « Éditer le site » → « Modifier le menu et le logo »).
 * Ce sont les mêmes réglages que Paramètres → Thème & Couleurs ; le changement est visible tout de suite sur la page.
 */
type Values = Record<string, string>;

const COLORS: { key: string; label: string; token: 'primary' | 'accent' | 'dark' | 'bg' | 'text' }[] = [
  { key: 'theme_primary', label: 'Couleur principale (boutons, liens)', token: 'primary' },
  { key: 'theme_accent', label: 'Couleur accent (étiquettes, détails)', token: 'accent' },
  { key: 'theme_dark', label: 'Couleur sombre (pied de page, sections foncées)', token: 'dark' },
  { key: 'theme_bg', label: 'Fond du site', token: 'bg' },
  { key: 'theme_text', label: 'Couleur du texte et des gris', token: 'text' },
];

const sel: React.CSSProperties = { padding: '.4rem .5rem', border: '1.5px solid #ddd', borderRadius: '.4rem', fontSize: '.85rem', width: '100%' };
const lbl: React.CSSProperties = { display: 'block', fontSize: '.78rem', color: '#555', marginBottom: '.2rem' };

export default function AppearanceQuickEditor() {
  const [values, setValues] = useState<Values>({});
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/cms/settings', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (!alive || !d?.settings) return;
        const v: Values = {};
        (d.settings as { key: string; value: string }[]).forEach(s => { v[s.key] = s.value; });
        setValues(v);
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, []);

  const theme = resolveTheme(values.theme_preset, {
    primary: values.theme_primary, accent: values.theme_accent, dark: values.theme_dark, bg: values.theme_bg, text: values.theme_text,
  }).tokens;

  /** Applique tout de suite sur la page, puis enregistre. */
  async function change(key: string, value: string, apply: () => void) {
    apply();
    setValues(v => ({ ...v, [key]: value }));
    setMsg('');
    try {
      const res = await fetch('/api/cms/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ updates: [{ key, value }] }) });
      if (!res.ok) throw new Error();
      invalidateSiteSettings();
      setMsg('✓ Enregistré');
    } catch {
      setMsg('Enregistrement impossible : réessayez.');
    }
  }

  const root = () => document.documentElement;
  const cssVar: Record<string, string> = { theme_primary: '--hh-primary', theme_accent: '--hh-accent', theme_dark: '--hh-dark', theme_bg: '--hh-bg', theme_text: '--hh-text' };

  return (
    <div style={{ marginBottom: '1.25rem', paddingBottom: '1.25rem', borderBottom: '1px solid #eee' }}>
      <h3 style={{ margin: '0 0 .6rem', fontSize: '.95rem', fontWeight: 700, color: '#2d5f54' }}>🎨 Apparence</h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '.7rem', marginBottom: '.8rem' }}>
        {COLORS.map(c => (
          <div key={c.key}>
            <label style={lbl} htmlFor={`qa-${c.key}`}>{c.label}</label>
            <input
              id={`qa-${c.key}`} type="color" value={/^#[0-9a-f]{6}$/i.test(values[c.key] || '') ? values[c.key] : /^#[0-9a-f]{6}$/i.test(theme[c.token]) ? theme[c.token] : '#000000'}
              onChange={e => void change(c.key, e.target.value, () => root().style.setProperty(cssVar[c.key], e.target.value))}
              style={{ width: '100%', height: 34, border: '1.5px solid #ddd', borderRadius: '.4rem', padding: 2, background: 'white' }}
            />
          </div>
        ))}
      </div>
      <p style={{ margin: '0 0 .8rem', fontSize: '.76rem', color: '#888' }}>Les couleurs des étiquettes et des gris se mettent à jour après un rechargement de la page.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '.7rem', marginBottom: '.8rem' }}>
        {UI_STYLE_SETTINGS.map(u => (
          <div key={u.key}>
            <label style={lbl} htmlFor={`qa-${u.key}`}>{u.label}</label>
            <select id={`qa-${u.key}`} value={values[u.key] || u.value} style={sel}
              onChange={e => void change(u.key, e.target.value, () => root().setAttribute(u.attr, e.target.value))}>
              {u.options.map((o, i) => <option key={o} value={o}>{u.optionLabels[i]}</option>)}
            </select>
          </div>
        ))}
        <div>
          <label style={lbl} htmlFor="qa-hero_style">Fond des bandeaux</label>
          <select id="qa-hero_style" value={values.hero_style || 'light'} style={sel}
            onChange={e => void change('hero_style', e.target.value, () => root().setAttribute('data-hero', e.target.value))}>
            {HERO_STYLE_OPTIONS.map((o, i) => <option key={o} value={o}>{HERO_STYLE_LABELS[i]}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '.7rem' }}>
        <div>
          <label style={lbl} htmlFor="qa-hero_veil">Halo derrière le texte des bandeaux : {Math.round(Number(heroVeilValue(values.hero_veil || HERO_VEIL_DEFAULT)) * 100)} %</label>
          <input id="qa-hero_veil" type="range" min={0} max={1} step={0.05} style={{ width: '100%' }}
            value={heroVeilValue(values.hero_veil || HERO_VEIL_DEFAULT)}
            onChange={e => void change('hero_veil', e.target.value, () => root().style.setProperty('--hh-hero-veil', e.target.value))} />
        </div>
        <div>
          <label style={lbl} htmlFor="qa-photo_hero_opacity">Visibilité des photos de bandeau : {Math.round((Number(values.photo_hero_opacity) || 0.5) * 100)} %</label>
          <input id="qa-photo_hero_opacity" type="range" min={0.1} max={1} step={0.05} style={{ width: '100%' }}
            value={Number(values.photo_hero_opacity) || 0.5}
            onChange={e => void change('photo_hero_opacity', e.target.value, () => {
              document.querySelectorAll<HTMLElement>('.hh-hero img').forEach(img => { img.style.opacity = e.target.value; });
            })} />
        </div>
      </div>
      {msg && <p style={{ margin: '.6rem 0 0', fontSize: '.8rem', color: msg.startsWith('✓') ? '#1e7a4d' : '#b3261e' }}>{msg}</p>}
    </div>
  );
}
