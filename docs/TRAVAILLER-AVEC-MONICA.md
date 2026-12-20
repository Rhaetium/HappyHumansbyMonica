# Travailler avec Monica : le CMS est la source de vérité

À lire avant toute modification demandée par Monica (par un développeur ou par un assistant IA). Le site est conçu pour qu'elle le modifie seule : votre rôle est de lui en donner les moyens, pas de modifier le site à sa place dans le code.

## La règle

**Ce que voit un visiteur vient du CMS.** Le code ne contient que la structure et des valeurs par défaut. Une valeur saisie dans l'admin (table `site_content`, `cms_settings_kv`, pages libres, articles) **remplace** toujours la valeur par défaut du code.

Conséquence à ne jamais oublier : **changer un texte par défaut dans `lib/cms-defaults/` ne change pas le site en ligne si Monica a déjà enregistré ce texte.** Dites-le-lui, ou changez la valeur dans le CMS.

## Que faire selon la demande

| Monica demande… | On fait |
|---|---|
| Changer un texte, une photo | Dans le CMS (Pages, ou Ctrl+K pour trouver le texte). Pas dans le code. |
| Un texte qui n'est pas modifiable | Ajouter le champ : clé dans `lib/cms-defaults/<page>.ts` **et** champ dans `PAGES_CONFIG` (`components/cms/admin/config.ts`). `npm test` dit ce qui manque. |
| Une nouvelle page | Page libre (admin → Contenu → Pages libres, avec un modèle). Pas de nouveau fichier `app/…/page.tsx` sauf besoin technique réel. |
| Un article | Admin → Nouvel article, avec le gabarit (`lib/article-template.ts`). |
| Un réglage (couleur, police, taille, SEO, robots IA…) | Réglage du CMS (`app/api/cms/settings/route.ts` + `SETTINGS_GROUPS`), lu côté serveur. Jamais de constante en dur. |
| Une clé d'API ou un mot de passe | Onglet Connexions (stocké chiffré, préfixe `secret_`). Jamais dans le code, un test, un message ou un fichier. La variable Vercel reste prioritaire. |
| Le menu | Admin → Menu. Pas dans `Header.tsx`. |

## Modifier le site avec Claude (abonnement Pro, sans clé API)

Monica peut demander ses modifications à Claude **sans clé API** : Admin → Connexions → « Claude, Searchable & assistants IA » → *Connecter l'outil*, puis copier dans Claude Desktop (ou Claude Code) la configuration affichée une seule fois. Claude parle alors au serveur MCP du site (`/api/agent/mcp`) avec un jeton qu'elle peut couper à tout moment.

- **Supabase reste la source de vérité** : Claude lit puis écrit le contenu directement dans la base, jamais dans le code. Outils : `list_pages`, `update_draft` (textes, images, choix, **listes** comme la FAQ/les programmes/les témoignages, **ordre et masquage des sections**), `list_settings`, `update_settings`. Si le jeton Vercel est enregistré (Connexions → Hébergement) : `hosting_status` (lecture seule) et `redeploy_site` (relance le dernier déploiement, même code, aucun nouveau contenu) pour réparer un site en « 404 » sans clé dans Claude. `site_kpis` (lecture seule : articles, messages, réservations, brouillons en attente côté Supabase ; déploiements côté Vercel) et `search_console_stats` (clics, impressions, requêtes de Google, après avoir collé le fichier JSON du compte de service dans Connexions → Google Search Console, sans redéploiement). `get_menu_redirects`, `propose_menu` et `propose_redirects` proposent un nouveau menu ou de nouvelles redirections **en brouillon** (Monica relit avant / après et publie dans les propositions à relire). `list_articles` et `create_article` proposent un article de blog **en brouillon** (jamais publié par Claude : Monica le relit, ajoute la photo et le met en ligne dans Articles). `get_custom_page` et `update_custom_page` relisent et retouchent une page libre **hors ligne** (refusé si elle est en ligne). `list_custom_pages` et `create_custom_page` créent une page libre **hors ligne** (jamais publiée par Claude) : Monica la relit et la met en ligne dans Pages libres ; elle entre alors seule dans le sitemap et `llms.txt`.
- **Tout arrive en brouillon** : Monica relit (avant / après, en texte clair) et clique sur *Publier* ou *Rejeter*. Rien ne part en ligne sans elle.
- **Garde-fous** : les listes sont validées contre `LIST_DEFS` (aucun champ inventé, 30 éléments au plus, liens de boutons filtrés par `safeHref`) ; les sections contre `PAGE_SECTIONS` (le bandeau d'ouverture et l'appel à l'action final ne peuvent pas être masqués) ; pas de HTML libre, pas de clés ni de secrets.
- **Ce que Claude ne peut pas faire par ce canal** : ajouter un nouveau champ (une page libre, oui, mais hors ligne). Cela demande une modification du code (voir le tableau ci-dessus) : une branche et une PR que Monica ou son responsable fusionne.

## Aucune migration pour Monica

Monica ne touche jamais à Supabase (ni SQL Editor, ni migration, ni table à créer). Tout ce qu'on ajoute doit se modifier **depuis le CMS** et vivre **dans Supabase**, avec les tables qui existent déjà :

| Besoin | Où le ranger |
|---|---|
| Un texte, une image, un choix | `site_content` : une ligne `(page, block_key, value)` |
| Une liste de cartes, une structure | `site_content` : **un seul champ** dont la valeur est du JSON (comme `faq_questions`, `sections_layout`) |
| Un réglage du site | `cms_settings_kv` : `(key, value)` |
| Un secret | `cms_settings_kv`, préfixe `secret_`, chiffré (onglet Connexions) |
| Un brouillon | `site_content` avec `page = 'draft:<page>'` |

Marche à suivre quand une demande semble exiger du code :
1. Chercher d'abord si un champ ou un JSON de `site_content` / `cms_settings_kv` suffit (c'est presque toujours le cas).
2. Sinon, ajouter le champ dans `lib/cms-defaults/<page>.ts` et `PAGES_CONFIG`, de sorte que Monica le règle ensuite seule dans l'admin (voir le tableau plus haut).
3. Une donnée absente en base retombe toujours sur la valeur par défaut du code : jamais d'erreur ni d'écran blanc si une ligne manque.
4. Une migration SQL n'est acceptable qu'en dernier recours, appliquée par le développeur (jamais demandée à Monica) et déclarée dans `__tests__/cms/no-new-migration.test.ts` avec sa raison. Ce test échoue sinon.

## Les demandes de Monica (issues GitHub)

Monica dépose ses demandes avec le formulaire « Demande de modification du site » (admin → Aide → *Faire une demande de modification*, ou Issues → New issue). Chaque demande porte l'étiquette `demande-monica`.

Pour les traiter : `gh issue list --label demande-monica`, une branche et une PR par demande, `Closes #N` dans la PR (l'issue se ferme à la fusion). Même règles qu'ailleurs : d'abord le CMS, rien sans aperçu si elle l'a coché, pas de fusion sans « fusionne ». Dans la réponse, dire où elle retouche elle-même le résultat.

## Avant de dire « c'est fait »

1. `npx tsc --noEmit`, `npx eslint app components lib __tests__`, `npx vitest run` passent.
2. Ce qui a été modifié l'a été **dans le CMS** (ou, pour du code, que le résultat reste modifiable depuis l'admin).
3. Vérifier dans un navigateur (`npm run dev:mock`, mot de passe `dev-local`) ce que Monica verra.
4. Dire à Monica ce qui a changé, où, et comment le retoucher elle-même.
5. Après un déploiement qui change des pages : lui rappeler de renvoyer le sitemap dans Search Console.

## Garde-fous automatiques

- `__tests__/cms/consistency.test.ts` : chaque texte lu par une page a un champ dans l'admin et une valeur par défaut.
- `__tests__/cms/no-hardcoded-text.test.ts` : aucune phrase française en dur dans une page publique.
- `__tests__/lib/admin-tab-groups.test.ts` et `help-guide.test.ts` : un onglet ajouté doit avoir un thème, et l'aide ne renvoie que vers des onglets existants.

Si un de ces tests échoue, **corrigez le code, pas le test**.

## Ne pas faire

- Fusionner une PR sans que Monica ou son responsable ait dit « fusionne ».
- Inventer un prix, un chiffre, un témoignage ou une certification : les modèles et les articles ne reprennent que des faits déjà publiés, le reste est entre [crochets].
- Demander à Monica d'exécuter une migration ou du SQL dans Supabase (voir « Aucune migration pour Monica »).
- Écrire des secrets dans le dépôt (l'historique les garde même après suppression).
- Contourner les brouillons : les pages historiques passent par « Enregistrer le brouillon » puis « Publier ».

## Où est quoi

- Architecture et règles détaillées : `docs/CMS_ARCHITECTURE.md`.
- Guide pour Monica (pas à pas) : `docs/GUIDE_MONICA.md` et l'onglet **Aide** de l'admin (`lib/help-guide.ts`).
- Déploiement : `docs/DEPLOIEMENT.md`.
- Sauvegarde du contenu : onglet Aide → « Télécharger la sauvegarde » (`/api/cms/export`, sans secrets).
