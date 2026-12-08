'use client'

import React from 'react'
import {
  BLOCK_TEMPLATES, blankBlock, duplicateBlock, moveBlock, parseBlocks, removeBlock, reorderBlocks,
  serializeBlocks, updateBlock,
  type CustomBlock, type CustomBlockType,
} from '@/lib/custom-sections'
import { suggestAlt } from '@/lib/alt-client'
import { BG_OPTIONS, SPACE_OPTIONS, normalizeAnchor, normalizeStyle, videoEmbedUrl, type BlockBg, type BlockSpace, type BlockStyle } from '@/lib/block-options'

/**
 * Éditeur de blocs personnalisés (« ajouter des sections ») d'une page.
 * Partagé par l'admin des pages (clé `custom_sections`) et par l'admin des
 * pages libres (blocs d'une page entière).
 */
const lbl: React.CSSProperties = {
  display: 'block', fontWeight: 600, fontSize: '.85rem', color: '#555', marginBottom: '.35rem',
}
const inp: React.CSSProperties = {
  width: '100%', padding: '.65rem .9rem',
  border: '1.5px solid #e0dbd5', borderRadius: '.5rem',
  fontSize: '.9rem', outline: 'none', background: '#faf9f7', color: '#1a1a1a',
}

export default function CustomSectionsEditor({ value, onChange, hint }: { value: string; onChange: (v: string) => void; hint?: string }) {
  const blocks = parseBlocks(value);
  const apply = (next: CustomBlock[]) => onChange(serializeBlocks(next));
  const set = (id: string, patch: Partial<CustomBlock>) => apply(updateBlock(blocks, id, patch));
  // Réglages avancés : fusionne le changement, retire ce qui est par défaut (voir lib/block-options.ts)
  const setStyle = (b: CustomBlock, patch: Partial<BlockStyle>) =>
    set(b.id, { style: normalizeStyle({ ...b.style, ...patch }) });
  // Glisser-déposer (souris) : la poignée ⠿ déplace le bloc ; ▲ ▼ restent disponibles (clavier, téléphone)
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [over, setOver] = React.useState<{ id: string; pos: 'before' | 'after' } | null>(null);
  const endDrag = () => { setDragId(null); setOver(null); };
  const smallBtn: React.CSSProperties = { width: 28, height: 28, borderRadius: '.4rem', border: '1px solid #d6d3d1', background: 'white', color: '#44403c', fontSize: '.8rem', cursor: 'pointer' };
  const T = (label: string, val: string | undefined, onV: (v: string) => void, placeholder = '') => (
    <div style={{ marginBottom: '.5rem' }}>
      <label style={{ ...lbl, fontSize: '.78rem' }}>{label}</label>
      <input value={val ?? ''} onChange={e => onV(e.target.value)} placeholder={placeholder} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }} />
    </div>
  );
  // Texte alternatif d'une image, avec « ✨ Suggérer » : Gemini regarde l'image et propose une phrase (Monica corrige)
  const [altBusy, setAltBusy] = React.useState<string | null>(null);
  const [altNote, setAltNote] = React.useState<{ id: string; msg: string } | null>(null);
  const ALT = (id: string, label: string, val: string | undefined, imageUrl: string | undefined, context: string | undefined, onV: (v: string) => void) => (
    <div style={{ marginBottom: '.5rem' }}>
      <label style={{ ...lbl, fontSize: '.78rem' }}>{label}</label>
      <div style={{ display: 'flex', gap: '.4rem' }}>
        <input value={val ?? ''} onChange={e => onV(e.target.value)} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem', flex: 1 }} />
        <button type="button" disabled={!imageUrl?.trim() || altBusy === id}
          title={imageUrl?.trim() ? 'Gemini regarde l’image et propose une description' : 'Ajoutez d’abord l’image'}
          onClick={async () => {
            setAltBusy(id); setAltNote(null);
            const r = await suggestAlt(imageUrl!.trim(), context);
            setAltBusy(null);
            if (r.alt) onV(r.alt); else setAltNote({ id, msg: r.error || 'Suggestion indisponible.' });
          }}
          style={{ padding: '.4rem .7rem', border: '1.5px solid #2d5f54', background: 'white', color: '#2d5f54', borderRadius: '.5rem', cursor: imageUrl?.trim() ? 'pointer' : 'default', fontSize: '.78rem', fontWeight: 600, opacity: imageUrl?.trim() ? 1 : 0.5, whiteSpace: 'nowrap' }}>
          {altBusy === id ? '…' : '✨ Suggérer'}
        </button>
      </div>
      {altNote?.id === id && <p role="alert" style={{ margin: '.3rem 0 0', fontSize: '.76rem', color: '#b42318' }}>{altNote.msg}</p>}
    </div>
  );
  const TA = (label: string, val: string | undefined, onV: (v: string) => void) => (
    <div style={{ marginBottom: '.5rem' }}>
      <label style={{ ...lbl, fontSize: '.78rem' }}>{label}</label>
      <textarea value={val ?? ''} onChange={e => onV(e.target.value)} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem', height: 80, resize: 'vertical' }} />
    </div>
  );
  return (
    <div>
      <p style={{ fontSize: '.8rem', color: '#7a7a7a', margin: '0 0 .75rem', lineHeight: 1.5 }}>
        {hint ?? `Ajoutez des sections (texte, image, vidéo, cartes, témoignages, FAQ, chiffres clés, boutons…), déplacez-les en glissant la poignée ⠿ (ou avec ▲ ▼), copiez-les avec ⧉, et réglez leur fond, leur espacement ou leur ancre dans « ⚙️ Réglages avancés ».
        Elles s'affichent juste avant l'appel à l'action final. Enregistrez le brouillon puis publiez.`}
      </p>
      {blocks.length === 0 && <p style={{ fontSize: '.82rem', color: '#a8a29e', margin: '0 0 .75rem' }}>Aucun bloc pour le moment.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '.6rem', marginBottom: '.9rem' }}>
        {blocks.map((b, i) => {
          const tpl = BLOCK_TEMPLATES.find(t => t.type === b.type);
          return (
            <div key={b.id}
              onDragOver={e => {
                if (!dragId || dragId === b.id) return;
                e.preventDefault();
                const r = e.currentTarget.getBoundingClientRect();
                const pos = e.clientY < r.top + r.height / 2 ? 'before' : 'after';
                if (over?.id !== b.id || over.pos !== pos) setOver({ id: b.id, pos });
              }}
              onDrop={e => {
                e.preventDefault();
                if (dragId && over) apply(reorderBlocks(blocks, dragId, over.id, over.pos));
                endDrag();
              }}
              style={{
                border: '1.5px solid #ece8e2', borderRadius: '.6rem', padding: '.7rem .8rem', background: 'white',
                opacity: dragId === b.id ? 0.45 : 1,
                boxShadow: over?.id === b.id && dragId !== b.id ? (over.pos === 'before' ? '0 -3px 0 0 #2d5f54' : '0 3px 0 0 #2d5f54') : undefined,
              }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', marginBottom: '.6rem' }}>
                <span
                  draggable
                  role="img"
                  aria-label="Glisser pour déplacer ce bloc"
                  title="Glisser pour déplacer"
                  onDragStart={e => {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', b.id);
                    const card = e.currentTarget.closest('div[style]')?.parentElement;
                    if (card) e.dataTransfer.setDragImage(card, 16, 16);
                    setDragId(b.id);
                  }}
                  onDragEnd={endDrag}
                  style={{ cursor: 'grab', fontSize: '1.1rem', color: '#a8a29e', userSelect: 'none', padding: '0 .15rem' }}
                >⠿</span>
                <span style={{ fontSize: '.75rem', fontWeight: 700, color: '#a8a29e' }}>{i + 1}</span>
                <span style={{ flex: 1, fontSize: '.85rem', fontWeight: 600 }}>
                  {tpl ? `${tpl.emoji} ${tpl.label}` : b.type}
                  {'badge' in b && b.badge ? ` — ${b.badge}` : ''}
                  {'title' in b && b.title ? ` — ${(b.title as string).slice(0, 40)}` : ''}
                </span>
                <button type="button" aria-label="Monter" onClick={() => apply(moveBlock(blocks, b.id, -1))} style={smallBtn}>▲</button>
                <button type="button" aria-label="Descendre" onClick={() => apply(moveBlock(blocks, b.id, 1))} style={smallBtn}>▼</button>
                <button type="button" aria-label="Dupliquer ce bloc" title="Dupliquer" onClick={() => apply(duplicateBlock(blocks, b.id))} style={smallBtn}>⧉</button>
                <button type="button" aria-label="Supprimer" onClick={() => { if (confirm('Supprimer ce bloc ?')) apply(removeBlock(blocks, b.id)); }} style={{ ...smallBtn, color: '#dc2626' }}>✕</button>
              </div>
              {b.type === 'split' && (
                <>
                  {T('Badge (petit sur-titre)', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre', b.title, v => set(b.id, { title: v }))}
                  {TA('Texte', b.text, v => set(b.id, { text: v }))}
                  {T("Image (URL — via la médiathèque ou collée)", b.image, v => set(b.id, { image: v }), 'https://…')}
                  {ALT(b.id, "Texte alternatif de l'image", b.imageAlt, b.image, b.title, v => set(b.id, { imageAlt: v }))}
                  {T('Bouton (libellé, vide = sans bouton)', b.ctaLabel, v => set(b.id, { ctaLabel: v }))}
                  {T('Bouton (lien)', b.ctaHref, v => set(b.id, { ctaHref: v }), '/contact')}
                  <div style={{ marginBottom: '.5rem' }}>
                    <label style={{ ...lbl, fontSize: '.78rem' }}>Disposition texte / image</label>
                    <select value={b.layout} onChange={e => set(b.id, { layout: e.target.value as 'image-right' | 'image-left' })} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }}>
                      <option value="image-right">Texte à gauche, image à droite</option>
                      <option value="image-left">Image à gauche, texte à droite</option>
                    </select>
                  </div>
                </>
              )}
              {b.type === 'texte' && (
                <>
                  {T('Badge (petit sur-titre)', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA('Texte', b.text, v => set(b.id, { text: v }))}
                  <div style={{ marginBottom: '.5rem' }}>
                    <label style={{ ...lbl, fontSize: '.78rem' }}>Alignement</label>
                    <select value={b.align} onChange={e => set(b.id, { align: e.target.value as 'left' | 'center' })} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }}>
                      <option value="left">À gauche</option>
                      <option value="center">Centré</option>
                    </select>
                  </div>
                </>
              )}
              {b.type === 'image' && (
                <>
                  {T("Image (URL — via la médiathèque ou collée)", b.image, v => set(b.id, { image: v }), 'https://…')}
                  {ALT(b.id, 'Texte alternatif', b.alt, b.image, b.caption, v => set(b.id, { alt: v }))}
                  {T('Légende (vide = sans légende)', b.caption, v => set(b.id, { caption: v }))}
                </>
              )}
              {b.type === 'cta' && (
                <>
                  {T('Titre', b.title, v => set(b.id, { title: v }))}
                  {TA('Texte (vide = sans texte)', b.text, v => set(b.id, { text: v }))}
                  {T('Bouton', b.button, v => set(b.id, { button: v }))}
                  {T('Lien du bouton', b.href, v => set(b.id, { href: v }), '/contact')}
                </>
              )}
              {b.type === 'faq' && (
                <>
                  {T('Badge (petit sur-titre)', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {(Array.isArray(b.items) ? b.items : []).map((it, qi) => {
                    const setItem = (patch: Partial<{ q: string; a: string }>) =>
                      set(b.id, { items: (b.items ?? []).map((x, xi) => (xi === qi ? { ...x, ...patch } : x)) });
                    return (
                      <div key={qi} style={{ border: '1px dashed #d6d3d1', borderRadius: '.5rem', padding: '.55rem .65rem', marginBottom: '.5rem' }}>
                        {T(`Question ${qi + 1}`, it.q, v => setItem({ q: v }))}
                        {TA('Réponse', it.a, v => setItem({ a: v }))}
                        <button type="button" onClick={() => set(b.id, { items: (b.items ?? []).filter((_, xi) => xi !== qi) })}
                          style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '.78rem' }}>Retirer cette question</button>
                      </div>
                    );
                  })}
                  <button type="button" onClick={() => set(b.id, { items: [...(b.items ?? []), { q: '', a: '' }] })}
                    style={{ padding: '.35rem .75rem', border: '1.5px solid #2d5f54', background: 'white', color: '#2d5f54', borderRadius: '.5rem', cursor: 'pointer', fontSize: '.8rem', fontWeight: 600 }}>+ Ajouter une question</button>
                  <p style={{ fontSize: '.74rem', color: '#7a7a7a', margin: '.5rem 0 0', lineHeight: 1.4 }}>
                    Les questions sont déclarées à Google et aux assistants IA. Une seule FAQ par page est idéale ; une question sans réponse n&apos;est pas affichée.
                  </p>
                </>
              )}
              {b.type === 'liste' && (
                <>
                  {T('Badge (petit sur-titre)', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA('Points (un par ligne)', b.text, v => set(b.id, { text: v }))}
                </>
              )}
              {b.type === 'chiffres' && (
                <>
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA("Chiffres (un par ligne : « valeur | libellé »)", b.text, v => set(b.id, { text: v }))}
                  <p style={{ fontSize: '.74rem', color: '#7a7a7a', margin: '0', lineHeight: 1.4 }}>Exemple : « 10 ans | d&apos;expérience en marketing international ». N&apos;indiquez que des chiffres réels.</p>
                </>
              )}
              {b.type === 'citation' && (
                <>
                  {TA('Citation', b.quote, v => set(b.id, { quote: v }))}
                  {T('Auteur (vide = anonyme)', b.author, v => set(b.id, { author: v }))}
                </>
              )}
              {b.type === 'cartes' && (
                <>
                  {T('Badge (petit sur-titre)', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA('Cartes (une par ligne : « emoji | titre | texte »)', b.text, v => set(b.id, { text: v }))}
                  <p style={{ fontSize: '.74rem', color: '#7a7a7a', margin: 0, lineHeight: 1.4 }}>Exemple : « 🌱 | Écoute | Un espace pour dire ce qui compte ». L&apos;emoji est facultatif : « Titre | Texte » fonctionne aussi.</p>
                </>
              )}
              {b.type === 'temoignages' && (
                <>
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA('Témoignages (un par ligne : « texte | prénom, rôle »)', b.text, v => set(b.id, { text: v }))}
                  <p style={{ fontSize: '.74rem', color: '#7a7a7a', margin: 0, lineHeight: 1.4 }}>Seuls de vrais témoignages, avec l&apos;accord de la personne.</p>
                </>
              )}
              {b.type === 'video' && (
                <>
                  {T('Adresse de la vidéo (YouTube ou Vimeo)', b.url, v => set(b.id, { url: v }), 'https://www.youtube.com/watch?v=…')}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {T('Légende (vide = sans légende)', b.caption, v => set(b.id, { caption: v }))}
                  {b.url.trim() && !videoEmbedUrl(b.url) && (
                    <p role="alert" style={{ fontSize: '.78rem', color: '#b42318', margin: 0 }}>Adresse non reconnue : collez un lien https:// de YouTube ou Vimeo. La vidéo ne s&apos;affiche pas tant qu&apos;il est invalide.</p>
                  )}
                </>
              )}
              {b.type === 'bouton' && (
                <>
                  {T('Texte du bouton', b.label, v => set(b.id, { label: v }))}
                  {T('Lien du bouton', b.href, v => set(b.id, { href: v }), '/contact')}
                  <div style={{ marginBottom: '.5rem' }}>
                    <label style={{ ...lbl, fontSize: '.78rem' }}>Alignement</label>
                    <select value={b.align} onChange={e => set(b.id, { align: e.target.value as 'left' | 'center' })} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }}>
                      <option value="center">Centré</option>
                      <option value="left">À gauche</option>
                    </select>
                  </div>
                </>
              )}
              {b.type === 'espace' && (
                <div style={{ marginBottom: '.5rem' }}>
                  <label style={{ ...lbl, fontSize: '.78rem' }}>Hauteur de l&apos;espace</label>
                  <select value={b.size} onChange={e => set(b.id, { size: e.target.value as 'petit' | 'moyen' | 'grand' })} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }}>
                    <option value="petit">Petit</option>
                    <option value="moyen">Moyen</option>
                    <option value="grand">Grand</option>
                  </select>
                </div>
              )}
              {b.type === 'ouverture' && (
                <>
                  {T('Sur-titre (petit texte au-dessus du titre)', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre principal', b.title, v => set(b.id, { title: v }))}
                  {TA('Texte sous le titre', b.text, v => set(b.id, { text: v }))}
                  {T("Image (URL — via la médiathèque ou collée)", b.image, v => set(b.id, { image: v }), '/images/landing/cactus-cerveau-fleuri.webp')}
                  {ALT(b.id, "Texte alternatif de l'image", b.imageAlt, b.image, b.title, v => set(b.id, { imageAlt: v }))}
                  <div style={{ marginBottom: '.5rem' }}>
                    <label style={{ ...lbl, fontSize: '.78rem' }}>Forme de l&apos;image</label>
                    <select value={b.imageShape} onChange={e => set(b.id, { imageShape: e.target.value as 'rond' | 'libre' })} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }}>
                      <option value="libre">Illustration détourée, à droite</option>
                      <option value="rond">Portrait rond, à gauche</option>
                    </select>
                  </div>
                  {T('Bouton principal (libellé, vide = sans bouton)', b.button, v => set(b.id, { button: v }))}
                  {T('Bouton principal (lien)', b.href, v => set(b.id, { href: v }), '/contact')}
                  {T('Second bouton (libellé, vide = sans bouton)', b.button2, v => set(b.id, { button2: v }))}
                  {T('Second bouton (lien)', b.href2, v => set(b.id, { href2: v }), '#programme')}
                  {T('Petite note sous les boutons', b.note, v => set(b.id, { note: v }))}
                </>
              )}
              {b.type === 'bandeau' && (
                <>
                  {T('Sur-titre', b.badge, v => set(b.id, { badge: v }))}
                  {TA('Grande phrase (en italique)', b.quote, v => set(b.id, { quote: v }))}
                  {TA('Texte sous la phrase (vide = sans texte)', b.text, v => set(b.id, { text: v }))}
                </>
              )}
              {b.type === 'etapes' && (
                <>
                  {T('Sur-titre', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA('Introduction (vide = sans introduction)', b.intro, v => set(b.id, { intro: v }))}
                  {TA('Étapes (une par ligne : « titre | texte »)', b.text, v => set(b.id, { text: v }))}
                  <p style={{ fontSize: '.74rem', color: '#7a7a7a', margin: 0, lineHeight: 1.4 }}>Une ligne qui commence par « # » ouvre une phase : « # Phase 1 · Faire le point ». Les étapes sont numérotées automatiquement.</p>
                </>
              )}
              {b.type === 'frise' && (
                <>
                  {T('Sur-titre', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA('Texte au-dessus de la frise (vide = sans texte)', b.intro, v => set(b.id, { intro: v }))}
                  {TA('Étapes de la frise (une par ligne : « date | texte »)', b.text, v => set(b.id, { text: v }))}
                </>
              )}
              {b.type === 'offre' && (
                <>
                  {T('Sur-titre', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre', b.title, v => set(b.id, { title: v }))}
                  {TA('Ce qui est inclus (un point par ligne)', b.text, v => set(b.id, { text: v }))}
                  {T('Prix (vide = sans encadré de prix)', b.price, v => set(b.id, { price: v }), '1 440 €')}
                  {T('Précision sous le prix', b.priceNote, v => set(b.id, { priceNote: v }))}
                  {T('Bouton (libellé, vide = sans bouton)', b.button, v => set(b.id, { button: v }))}
                  {T('Bouton (lien)', b.href, v => set(b.id, { href: v }), '/contact')}
                  {T("Image (URL, vide = sans image)", b.image, v => set(b.id, { image: v }), '/images/landing/cactus-cadeau.webp')}
                  {ALT(b.id, "Texte alternatif de l'image", b.imageAlt, b.image, b.title, v => set(b.id, { imageAlt: v }))}
                </>
              )}
              {b.type === 'liens' && (
                <>
                  {T('Sur-titre', b.badge, v => set(b.id, { badge: v }))}
                  {T('Titre (vide = sans titre)', b.title, v => set(b.id, { title: v }))}
                  {TA('Cartes (une par ligne : « sur-titre | titre | texte | /lien »)', b.text, v => set(b.id, { text: v }))}
                  <p style={{ fontSize: '.74rem', color: '#7a7a7a', margin: 0, lineHeight: 1.4 }}>Exemple : « Particuliers | Happiness Design | 12 séances pour reprendre les rênes | /p/happiness-design ». Une carte sans lien n&apos;est pas affichée.</p>
                </>
              )}
              <details style={{ marginTop: '.6rem', borderTop: '1px dashed #e0dbd5', paddingTop: '.5rem' }}>
                <summary style={{ cursor: 'pointer', fontSize: '.78rem', fontWeight: 600, color: '#2d5f54' }}>
                  ⚙️ Réglages avancés{b.style ? ' (personnalisés)' : ''}
                </summary>
                <div style={{ display: 'grid', gap: '.5rem', marginTop: '.6rem' }}>
                  <div>
                    <label style={{ ...lbl, fontSize: '.78rem' }}>Fond du bloc</label>
                    <select value={b.style?.bg ?? 'auto'} onChange={e => setStyle(b, { bg: e.target.value as BlockBg })} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }}>
                      {BG_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ ...lbl, fontSize: '.78rem' }}>Espacement autour du contenu</label>
                    <select value={b.style?.space ?? 'normal'} onChange={e => setStyle(b, { space: e.target.value as BlockSpace })} style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }}>
                      {SPACE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div style={{ marginBottom: '.5rem' }}>
                    <label style={{ ...lbl, fontSize: '.78rem' }}>Ancre (lien direct vers ce bloc)</label>
                    {/* Champ libre, nettoyé à la sortie : « Mes Tarifs » devient « mes-tarifs » */}
                    <input key={b.style?.anchor ?? ''} defaultValue={b.style?.anchor ?? ''} placeholder="ex. tarifs"
                      onBlur={e => setStyle(b, { anchor: e.target.value })}
                      style={{ ...inp, padding: '.5rem .7rem', fontSize: '.85rem' }} />
                  </div>
                  {b.style?.anchor && <p style={{ fontSize: '.74rem', color: '#7a7a7a', margin: '-.2rem 0 0' }}>Lien à utiliser : <code>#{normalizeAnchor(b.style.anchor)}</code> (ex. dans le menu ou un bouton).</p>}
                  <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', fontSize: '.82rem' }}>
                    <input type="checkbox" checked={!!b.style?.hideMobile} onChange={e => setStyle(b, { hideMobile: e.target.checked })} /> Masquer sur téléphone
                  </label>
                  <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', fontSize: '.82rem' }}>
                    <input type="checkbox" checked={!!b.style?.hideDesktop} onChange={e => setStyle(b, { hideDesktop: e.target.checked })} /> Masquer sur ordinateur
                  </label>
                </div>
              </details>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
        {BLOCK_TEMPLATES.map(t => (
          <button key={t.type} type="button"
            onClick={() => apply([...blocks, blankBlock(t.type as CustomBlockType)])}
            style={{ padding: '.45rem .9rem', background: '#2d5f54', color: 'white', border: 'none', borderRadius: '.5rem', cursor: 'pointer', fontSize: '.82rem', fontWeight: 600 }}>
            + {t.emoji} {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
