'use client';

import { useEffect, useRef, useState } from 'react';
import CarouselBuilderModal from '@/components/cms/CarouselBuilderModal';
import { buildCarouselHtml, buildImageHtml } from '@/lib/carousel-html';
import { suggestAlt } from '@/lib/alt-client';

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  onImageUpload?: (url: string) => void;
};

const TOOLS = [
  { cmd: 'bold',                icon: 'B',   title: 'Gras',             style: { fontWeight: 700 } },
  { cmd: 'italic',              icon: 'I',   title: 'Italique',         style: { fontStyle: 'italic' } },
  { cmd: 'underline',           icon: 'U',   title: 'Soulign\u00e9',   style: { textDecoration: 'underline' } },
  { cmd: 'separator' },
  { cmd: 'h2',                  icon: 'H2',  title: 'Titre 2' },
  { cmd: 'h3',                  icon: 'H3',  title: 'Titre 3' },
  { cmd: 'separator' },
  { cmd: 'insertUnorderedList', icon: '\u2261', title: 'Liste \u00e0 puces' },
  { cmd: 'insertOrderedList',   icon: '1.', title: 'Liste num\u00e9rot\u00e9e' },
  { cmd: 'separator' },
  { cmd: 'createLink',          icon: '\uD83D\uDD17', title: 'Lien' },
  { cmd: 'unlink',              icon: '\uD83D\uDEAB', title: 'Supprimer lien' },
  { cmd: 'separator' },
  { cmd: 'blockquote',          icon: '\u275D', title: 'Citation' },
  { cmd: 'separator' },
  { cmd: 'justifyLeft',         icon: '\u2B05', title: 'Aligner \u00e0 gauche' },
  { cmd: 'justifyCenter',       icon: '\u2194', title: 'Centrer' },
  { cmd: 'justifyRight',        icon: '\u27A1', title: 'Aligner \u00e0 droite' },
  { cmd: 'separator' },
  { cmd: 'highlight',           icon: '\u270E', title: 'Surligner le texte' },
  { cmd: 'color',               icon: 'A',   title: 'Couleur du texte', style: { color: '#2d5f54' } },
  { cmd: 'separator' },
  { cmd: 'table',               icon: '\u25A4', title: 'Ins\u00e9rer un tableau' },
  { cmd: 'hr',                  icon: '\u2014', title: 'Ligne de s\u00e9paration' },
  { cmd: 'button',              icon: '\u25AD', title: 'Bouton (lien mis en avant)' },
  { cmd: 'separator' },
  { cmd: 'carousel',            icon: '\u25A6', title: 'Carrousel photo' },
  { cmd: 'separator' },
  { cmd: 'removeFormat',        icon: '\u2715', title: 'Effacer format' },
  { cmd: 'separator' },
  { cmd: 'undo',                icon: '\u21B6', title: 'Annuler' },
  { cmd: 'redo',                icon: '\u21B7', title: 'R\u00e9tablir' },
  { cmd: 'source',              icon: '</>', title: 'Voir / modifier le HTML' },
] as const;

/** Couleurs proposées : celles de la charte du site, jamais de couleur libre. */
export const EDITOR_COLORS = ['#2d5f54', '#01696f', '#b45309', '#9f1239', '#444444'];
export const EDITOR_HIGHLIGHT = '#fde9c9';

/** Adresse acceptée pour un lien ou un bouton : http(s), mailto, tel, ou chemin interne. */
export function safeEditorHref(raw: string): string {
  const v = (raw || '').trim();
  if (!v) return '';
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(v)) return v;
  if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return '';
  return `https://${v}`;
}

export function buildTableHtml(rows = 3, cols = 3): string {
  const r = Math.min(Math.max(rows, 1), 12);
  const c = Math.min(Math.max(cols, 1), 6);
  const head = `<tr>${'<th>Titre</th>'.repeat(c)}</tr>`;
  const body = `<tr>${'<td>Texte</td>'.repeat(c)}</tr>`.repeat(Math.max(r - 1, 0));
  return `<table><thead>${head}</thead><tbody>${body}</tbody></table><p><br></p>`;
}

function escapeAttr(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function buildButtonHtml(label: string, href: string): string {
  const safe = safeEditorHref(href);
  if (!safe) return '';
  const text = (label || 'En savoir plus').replace(/[<>&]/g, '');
  return `<p style="text-align:center"><a href="${escapeAttr(safe)}" style="display:inline-block;padding:.7rem 1.6rem;border-radius:999px;background:#2d5f54;color:#fff;text-decoration:none;font-weight:600">${text}</a></p>`;
}

export default function RichEditor({
  value,
  onChange,
  placeholder = "Commence \u00e0 \u00e9crire ton article ici\u2026",
  onImageUpload,
}: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtml = useRef(value);
  const savedRangeRef = useRef<Range | null>(null);
  const [showCarouselBuilder, setShowCarouselBuilder] = useState(false);
  const [panel, setPanel] = useState<null | 'link' | 'button' | 'color'>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [sourceMode, setSourceMode] = useState(false);
  const [words, setWords] = useState(0);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
      lastHtml.current = value || '';
    }
    if (editorRef.current) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWords((editorRef.current.textContent || '').trim().split(/\s+/).filter(Boolean).length);
    }
  }, [value]);

  const saveSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();

    if (!editor || !selection || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) {
      return;
    }

    savedRangeRef.current = range.cloneRange();
  };

  const restoreSelection = () => {
    const selection = window.getSelection();

    if (!selection || !savedRangeRef.current) {
      return false;
    }

    selection.removeAllRanges();
    selection.addRange(savedRangeRef.current);
    return true;
  };

  const exec = (cmd: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    saveSelection();
    if (cmd === 'h2' || cmd === 'h3') {
      document.execCommand('formatBlock', false, cmd);
    } else if (cmd === 'blockquote') {
      document.execCommand('formatBlock', false, 'blockquote');
    } else if (cmd === 'createLink') {
      setLinkUrl('');
      setPanel('link');
      return;
    } else if (cmd === 'button') {
      setLinkUrl('');
      setLinkLabel(window.getSelection()?.toString() || '');
      setPanel('button');
      return;
    } else if (cmd === 'color') {
      setPanel(panel === 'color' ? null : 'color');
      return;
    } else if (cmd === 'highlight') {
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand('hiliteColor', false, EDITOR_HIGHLIGHT);
      document.execCommand('styleWithCSS', false, 'false');
    } else if (cmd === 'table') {
      insertHtml(buildTableHtml());
      return;
    } else if (cmd === 'hr') {
      document.execCommand('insertHorizontalRule', false);
    } else if (cmd === 'source') {
      setSourceMode(m => !m);
      return;
    } else if (cmd === 'carousel') {
      setShowCarouselBuilder(true);
      return;
    } else {
      document.execCommand(cmd, false);
    }
    emitChange();
  };

  const emitChange = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    if (html !== lastHtml.current) {
      lastHtml.current = html;
      onChange(html);
    }
    setWords((editorRef.current.textContent || '').trim().split(/\s+/).filter(Boolean).length);
  };

  const applyColor = (color: string) => {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('foreColor', false, color);
    document.execCommand('styleWithCSS', false, 'false');
    setPanel(null);
    emitChange();
  };

  const applyLink = () => {
    const href = safeEditorHref(linkUrl);
    setPanel(null);
    if (!href) return;
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand('createLink', false, href);
    emitChange();
  };

  const applyButton = () => {
    const html = buildButtonHtml(linkLabel, linkUrl);
    setPanel(null);
    if (html) insertHtml(html);
  };

  const insertHtml = (html: string) => {
    const editor = editorRef.current;
    if (!editor || !html) return;

    editor.focus();
    const restored = restoreSelection();
    const inserted = restored ? document.execCommand('insertHTML', false, html) : false;

    if (!inserted) {
      editor.insertAdjacentHTML('beforeend', html);
    }

    emitChange();
    saveSelection();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'articles');
    // Authentification : le cookie de session CMS, envoyé automatiquement (même origine).
    const res = await fetch('/api/cms/media-upload', {
      method: 'POST',
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (data.url) {
      // Description de l'image (« alt ») : utile à Google, aux lecteurs d'écran et si l'image ne s'affiche pas
      // Gemini regarde l'image et propose une phrase, déjà écrite dans la boîte : Monica la garde ou la corrige.
      const suggestion = (await suggestAlt(data.url)).alt;
      let alt = (prompt(
        suggestion
          ? 'Description proposée par l’IA — gardez-la ou corrigez-la (pour Google et l’accessibilité) :'
          : 'Décrivez l’image en quelques mots (pour Google et l’accessibilité) :',
        suggestion,
      ) ?? '').trim();
      if (!alt && !confirm('Aucune description. Insérer l’image sans description ?\n\nOK = insérer sans description · Annuler = en saisir une')) {
        alt = (prompt('Description de l’image :') ?? '').trim();
      }
      insertHtml(buildImageHtml(data.url, alt));
      if (onImageUpload) onImageUpload(data.url);
    } else {
      alert(data.error || 'L’envoi de l’image a échoué.');
    }
    e.target.value = '';
  };

  return (
    <div style={{ border: '1.5px solid #e0dbd5', borderRadius: '.75rem', overflow: 'hidden', background: '#faf9f7' }}>
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: '.25rem',
        padding: '.5rem .75rem', background: 'white',
        borderBottom: '1.5px solid #e8e3dc', alignItems: 'center',
      }}>
        {TOOLS.map((t, i) => {
          if (t.cmd === 'separator') return <span key={i} style={{ width: 1, height: 22, background: '#e0dbd5', margin: '0 .15rem' }} />;
          return (
            <button
              key={t.cmd}
              type="button"
              title={t.title}
              onMouseDown={e => { e.preventDefault(); exec(t.cmd as string); }}
              style={{
                padding: '.3rem .55rem', border: '1px solid transparent',
                borderRadius: '.35rem', background: 'none', cursor: 'pointer',
                fontSize: t.icon.length > 2 ? '.88rem' : '.85rem',
                fontWeight: 600, color: '#444', lineHeight: 1,
                ...(('style' in t ? t.style : {}) || {}),
                transition: 'all .15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#f0ece6')}
              onMouseLeave={e => (e.currentTarget.style.background = 'none')}
            >{t.icon}</button>
          );
        })}
        <span style={{ width: 1, height: 22, background: '#e0dbd5', margin: '0 .15rem' }} />
        <label
          title="Insérer une image"
          onMouseDown={saveSelection}
          style={{ padding: '.3rem .55rem', border: '1px solid transparent', borderRadius: '.35rem', background: 'none', cursor: 'pointer', fontSize: '.88rem', color: '#444', lineHeight: 1 }}
          onMouseEnter={e => (e.currentTarget.style.background = '#f0ece6')}
          onMouseLeave={e => (e.currentTarget.style.background = 'none')}
        >
          🖼️
          <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
        </label>
      </div>

      {panel === 'color' && (
        <div style={{ display: 'flex', gap: '.4rem', padding: '.5rem .75rem', background: '#fff', borderBottom: '1px solid #e8e3dc' }}>
          {EDITOR_COLORS.map(c => (
            <button key={c} type="button" title={c} aria-label={`Couleur ${c}`}
              onMouseDown={e => { e.preventDefault(); applyColor(c); }}
              style={{ width: 24, height: 24, borderRadius: '50%', border: '1px solid #ccc', background: c, cursor: 'pointer' }} />
          ))}
        </div>
      )}
      {(panel === 'link' || panel === 'button') && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem', padding: '.5rem .75rem', background: '#fff', borderBottom: '1px solid #e8e3dc', alignItems: 'center' }}>
          {panel === 'button' && (
            <input value={linkLabel} onChange={e => setLinkLabel(e.target.value)} placeholder="Texte du bouton"
              style={{ padding: '.35rem .6rem', border: '1px solid #d8d2c8', borderRadius: '.4rem', fontSize: '.88rem' }} />
          )}
          <input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} autoFocus placeholder="Adresse : https://… ou /contact"
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); panel === 'link' ? applyLink() : applyButton(); } }}
            style={{ flex: 1, minWidth: 200, padding: '.35rem .6rem', border: '1px solid #d8d2c8', borderRadius: '.4rem', fontSize: '.88rem' }} />
          <button type="button" onClick={panel === 'link' ? applyLink : applyButton}
            style={{ padding: '.35rem .9rem', border: 'none', borderRadius: '.4rem', background: '#2d5f54', color: '#fff', cursor: 'pointer', fontSize: '.85rem' }}>Valider</button>
          <button type="button" onClick={() => setPanel(null)}
            style={{ padding: '.35rem .7rem', border: '1px solid #d8d2c8', borderRadius: '.4rem', background: '#fff', cursor: 'pointer', fontSize: '.85rem' }}>Annuler</button>
        </div>
      )}
      {sourceMode && (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          aria-label="HTML de l'article"
          style={{ width: '100%', minHeight: 320, padding: '1rem', border: 'none', outline: 'none', fontFamily: 'monospace', fontSize: '.85rem', boxSizing: 'border-box' }}
        />
      )}
      <div
        ref={editorRef}
        hidden={sourceMode}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        onMouseUp={saveSelection}
        onKeyUp={saveSelection}
        data-placeholder={placeholder}
        style={{
          minHeight: 320, padding: '1.25rem', outline: 'none',
          fontSize: '1rem', lineHeight: 1.75, color: '#1a1a1a',
          fontFamily: 'system-ui, sans-serif',
        }}
      />

      <div style={{ padding: '.3rem .9rem', fontSize: '.75rem', color: '#8a8378', background: '#fff', borderTop: '1px solid #e8e3dc' }}>
        {words} mot{words > 1 ? 's' : ''}
      </div>

      <style>{`
        [contenteditable] table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
        [contenteditable] th, [contenteditable] td { border: 1px solid #d8d2c8; padding: .45rem .6rem; text-align: left; }
        [contenteditable] th { background: #f3efe8; }
        [contenteditable] hr { border: none; border-top: 1px solid #d8d2c8; margin: 1.5rem 0; }
        [contenteditable]:empty:before { content: attr(data-placeholder); color: #bbb; pointer-events: none; }
        [contenteditable] h2 { font-size: 1.4rem; font-weight: 700; margin: 1.2em 0 .5em; color: #2d5f54; }
        [contenteditable] h3 { font-size: 1.15rem; font-weight: 700; margin: 1em 0 .4em; color: #444; }
        [contenteditable] blockquote { border-left: 3px solid #d4a88a; margin: 1em 0; padding: .5em 1em; background: #faf3ee; color: #666; border-radius: 0 .5rem .5rem 0; font-style: italic; }
        [contenteditable] ul { list-style: disc; padding-left: 1.5em; margin: .5em 0; }
        [contenteditable] ol { list-style: decimal; padding-left: 1.5em; margin: .5em 0; }
        [contenteditable] a { color: #01696f; text-decoration: underline; }
        [contenteditable] img { max-width: 100%; border-radius: .5rem; margin: 1rem 0; }
        [contenteditable] p { margin: .5em 0; }
        [contenteditable] .happyhumans-carousel { margin: 1.4rem 0; border: 1px solid #ece3d8; border-radius: 1rem; overflow: hidden; background: #faf8f5; }
        [contenteditable] .happyhumans-carousel__slide { margin: 0; }
        [contenteditable] .happyhumans-carousel__slide img { margin: 0; width: 100%; display: block; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 0; }
        [contenteditable] .happyhumans-carousel__controls { display: none; }
      `}</style>

      <CarouselBuilderModal
        isOpen={showCarouselBuilder}
        onClose={() => setShowCarouselBuilder(false)}
        onInsert={(urls) => {
          const carouselHtml = buildCarouselHtml(urls);
          insertHtml(carouselHtml);
          setShowCarouselBuilder(false);
        }}
      />
    </div>
  );
}
