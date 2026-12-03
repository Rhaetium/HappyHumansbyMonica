'use client';

import { lbl, inp } from '@/components/cms/admin/styles';
import {
  HERO_BLUR_LABELS, HERO_BLUR_OPTIONS, HERO_OPACITY_LABELS, HERO_OPACITY_OPTIONS, HERO_PHOTO_PAGES,
  HERO_POSITION_LABELS, HERO_STYLE_LABELS, HERO_STYLE_OPTIONS, HERO_VEIL_DEFAULT, heroVeilValue, HERO_POSITION_OPTIONS, heroOpacityKey, heroPhotoStyle,
} from '@/lib/hero-photo';

type Props = {
  settings: Record<string, string>;
  onChange: (key: string, value: string) => void;
};

/** Photos de fond des bandeaux : réglage général, flou, cadrage, et visibilité page par page, avec aperçu en direct. */
export default function PhotoBackgroundPanel({ settings, onChange }: Props) {
  const get = (k: string, fallback: string) => settings[k] || fallback;
  const preview = heroPhotoStyle({ ...settings, photo_hero_opacity: get('photo_hero_opacity', '0.5') }, '');
  return (
    <div style={{ marginBottom: '1.5rem', padding: '1.25rem 1.5rem', background: '#faf9f7', border: '1.5px solid #ece8e2', borderRadius: '.85rem' }}>
      <p style={{ margin: '0 0 .35rem', fontSize: '.95rem', fontWeight: 700, color: '#2d5f54' }}>🖼 Photos de fond des bandeaux</p>
      <p style={{ margin: '0 0 1rem', fontSize: '.82rem', color: '#888', lineHeight: 1.5 }}>
        Règle la visibilité des grandes photos en haut des pages. Plus elle est forte, plus la photo ressort, mais moins le texte par-dessus est lisible.
        L&apos;aperçu se met à jour tout de suite ; pensez à sauvegarder.
      </p>

      {/* Aperçu en direct */}
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '.65rem', background: '#1c1917', height: 120, marginBottom: '1.1rem' }}>
        <div aria-hidden style={{
          position: 'absolute', inset: 0, ...preview,
          background: 'linear-gradient(115deg,#2b6f62 0%,#b68c5e 38%,#f3e3c3 55%,#2b6f62 78%,#b68c5e 100%)',
        }} />
        <p style={{ position: 'relative', margin: 0, padding: '2.2rem 1rem', textAlign: 'center', color: 'white', fontWeight: 700, fontSize: '1.15rem', fontFamily: 'Georgia, serif' }}>
          Aperçu du titre du bandeau
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <label style={lbl} htmlFor="set-hero_style">Fond du bandeau</label>
          <select id="set-hero_style" value={get('hero_style', 'light')} onChange={e => onChange('hero_style', e.target.value)} style={{ ...inp, cursor: 'pointer' }}>
            {HERO_STYLE_OPTIONS.map((o, i) => <option key={o} value={o}>{HERO_STYLE_LABELS[i]}</option>)}
          </select>
        </div>
        <div>
          <label style={lbl} htmlFor="set-hero_veil">Halo derrière le texte (fond blanc) : {Math.round(Number(heroVeilValue(get('hero_veil', HERO_VEIL_DEFAULT))) * 100)} %</label>
          <input id="set-hero_veil" type="range" min={0} max={1} step={0.05} value={heroVeilValue(get('hero_veil', HERO_VEIL_DEFAULT))} onChange={e => onChange('hero_veil', e.target.value)} style={{ width: '100%' }} />
          <p style={{ margin: 0, fontSize: '.75rem', color: '#777' }}>0 % = photo entière, 100 % = texte très lisible.</p>
        </div>
        <div>
          <label style={lbl} htmlFor="set-photo_hero_opacity">Visibilité de la photo (toutes les pages) : {Math.round(Number(get('photo_hero_opacity', '0.5')) * 100)} %</label>
          <input id="set-photo_hero_opacity" type="range" min={0.1} max={1} step={0.05} value={Number(get('photo_hero_opacity', '0.5')) || 0.5} onChange={e => onChange('photo_hero_opacity', e.target.value)} style={{ width: '100%' }} />
          <p style={{ margin: 0, fontSize: '.75rem', color: '#777' }}>Plus haut = photo plus nette (texte moins lisible).</p>
        </div>
        <div>
          <label style={lbl} htmlFor="set-photo_hero_blur">Flou</label>
          <select id="set-photo_hero_blur" value={get('photo_hero_blur', '0')} onChange={e => onChange('photo_hero_blur', e.target.value)} style={{ ...inp, cursor: 'pointer' }}>
            {HERO_BLUR_OPTIONS.map((o, i) => <option key={o} value={o}>{HERO_BLUR_LABELS[i]}</option>)}
          </select>
        </div>
        <div>
          <label style={lbl} htmlFor="set-photo_hero_position">Cadrage</label>
          <select id="set-photo_hero_position" value={get('photo_hero_position', 'center')} onChange={e => onChange('photo_hero_position', e.target.value)} style={{ ...inp, cursor: 'pointer' }}>
            {HERO_POSITION_OPTIONS.map((o, i) => <option key={o} value={o}>{HERO_POSITION_LABELS[i]}</option>)}
          </select>
        </div>
      </div>

      <p style={{ margin: '0 0 .6rem', fontSize: '.82rem', fontWeight: 600, color: '#555' }}>Visibilité page par page (optionnel)</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '.6rem' }}>
        {HERO_PHOTO_PAGES.map(p => {
          const k = heroOpacityKey(p.key);
          return (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
              <label htmlFor={`set-${k}`} style={{ fontSize: '.85rem', color: '#444', minWidth: 110 }}>{p.label}</label>
              <select id={`set-${k}`} value={settings[k] || ''} onChange={e => onChange(k, e.target.value)} style={{ ...inp, cursor: 'pointer', flex: 1 }}>
                <option value="">Comme le réglage général</option>
                {HERO_OPACITY_OPTIONS.map((o, i) => <option key={o} value={o}>{HERO_OPACITY_LABELS[i]}</option>)}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
