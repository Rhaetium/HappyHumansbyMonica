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
| Forme des boutons, arrondi des cartes, ombres, **espacement des sections** | Paramètres → Thème, ou panneau **Apparence** en direct | `ui-style.test.ts` |
| **Gris des textes et des fonds** | dérivés de la « couleur texte » (palette Tailwind `stone`/`gray`) ; « blanc » des cartes = couleur des cartes du thème | `lib/themes.ts` (`buildPaletteVars`) |
| Visibilité des pages, SEO, GEO, robots IA | Paramètres | — |
| Menu, redirections, pages libres, articles | Admin | — |

## Corrigé dans cette passe
- Couleurs « amber » (≈ 140 usages) : elles étaient fixes ; elles suivent maintenant la couleur accent du thème.
- Textes gris des pages légales (`#3d3d3d`, `#4a6862`), texte du pied de page (`#a9c4bd`), couleurs du tableau de bord et de Relations : remplacés par des variables du thème.
- Les couleurs du thème sont validées avant d'être injectées dans le CSS (`lib/themes.ts` ignore toute valeur qui n'est pas une couleur).

## Reste en dur (assumé)
- **Couleurs « sémantiques »** : bleu / rouge / vert des styles d'attachement (Relations), couleurs des catégories du blog, WhatsApp dans le partage. Elles portent un sens : volontairement fixes.
- **Texte blanc sur fonds sombres** (`text-white`) : reste blanc, par lisibilité.
- **Dimensions fines** (largeurs maximales, hauteurs des bandeaux, tailles des icônes) : non réglables. L'espacement vertical des sections l'est (Resserré / Normal / Aéré).
- **Structure des pages** (ordre et blocs) : réglable pour les pages qui ont « Structure » dans l'admin ; sinon dans le code.

## En direct sur le site
Bouton ✏️ Éditer : textes, photos, logos (en-tête et pied de page), menu, et panneau **Apparence** (couleurs, boutons, cartes, ombres, espacement, fond et halo des bandeaux, visibilité des photos), avec effet immédiat.

## Assistant / MCP (`/api/agent/mcp`)
Outils : `list_pages`, `update_draft` (textes), `list_settings`, `update_settings` (look, logos, visibilité, SEO, GEO). Tout est **mis en attente** : Monica relit et publie dans Visibilité SEO & IA → « Propositions à relire ». Jamais accessibles à l'agent : e-mails, réservation, mesure d'audience, connexions, secrets.

## Mise à jour : e-mails et métadonnées

- **E-mails automatiques** (confirmation de réservation, de contact, bienvenue newsletter, notification admin) : textes, objets, couleurs et expéditeur newsletter réglables dans Paramètres → Emails automatiques (`lib/email-texts.ts`). Le MCP peut proposer les textes (`email_text_*`), jamais les adresses.
- **Nom de marque** du gabarit de titre (`… | Marque`), `publisher` et `og:siteName` : réglage `site_name`.
- **Page Témoignages** : titre, description et image de partage modifiables (Pages → Témoignages).
- **Titres « introuvable » et « maintenance »** : repris des textes de la page « site » du CMS.
- Reste volontairement dans le code : couleurs sémantiques (erreur/succès), messages d'erreur techniques de l'API.
