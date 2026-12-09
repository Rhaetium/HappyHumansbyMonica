# Site vitrine Happy Humans (temporaire)

Site statique, indépendant du site Next.js et du CMS du dépôt : les trois landing pages telles qu'elles ont été conçues
(conférence « 7 outils » sur /entreprises, Happiness Design, Monica), une page d’accueil qui oriente vers les deux offres, la page contact et les mentions légales.

- Branche : `vitrine` (la branche `main` et le site Next.js ne sont pas modifiés).
- Hébergement : un projet Vercel dédié, branche de production `vitrine`, dossier racine `vitrine`, framework « Other »,
  sans commande de build. Le domaine happyhumans.fr est branché sur ce projet.
- Pages : `index.html` (/, accueil à deux cartes : particuliers et entreprises), `entreprises/` (conférence « 7 outils »), `happiness-design/`, `monica/`, `contact/`, `mentions-legales/`. Images dans `images/`,
  polices Fraunces et Figtree hébergées dans `fonts/` (pas de Google Fonts, pas de cookie).
- `vercel.json` : adresses propres, `www.happyhumans.fr` renvoyé vers `happyhumans.fr`, et les anciennes adresses renvoyées vers la page la plus proche. Temporaire (307) pour les pages du site Next.js qui pourraient revenir (coaching, blog, relations, /p/…) ; définitif (308) pour l’ancien site de voyage (destinations, sujets, etc.). Toute autre adresse affiche `404.html`, avec un lien vers l’accueil.
- `llms.txt`, `robots.txt`, `sitemap.xml` : référencement (moteurs de recherche et assistants IA). À mettre à jour à chaque ajout ou retrait de page.
- Mesure d’audience : script Vercel Web Analytics (`/_vercel/insights/script.js`) sur toutes les pages, sans cookie. À activer dans le projet Vercel (onglet Analytics).
- Google Analytics 4 (`G-ZWVFTSVVH3`) : chargé par `consent.js` uniquement après « Tout accepter » dans le bandeau (mode de base : aucun cookie ni requête vers Google avant). Le lien « Gérer les cookies » du pied de page permet de changer d’avis. Le texte des mentions légales (section Cookies) doit rester cohérent avec ce fichier.

Plus tard, ces pages seront intégrées au CMS et au site Next.js ; ce dossier pourra alors être supprimé.
