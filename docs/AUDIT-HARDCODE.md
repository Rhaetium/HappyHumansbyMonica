# Audit « tout est paramétrable » (3 décembre 2026)

Objectif : que Monica règle le site seule (textes, images, logos, look, visibilité), depuis l'admin, en direct sur le site ou par un assistant (MCP). Voici l'état réel du code.

## Ce qui est paramétrable (et protégé par des tests)

| Domaine | Où | Garde-fou |
|---|---|---|
| Textes des pages | Admin → Pages, Ctrl+K, édition en direct | `consistency.test.ts`, `no-hardcoded-text.test.ts` |
| Photos des bandeaux et des sections | Admin et bouton photo en direct (`EditableImage`) | `consistency.test.ts` |
| Illustrations des 7 outils | Admin → Happiness Design, ou en direct | idem |
| Logo (en-tête, pied de page, forme, taille) | Paramètres → Logo, ou éditeur rapide en direct | `site-logo.test.tsx` |
| Couleurs de la marque (vert, fonds, or) | Paramètres → Thème & Couleurs | `theme-colors.test.ts` |
| **Sur-titres et étiquettes dorés** | suivent la « couleur accent » (palette Tailwind `amber` → `--hh-accent`) | `tailwind.config.ts` |
| Polices, tailles, interlignes | Paramètres → Thème | `lib/typography.ts` |
| Fond et halo des bandeaux, visibilité/flou/cadrage des photos | Paramètres → Thème → Photos de fond (curseurs) | `hero-photo.test.ts` |
| Forme des boutons, arrondi des cartes, ombres | Paramètres → Thème | `ui-style.test.ts` |
| Visibilité des pages, SEO, GEO, robots IA | Paramètres | — |
| Menu, redirections, pages libres, articles | Admin | — |

## Corrigé dans cette passe
- Couleurs « amber » (≈ 140 usages) : elles étaient fixes ; elles suivent maintenant la couleur accent du thème.
- Textes gris des pages légales (`#3d3d3d`, `#4a6862`), texte du pied de page (`#a9c4bd`), couleurs du tableau de bord et de Relations : remplacés par des variables du thème.
- Les couleurs du thème sont validées avant d'être injectées dans le CSS (`lib/themes.ts` ignore toute valeur qui n'est pas une couleur).

## Reste en dur (assumé ou à faire)
- **Neutres** (`stone-*`, `gray-*`, `white`) : gris des textes et fonds de cartes ; ils ne suivent pas le thème. À faire si Monica veut un fond de cartes ou un gris de texte réglable.
- **Couleurs « sémantiques »** : bleu / rouge / vert des styles d'attachement (Relations), couleurs des catégories du blog, WhatsApp dans le partage. Elles portent un sens : volontairement fixes.
- **Espacements et tailles de sections** (`py-24`, `max-w-…`) : non réglables.
- **Structure des pages** (ordre et blocs) : réglable pour les pages qui ont « Structure » dans l'admin ; sinon dans le code.
- **Éditeur en direct** : textes, photos et logo y sont modifiables ; les réglages de look (couleurs, boutons, bandeaux) se font dans l'admin ou par MCP, pas encore dans une palette flottante sur la page.

## Assistant / MCP (`/api/agent/mcp`)
Outils : `list_pages`, `update_draft` (textes), `list_settings`, `update_settings` (look, logos, visibilité, SEO, GEO). Tout est **mis en attente** : Monica relit et publie dans Visibilité SEO & IA → « Propositions à relire ». Jamais accessibles à l'agent : e-mails, réservation, mesure d'audience, connexions, secrets.
