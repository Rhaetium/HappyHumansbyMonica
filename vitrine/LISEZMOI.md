# Site vitrine Happy Humans (temporaire)

Site statique, indépendant du site Next.js et du CMS du dépôt : les trois landing pages telles qu'elles ont été conçues
(conférence « 7 outils » en accueil, Happiness Design, Monica), la page contact et les mentions légales.

- Branche : `vitrine` (la branche `main` et le site Next.js ne sont pas modifiés).
- Hébergement : un projet Vercel dédié, branche de production `vitrine`, dossier racine `vitrine`, framework « Other »,
  sans commande de build. Le domaine happyhumans.fr est branché sur ce projet.
- Pages : `index.html` (/), `happiness-design/`, `monica/`, `contact/`, `mentions-legales/`. Images dans `images/`,
  polices Fraunces et Figtree hébergées dans `fonts/` (pas de Google Fonts, pas de cookie).
- `vercel.json` : adresses propres et quelques anciennes adresses renvoyées vers leur page (307). Toute autre adresse affiche `404.html`, avec un lien vers l'accueil.

Plus tard, ces pages seront intégrées au CMS et au site Next.js ; ce dossier pourra alors être supprimé.
