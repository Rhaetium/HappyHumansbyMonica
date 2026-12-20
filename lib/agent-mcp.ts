// Serveur MCP minimal (JSON-RPC 2.0 sur HTTP, sans état) pour que Searchable ou un assistant IA compatible MCP
// utilise l'API agent comme des « outils ». Mêmes règles que le REST : jeton Bearer, brouillon uniquement.
export const MCP_PROTOCOL_VERSION = '2025-03-26'

export const MCP_TOOLS = [
  {
    name: 'list_pages',
    description: 'Liste les champs modifiables du site Happy Humans (clé, libellé, type) avec la valeur en ligne (published), le brouillon en attente (draft) et le texte par défaut (default). Le texte affiché est published, sinon default. Les champs de type « list » (FAQ, programmes, témoignages…) et « sections » (ordre et masquage des sections) donnent leur forme attendue (itemFields / sections) et leur contenu actuel (current / currentOrder). La base Supabase est la source de vérité : c\'est ici qu\'on modifie le contenu, jamais dans le code.',
    inputSchema: { type: 'object', properties: { page: { type: 'string', description: 'Limiter à une page, ex. coaching, home, a-propos' } } },
  },
  {
    name: 'update_draft',
    description: 'Propose des modifications pour une page : écrit dans le BROUILLON (rien n’est publié ; Monica relit puis publie dans l’admin). Champs : texte, image (https ou chemin du site), choix, liste (tableau JSON complet, voir itemFields) ou disposition des sections (voir sections). Pas de HTML libre.',
    inputSchema: {
      type: 'object', required: ['page', 'fields'],
      properties: {
        page: { type: 'string', description: 'Ex. coaching' },
        fields: { type: 'object', additionalProperties: { type: ['string', 'array', 'object'] }, description: 'Clé du champ → nouvelle valeur. Texte : { "seo_title": "…" }. Liste : { "faq_questions": [{ "q": "…", "a": "…" }] }. Sections : { "sections_layout": { "order": ["…"], "hidden": ["…"] } }' },
      },
    },
  },
  {
    name: 'list_settings',
    description: 'Liste les réglages modifiables du site (couleurs et thème, logos, forme des boutons, bandeaux, visibilité des pages et indexation, SEO, GEO) avec la valeur actuelle (current), le défaut (default) et une proposition en attente (pending).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'update_settings',
    description: 'Propose des réglages (look, logos, visibilité, SEO…). Mis EN ATTENTE : rien ne change sur le site tant que Monica n\u2019a pas cliqué sur « Publier » dans l\u2019admin. Couleurs en #hex, images en https:// ou chemin du site.',
    inputSchema: {
      type: 'object', required: ['settings'],
      properties: { settings: { type: 'object', additionalProperties: { type: 'string' }, description: 'Clé du réglage → valeur, ex. { "theme_accent": "#c9a96e", "ui_button": "rounded" }' } },
    },
  },
  {
    name: 'hosting_status',
    description: 'Lecture seule : état de l\u2019hébergement du site (Vercel) — projet, dossier racine, branche de production, état du dernier déploiement. À utiliser quand une page du site répond « 404 » ou ne se met pas à jour. Demande que le jeton Vercel soit enregistré dans Connexions → Hébergement.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'redeploy_site',
    description: 'Relance le dernier déploiement de production, avec le même code : aucun nouveau contenu n\u2019est publié. À utiliser seulement après hosting_status, quand le site est cassé ou n\u2019a pas pris une mise à jour. Le dossier racine et les autres réglages se changent dans l\u2019admin (Connexions → Hébergement), pas ici.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_custom_pages',
    description: 'Liste les pages libres du site (adresse /p/…) : titre, adresse, en ligne ou hors ligne. Une page hors ligne n\u2019est visible que dans l\u2019admin.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'create_custom_page',
    description: 'Crée une nouvelle page libre HORS LIGNE (jamais publiée par Claude : Monica la relit puis la met en ligne dans l\u2019admin, Pages libres). Une fois en ligne elle entre automatiquement dans le sitemap et llms.txt ; hors ligne, elle n\u2019y figure pas. Ne reprendre que des faits déjà publiés sur le site, jamais de prix, chiffre ou témoignage inventé.',
    inputSchema: {
      type: 'object', required: ['title'],
      properties: {
        title: { type: 'string', description: 'Titre de la page (120 caractères au plus)' },
        slug: { type: 'string', description: 'Adresse facultative : minuscules, chiffres, tirets. Sinon déduite du titre.' },
        intro: { type: 'string', description: 'Accroche (600 caractères au plus)' },
        seoTitle: { type: 'string', description: 'Titre pour Google (70 caractères au plus)' },
        seoDescription: { type: 'string', description: 'Description pour Google (170 caractères au plus)' },
        blocks: { type: 'array', items: { type: 'object' }, description: 'Blocs de contenu facultatifs (30 au plus), même forme que dans l\u2019admin.' },
      },
    },
  },
  {
    name: 'get_custom_page',
    description: 'Lit une page libre en entier (titre, accroche, SEO, tous les blocs) à partir de son adresse « slug », pour la relire avant de proposer une modification.',
    inputSchema: { type: 'object', required: ['slug'], properties: { slug: { type: 'string', description: 'Adresse de la page, telle que list_custom_pages la donne' } } },
  },
  {
    name: 'update_custom_page',
    description: 'Modifie une page libre HORS LIGNE (titre, accroche, SEO, blocs : seuls les champs donnés changent ; « blocks » remplace la liste entière, donc partir de get_custom_page). Refusé si la page est EN LIGNE : Claude ne change jamais ce que voient les visiteurs, Monica la passe d\u2019abord hors ligne dans l\u2019admin. La page reste hors ligne ; Monica la relit et la met en ligne. Aucun prix, chiffre ou témoignage inventé.',
    inputSchema: {
      type: 'object', required: ['slug'],
      properties: {
        slug: { type: 'string', description: 'Adresse de la page à modifier (elle ne change pas)' },
        title: { type: 'string' }, intro: { type: 'string' }, seoTitle: { type: 'string' }, seoDescription: { type: 'string' },
        blocks: { type: 'array', items: { type: 'object' }, description: 'Liste complète des blocs (30 au plus)' },
      },
    },
  },
  {
    name: 'get_menu_redirects',
    description: 'Lit le menu du site (liens, sous-menus, masqués) et les redirections 301 actuels, ainsi que les propositions déjà en attente de relecture. À appeler avant propose_menu ou propose_redirects pour partir de l\u2019existant.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'propose_menu',
    description: 'Propose un nouveau menu du site, en BROUILLON : rien ne change tant que Monica n\u2019a pas cliqué sur « Publier » (admin, propositions à relire, avant / après en texte clair). La liste COMPLÈTE remplace l\u2019actuelle : partir de get_menu_redirects. 12 liens au plus ; un lien a « label » et « href » (/page ou https://…), ou « dropdownItems » (sous-liens) à la place de href ; « visible » false le masque ; « isCta » true en fait le bouton. Pas de HTML, adresses filtrées.',
    inputSchema: {
      type: 'object', required: ['items'],
      properties: { items: { type: 'array', items: { type: 'object' }, description: 'Les liens du menu, dans l\u2019ordre voulu' } },
    },
  },
  {
    name: 'propose_redirects',
    description: 'Propose la liste des redirections 301 (ancienne adresse → nouvelle), en BROUILLON : rien ne change tant que Monica n\u2019a pas cliqué sur « Publier ». La liste COMPLÈTE remplace l\u2019actuelle : partir de get_menu_redirects. Mêmes contrôles que l\u2019admin : pas de boucle, pas d\u2019adresse réservée, pas de redirection de l\u2019accueil.',
    inputSchema: {
      type: 'object', required: ['rules'],
      properties: { rules: { type: 'array', items: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'] }, description: 'Les redirections { from: "/ancienne", to: "/nouvelle" }' } },
    },
  },
  {
    name: 'list_articles',
    description: 'Liste les articles du blog (titre, adresse, catégorie, en ligne ou brouillon). Utile avant d\u2019en proposer un pour ne pas répéter un sujet.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'create_article',
    description: 'Crée un article de blog en BROUILLON (jamais publié par Claude : Monica le relit, ajoute la photo puis le met en ligne dans l\u2019admin, Articles). Contenu en HTML simple (p, h2, h3, ul, li, a, strong, em) ; suivre le gabarit « une question, un article » : titre = la question, réponse courte au début, trois intertitres, section « Questions fréquentes ». Ne reprendre que des faits déjà publiés, jamais de prix, chiffre ou témoignage inventé ; les compléments à vérifier restent entre [crochets].',
    inputSchema: {
      type: 'object', required: ['title', 'content'],
      properties: {
        title: { type: 'string', description: 'Titre (120 caractères au plus), idéalement la question à laquelle l\u2019article répond' },
        content: { type: 'string', description: 'Corps de l\u2019article en HTML simple' },
        slug: { type: 'string', description: 'Adresse facultative : minuscules, chiffres, tirets. Sinon déduite du titre.' },
        excerpt: { type: 'string', description: 'Résumé (300 caractères au plus)' },
        category: { type: 'string', description: 'Catégorie facultative' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Mots-clés (8 au plus)' },
        seoTitle: { type: 'string', description: 'Titre pour Google (70 caractères au plus)' },
        seoDescription: { type: 'string', description: 'Description pour Google (170 caractères au plus)' },
      },
    },
  },
  {
    name: 'site_kpis',
    description: 'Lecture seule : indicateurs du site — Supabase (articles publiés/brouillons, messages et demandes de réservation, pages en brouillon à relire, dernière modification) et Vercel (derniers déploiements, échecs, durée de construction). Aucun contenu de message, aucune clé. Utile pour un point rapide avant de proposer des modifications.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'search_console_stats',
    description: 'Lecture seule : chiffres réels de Google Search Console (clics, impressions, CTR, position, requêtes et pages les plus vues). Demande que le compte de service soit enregistré dans Connexions → Google Search Console. À utiliser pour décider quoi améliorer ou écrire, puis proposer le changement dans un brouillon.',
    inputSchema: { type: 'object', properties: { days: { type: 'number', description: '7, 28 (défaut) ou 90 jours' } } },
  },
] as const

export type JsonRpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> }
export type McpOutcome = { status: number; body?: unknown }

type Handlers = {
  listPages: (page?: string) => Promise<{ ok: boolean; text: string }>
  updateDraft: (args: unknown) => Promise<{ ok: boolean; text: string }>
  listSettings: () => Promise<{ ok: boolean; text: string }>
  updateSettings: (args: unknown) => Promise<{ ok: boolean; text: string }>
  hostingStatus: () => Promise<{ ok: boolean; text: string }>
  redeploySite: () => Promise<{ ok: boolean; text: string }>
  listCustomPages: () => Promise<{ ok: boolean; text: string }>
  createCustomPage: (args: unknown) => Promise<{ ok: boolean; text: string }>
  getCustomPage: (args: unknown) => Promise<{ ok: boolean; text: string }>
  updateCustomPage: (args: unknown) => Promise<{ ok: boolean; text: string }>
  getMenuRedirects: () => Promise<{ ok: boolean; text: string }>
  proposeMenu: (items: unknown) => Promise<{ ok: boolean; text: string }>
  proposeRedirects: (rules: unknown) => Promise<{ ok: boolean; text: string }>
  listArticles: () => Promise<{ ok: boolean; text: string }>
  createArticle: (args: unknown) => Promise<{ ok: boolean; text: string }>
  siteKpis: () => Promise<{ ok: boolean; text: string }>
  searchConsoleStats: (days?: number) => Promise<{ ok: boolean; text: string }>
}

export async function handleMcp(msg: JsonRpcRequest, h: Handlers): Promise<McpOutcome> {
  const id = msg.id ?? null
  const reply = (result: unknown) => ({ status: 200, body: { jsonrpc: '2.0', id, result } })
  const fail = (code: number, message: string) => ({ status: 200, body: { jsonrpc: '2.0', id, error: { code, message } } })

  if (msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(-32600, 'Requête invalide')
  if (msg.id === undefined) return { status: 202 } // notification (ex. notifications/initialized) : pas de réponse
  switch (msg.method) {
    case 'initialize':
      return reply({
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'happy-humans-cms', version: '1.0.0' },
        instructions: 'Tu modifies le CMS Happy Humans, dont la base Supabase est la source de vérité du contenu : textes, listes, ordre des sections et réglages se changent ici, jamais dans le code du site. Tout est écrit dans le brouillon ; rien n’est publié sans validation de Monica. Commence par list_pages pour voir la valeur actuelle avant de proposer un changement.',
      })
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({ tools: MCP_TOOLS })
    case 'tools/call': {
      const name = msg.params?.name
      const args = msg.params?.arguments
      if (name === 'list_pages') {
        const page = args && typeof args === 'object' && typeof (args as { page?: unknown }).page === 'string' ? (args as { page: string }).page : undefined
        const r = await h.listPages(page)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'update_draft') {
        const r = await h.updateDraft(args)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'list_settings' || name === 'update_settings') {
        const r = name === 'list_settings' ? await h.listSettings() : await h.updateSettings(args)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'hosting_status' || name === 'redeploy_site') {
        const r = name === 'hosting_status' ? await h.hostingStatus() : await h.redeploySite()
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'list_custom_pages' || name === 'create_custom_page') {
        const r = name === 'list_custom_pages' ? await h.listCustomPages() : await h.createCustomPage(args)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'get_custom_page' || name === 'update_custom_page') {
        const r = name === 'get_custom_page' ? await h.getCustomPage(args) : await h.updateCustomPage(args)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'get_menu_redirects' || name === 'propose_menu' || name === 'propose_redirects') {
        const a = (args ?? {}) as Record<string, unknown>
        const r = name === 'get_menu_redirects' ? await h.getMenuRedirects() : name === 'propose_menu' ? await h.proposeMenu(a.items) : await h.proposeRedirects(a.rules)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'list_articles' || name === 'create_article') {
        const r = name === 'list_articles' ? await h.listArticles() : await h.createArticle(args)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'site_kpis') {
        const r = await h.siteKpis()
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      if (name === 'search_console_stats') {
        const d = args && typeof args === 'object' ? (args as { days?: unknown }).days : undefined
        const r = await h.searchConsoleStats(typeof d === 'number' ? d : undefined)
        return reply({ content: [{ type: 'text', text: r.text }], isError: !r.ok })
      }
      return fail(-32602, 'Outil inconnu')
    }
    default:
      return fail(-32601, 'Méthode inconnue')
  }
}
