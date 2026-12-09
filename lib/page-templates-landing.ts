// Modèles « landing » : les trois pages validées par Monica (conférence « 7 outils », page Monica, Happiness Design),
// construites avec les blocs du CMS. Créées depuis admin → Pages libres → modèle, puis modifiables bloc par bloc.
// Textes repris mot pour mot des maquettes qu'elle a validées ; le tarif d'Happiness Design reste à saisir par elle
// (entre [crochets]) : aucun montant n'est inventé ici. Les couleurs et polices viennent du thème actif (thème « Élan »).

import type { PageTemplate } from './page-templates'

const CALENDLY = 'https://calendly.com/happyhumans-coaching'
const IMG = '/images/landing'

export const LANDING_TEMPLATES: PageTemplate[] = [
  {
    id: 'landing-conference', label: 'Landing — Conférence « 7 outils »', emoji: '🌵',
    description: 'La page de la conférence-atelier pour les équipes et leurs managers, dans le style Élan.',
    slug: 'conference', title: '7 outils pour retrouver son élan dans le changement',
    intro: 'Conférence et atelier pour les équipes et leurs managers.',
    seoTitle: '7 outils pour retrouver son élan dans le changement — Happy Humans',
    seoDescription: 'Conférence de 1 h et atelier interactif de 2 h pour les équipes et leurs managers : sept outils pour retrouver de l’élan face au changement.',
    blocks: [
      {
        type: 'ouverture', badge: 'Conférence + atelier · Pour les équipes et leurs managers',
        title: '7 outils pour retrouver son élan dans le changement',
        text: "IA, guerres, climat : le changement n'est plus une parenthèse, c'est le décor. Et tout s'accélère plus vite qu'on ne digère. Pas seulement tenir bon : retrouver de l'agilité, du sens et même de la joie, face au changement et avec le changement, au travail comme dans la vie. Chaque individu est mieux équipé pour retrouver son élan et l'équipe aussi.",
        note: 'Conférence · 1 h — Atelier interactif · 2 h',
        image: `${IMG}/cactus-cerveau-fleuri.webp`, imageAlt: 'Un cerveau en forme de cactus couvert de fleurs roses', imageShape: 'libre',
        button: 'Réserver 45 minutes pour en parler', href: CALENDLY, button2: 'Voir les 7 outils', href2: '#outils',
      },
      {
        type: 'cartes', badge: 'Ça vous dit quelque chose ?', title: "Le changement ne s'arrête plus. L'élan, si.",
        text: [
          "Le changement s'empile | IA, tensions géopolitiques, climat, budgets : chaque secousse arrive avant que la précédente ne soit digérée. L'équipe s'use à s'adapter, et l'élan s'effrite.",
          "Dans la pièce, il y a un éléphant | Les réunions sont polies : on acquiesce, on prend des notes, et on dit ce qu'on pense vraiment dans le couloir.",
          'Le manager porte tout, seul | Il porte le changement, tient les résultats, et manque d’un espace pour souffler.',
        ].join('\n'),
      },
      {
        type: 'chiffres', title: 'Ce qu’on observe',
        text: [
          '12 % | des salariés européens sont engagés (Europe — Gallup, State of the Global Workplace 2026)',
          '27 → 22 % | engagement des managers dans le monde entre 2024 et 2025 (Monde — Gallup 2026)',
          '6 sur 10 | des salariés français se sentent de simples exécutants (France — Empreinte Humaine–Ipsos bva, mai 2026)',
        ].join('\n'),
      },
      {
        type: 'cartes', badge: 'Ce que l’atelier apporte', title: 'Un autre regard sur le changement, et sur la façon de le vivre',
        text: [
          "Mieux vivre le changement | Une nouvelle perspective sur les événements et sur la façon de les vivre, au travail comme dans la vie perso. Pas juste tenir bon : retrouver de l'agilité, du sens et même de la joie.",
          "Une parole libre, une collaboration fluide | Les non-dits, les tabous et les éléphants dans la pièce se discutent plus librement. L'équipe collabore plus simplement.",
          "Un esprit d'équipe retrouvé | Les collaborateurs se sentent plus impliqués et responsabilisés, et ne laissent plus tout sur les épaules du manager. Le manager se sent soutenu par son équipe, moins seul.",
        ].join('\n'),
      },
      {
        type: 'bandeau', badge: 'Le format',
        quote: "Ce n'est pas une formation. C'est un espace de transformation pour les équipes et leurs managers.",
        text: "Temps 1 — La conférence (1 heure, jusqu'à 15 personnes) : sept outils issus des neurosciences, de la psychologie, de la philosophie et du coaching, pour porter un nouveau regard sur le changement.\nTemps 2 — L'atelier interactif (2 heures, groupes de 5 à 6 personnes) : une trame de team coaching pour mettre les outils en pratique ensemble, libérer la parole et faciliter une façon nouvelle d'échanger au sein de l'équipe qui devient une habitude.",
      },
      {
        type: 'cartes', badge: 'En quoi c’est différent', title: 'Trois différences avec une formation classique',
        text: [
          "Un espace de conversations | Au lieu d'une formation passive et descendante : on organise des conversations, et on ancre l'habitude de parler des choses. L'équipe ne se contente pas d'écouter : elle parle.",
          'Des outils pour toute la vie | Au lieu de compétences propres à un métier : ces outils servent dans la vie professionnelle comme dans la vie personnelle. Chacun les utilisera toute sa vie, comme un upgrade.',
          "Un changement qui devient élan | Au lieu d'un changement qui bloque : l'équipe devient plus autonome, plus agile et plus réactive face au changement. Elle apprend à le transformer, systématiquement, en élan.",
        ].join('\n'),
      },
      {
        type: 'split', title: 'Le changement devient élan.',
        text: "Avant : le changement bloque.\nAprès : le changement devient élan.\n\nIci, on ne transmet pas un contenu. On crée les conditions pour que l'équipe change sa façon de collaborer, et de vivre le changement.",
        image: `${IMG}/cactus-elan-cheval.webp`, imageAlt: 'Un cheval en cactus lancé au galop', layout: 'image-right',
      },
      {
        type: 'etapes', badge: 'Le parcours', title: 'Sept étapes, sept super pouvoirs',
        intro: 'Chaque outil répond à un problème que vivent les équipes, leurs managers et les RH. Neurosciences, psychologie positive, philosophie et coaching : à chaque étape, un pouvoir de plus.',
        text: [
          '# Acte I · Voir clair',
          "Ne croyez pas tout ce que vous pensez | Super pouvoir : le décodeur. En comprenant le fonctionnement de notre cerveau, on reprend la main sur les pensées limitantes : « c'est pas possible, n'essaie pas » est un réflexe naturel, le biais de négativité.",
          "Recalibrer son cerveau pour l'optimisme | Super pouvoir : le radar à possibles. Avec « la liste des 3 choses », 21 jours suffisent pour installer l'habitude de l'optimisme.",
          '# Acte II · Traverser',
          "Le cadeau caché dans la difficulté | Super pouvoir : l'alchimie. On se demande : quel est le cadeau là-dedans ? « Ne pas seulement supporter le nécessaire […] mais l'aimer. » (Nietzsche, Ecce homo)",
          "La liberté est plus proche qu'on ne le pense | Super pouvoir : le cap intérieur. On distingue ce qui dépend de nous de ce qui n'en dépend pas (Épictète, Manuel, §1), et l'on garde son énergie pour ce qui dépend de nous.",
          "Homo risibilis | Super pouvoir : la légèreté lucide. On accueille avec humour le conflit entre ce que l'on veut et ce qui est (Lydia Amir). Plus de légèreté, moins de charge mentale.",
          '# Acte III · Agir',
          "Cultiver l'action | Super pouvoir : le pouvoir d'agir. Prendre la parole, proposer, décider ensemble (Hannah Arendt). Le manager n'est plus seul à tout porter.",
          "V1 ou V2 : à nous de choisir la version que l'on vit | Super pouvoir : le choix de sa version. Les six outils deviennent un filtre : « Ce n'est pas la première fois que je m'attaque à quelque chose de difficile. »",
        ].join('\n'),
        style: { anchor: 'outils' },
      },
      {
        type: 'liste', badge: 'Ce que ça change', title: 'Un impact double : sur chacun, et sur l’équipe',
        text: [
          "Chaque individu est mieux équipé pour retrouver son élan et l'équipe aussi.",
          'La parole se libère : les outils partagés permettent de discuter plus librement des non-dits, des tabous et des éléphants dans la pièce.',
          "La collaboration devient plus fluide, et l'engagement avec elle.",
          "L'esprit d'équipe se retrouve : les collaborateurs s'impliquent et se responsabilisent, le manager est mieux soutenu et moins seul.",
        ].join('\n'),
      },
      { type: 'citation', quote: "Une équipe chamboulée par une fusion-absorption a retrouvé son élan et sa splendeur malgré une année mouvementée.", author: 'Retour d’expérience' },
      {
        type: 'temoignages', title: 'Ce qu’en ont pensé les participants',
        text: [
          'Atypique et inspirante ! | Participant·e à la conférence',
          'Géniale | Participant·e à la conférence',
          'Condensé philosophique et pratique sur les vertus de la prise de recul | Participant·e à la conférence',
        ].join('\n'),
      },
      {
        type: 'cartes', badge: 'Pour qui', title: 'Pour des équipes entières, avec leurs managers',
        text: [
          "RH et QVCT | Vous cherchez une action courte et concrète, qui s'adresse à une équipe entière plutôt qu'à des individus isolés.",
          'Managers de proximité | Vous portez le changement, tenez les résultats, et manquez d’un espace pour souffler avec votre équipe.',
          'Managers récemment nommés | Vous prenez un poste dans un contexte qui bouge, et vous voulez embarquer votre équipe dès le départ.',
        ].join('\n'),
      },
      {
        type: 'cartes', badge: 'Deux formules', title: 'Choisir l’ampleur de l’accompagnement',
        text: [
          "Conférence et atelier | 1 h de conférence (jusqu'à 15 personnes), 2 h d'atelier interactif (groupes de 5 à 6), les 7 outils et une trame de team coaching. Sur devis.",
          "Le suivi individuel, en complément | Un suivi de 3 séances individuelles qui prolonge l'atelier : chacun ancre les outils dans son quotidien. Sur devis.",
        ].join('\n'),
      },
      {
        type: 'split', badge: 'Qui anime', title: 'Monica Schneider',
        text: "Executive coach et praticienne philosophe.\nFormée à l'Academy of Executive Coaching, accréditée EMCC, auprès de clients en Europe et au Royaume-Uni depuis 2020, en français, en anglais et en roumain.\nMaster de pratique philosophique, avec un mémoire sur le bonheur dans l'instabilité de la vie : la boîte à outils de cette conférence en est issue.\n15 ans de marketing et de conduite du changement à l'international, chez Henkel, LVMH et L'Oréal, et en collectivités locales.",
        image: '/monica-schneider.jpg', imageAlt: 'Portrait de Monica Schneider', layout: 'image-left',
        ctaLabel: 'Découvrir mon parcours', ctaHref: '/p/monica',
      },
      {
        type: 'faq', badge: 'Questions fréquentes', title: 'Avant de se lancer',
        items: [
          { q: 'Pour qui est-ce conçu ?', a: 'Pour des équipes et leurs managers, pas pour des individus isolés. Les RH et la QVCT commanditent, les managers et leurs équipes participent ensemble.' },
          { q: 'Combien de personnes, et combien de temps ?', a: "Jusqu'à 15 personnes, sur 3 heures : 1 heure de conférence avec tout le groupe, puis 2 heures d'atelier interactif en sous-groupes de 5 à 6 personnes." },
          { q: 'Comment commencer ?', a: "Par une conversation de 45 minutes, sans engagement, pour comprendre le contexte de votre équipe et imaginer ensemble un atelier adapté. Le tarif est établi sur devis." },
        ],
      },
      { type: 'cta', title: 'Parlons de votre équipe', text: "45 minutes pour comprendre ce dont votre équipe a besoin, et voir ce qu'on peut construire ensemble. Sans engagement.", button: 'Réserver 45 minutes pour en parler', href: CALENDLY },
      {
        type: 'texte', badge: 'Sources des chiffres', align: 'left',
        text: 'Gallup, State of the Global Workplace 2026 (Europe et monde) · Baromètre Empreinte Humaine–Ipsos bva, 16e édition, mai 2026 (France) · Baromètre Ekilibre–OpinionWay, novembre 2026 (France) · Baromètre « Les RH au quotidien » 2026, Éditions Tissot (France) · ADP, change management et charge cognitive, juillet 2026 (France)',
        style: { space: 'compact' },
      },
    ],
  },
  {
    id: 'landing-monica', label: 'Landing — Page Monica', emoji: '🌸',
    description: 'La présentation de Monica (pratique, vision, formation, parcours), dans le style Élan.',
    slug: 'monica', title: 'Monica Schneider',
    intro: 'Executive coach et praticienne philosophe.',
    seoTitle: 'Monica Schneider — executive coach et praticienne philosophe',
    seoDescription: 'Executive coach (EMCC) et praticienne philosophe : coaching, mentoring et conseil philosophique en français, en anglais et en roumain, depuis 2020.',
    blocks: [
      {
        type: 'ouverture', badge: 'Happy Humans · Coaching', title: 'Monica Schneider',
        text: 'Executive coach et praticienne philosophe',
        note: 'Depuis 2020, en Europe et au Royaume-Uni · En français, en anglais et en roumain',
        image: '/monica-schneider.jpg', imageAlt: 'Portrait de Monica Schneider', imageShape: 'rond',
        button: 'Réserver une séance découverte (45 min)', href: CALENDLY, button2: 'Particuliers ou entreprises', href2: '#offres',
      },
      {
        type: 'texte', badge: 'Ma pratique', title: 'Coaching, mentoring et conseil philosophique', align: 'left',
        text: "J'accompagne des clients en Europe et au Royaume-Uni depuis 2020, en anglais, en français et en roumain.\n\nJe suis formée comme executive coach à l'Academy of Executive Coaching (Royaume-Uni) et certifiée EMCC (European Mentoring and Coaching Council).\n\nDans mes coachings, je m'appuie sur des techniques classiques comme le Solution Focused, le coaching co-actif ou la Gestalt, et sur des techniques plus créatives comme les métaphores, la méditation et la visualisation.\n\nDepuis 2022, j'enrichis ma pratique avec des techniques de conseil philosophique : une nouvelle source de changement de perspective pour mes clients.",
      },
      {
        type: 'liste', title: 'J’accompagne mes clients pour…',
        text: [
          'préparer une promotion ;',
          'réussir une prise de poste ;',
          'travailler leur visibilité et leur influence stratégique, tout en restant alignés avec qui ils sont ;',
          'évoluer dans des équipes ou des environnements multiculturels ;',
          'passer d’expert à leader recherché ;',
          'et bien d’autres enjeux.',
        ].join('\n'),
      },
      {
        type: 'texte', badge: 'Mentoring et sparring partner', align: 'left',
        text: "J'accompagne aussi mes clients en mentoring sur le leadership, le management et les environnements multiculturels, ou comme sparring partner pour leurs décisions marketing, stratégiques ou business.",
        style: { space: 'compact' },
      },
      {
        type: 'bandeau', badge: 'Ma vision du coaching',
        quote: "« Le coaching, c'est créer l'espace où la confiance intérieure et la personne authentique peuvent émerger. C'est aider chacun à révéler son potentiel unique : passer du malaise à la clarté, du doute à la confiance, et des sourcils froncés aux déclics et aux sourires qui durent ! »",
        text: "Je crois que chaque nouvelle étape, professionnelle comme personnelle, demande une transformation de son identité. C'est aussi dans cette perspective que j'accompagne mes clients dans leur progression.",
      },
      {
        type: 'cartes', badge: 'Ma formation', title: 'Coaching et pratique philosophique',
        text: [
          "Coaching | Formée à l'Academy of Executive Coaching au Royaume-Uni en 2020, je suis titulaire de l'Executive Coach Diploma et de l'accréditation EMCC.",
          'Conseil philosophique | En 2023, je me suis aussi formée comme praticienne philosophe, avec un master de deux ans. Mon mémoire porte sur le bonheur.',
        ].join('\n'),
      },
      {
        type: 'etapes', title: 'Deux grandes conclusions de ce mémoire',
        text: [
          "Trouver ou créer le bonheur ne suffit pas | Tout se joue dans la façon dont on traverse l'adversité, les obstacles ou l'échec.",
          "Une seule discipline ne suffit pas | Il faut comprendre son cerveau (neurosciences), apprendre à créer son propre bonheur (psychologie positive, life design), reconnaître quand l'inconscient prend le dessus (psychologie classique), entraîner son cerveau à réduire le cortisol (méditation) et questionner ses pensées (pratique philosophique) pour recâbler son cerveau.",
        ].join('\n'),
      },
      {
        type: 'split', title: 'Une boîte à outils',
        text: "J'en ai tiré une boîte à outils de concepts issus de toutes ces disciplines, pour vivre avec plus de joie, de sérénité et d'énergie, même quand la vie ne va pas dans notre sens. Je l'utilise dans mes coachings : une dimension nouvelle que mes clients apprécient.",
        image: `${IMG}/cactus-cerveau-fleuri.webp`, imageAlt: 'Un cerveau-cactus en fleur', layout: 'image-right',
        ctaLabel: 'Découvrir Happiness Design', ctaHref: '/p/happiness-design',
      },
      {
        type: 'frise', badge: 'Mon parcours', title: 'Des marques de beauté à Timișoara, puis Paris',
        intro: "J'ai passé les dix premières années de ma carrière dans le marketing international, le développement produit et le branding, auprès de grandes marques de beauté, dans des groupes comme Henkel, LVMH et L'Oréal, en Allemagne, en France et en Europe de l'Est. On m'a confié une ascension assez rapide, jusqu'au poste de directrice marketing. Ce que je préférais, c'était aider les gens à atteindre leur plein potentiel : c'est ce qui m'a poussée à me former comme executive coach, puis comme praticienne philosophe.\n\nEn parallèle de ma formation de coach, je me suis engagée pour aider ma ville natale, Timișoara, à réaliser son potentiel elle aussi. Nous avons gagné les élections municipales, et j'ai rejoint l'administration comme conseillère du maire, jusqu'en 2024. Depuis 2025, je suis de retour à Paris, où je poursuis l'executive coaching, j'enseigne en école de commerce et je développe Happy Humans.",
        text: [
          '2008 – 2017 | Düsseldorf, Paris, Londres, Zagreb, Bucarest, Belgrade. Marketing international.',
          '2020 | Timișoara. Academy of Executive Coaching. Campagne municipale.',
          '2020 – 2024 | Master en pratique philosophique (2020–2023). Conseillère du maire (2022–2024).',
          '2025 – 2026 | Paris. Happy Humans. Enseignement à l’INSEEC.',
        ].join('\n'),
      },
      {
        type: 'split', badge: 'Ce que mes clients apprécient',
        title: "Mon attitude chaleureuse mais directe, qui les pousse à avancer avec courage, clarté et confiance, ainsi que la diversité des outils que j'utilise.",
        text: '', image: `${IMG}/cactus-en-fleur.webp`, imageAlt: 'Un grand cactus en fleur', layout: 'image-left',
      },
      {
        type: 'liens', badge: 'Travailler ensemble', title: 'Vous êtes…',
        text: [
          'Un particulier | Happiness Design | 12 séances pour reprendre les rênes de votre bonheur, au travail et ailleurs. | /p/happiness-design',
          'Une entreprise | 7 outils pour retrouver son élan dans le changement | Conférence et atelier pour les équipes et leurs managers. | /p/conference',
        ].join('\n'),
        style: { anchor: 'offres' },
      },
      { type: 'cta', title: 'Venir tout entier. Au travail comme dans la vie.', text: 'Commençons par 45 minutes pour faire connaissance.', button: 'Réserver ma séance découverte', href: CALENDLY },
    ],
  },
  {
    id: 'landing-happiness-design', label: 'Landing — Happiness Design', emoji: '🎁',
    description: 'Le programme en 12 séances pour les particuliers, dans le style Élan. Le tarif est à saisir.',
    slug: 'happiness-design', title: 'Happiness Design',
    intro: '12 séances pour reprendre les rênes de votre bonheur, au boulot et ailleurs.',
    seoTitle: 'Happiness Design — 12 séances pour reprendre les rênes de votre bonheur',
    seoDescription: 'Un parcours de coaching en 12 séances sur Zoom avec Monica Schneider : psychologie, méditation, life design et pratique philosophique.',
    blocks: [
      {
        type: 'ouverture', badge: 'Happiness Design · Monica, Happy Humans',
        title: "Tout va bien. Sauf que vous n'y êtes plus.",
        text: '12 séances pour reprendre les rênes de votre bonheur — au boulot et ailleurs.',
        note: 'Sans engagement. Vous repartez avec une première piste, même si vous ne continuez pas.',
        image: `${IMG}/cactus-cerveau-fleuri.webp`, imageAlt: 'Un cerveau-cactus en fleur', imageShape: 'libre',
        button: 'Réserver ma séance découverte (45 min, offerte)', href: CALENDLY,
      },
      {
        type: 'cartes', badge: 'Ça vous parle ?', title: 'Rien de dramatique. Un CV solide, une vie qui tient debout. Et pourtant.',
        text: [
          "« Ça va, mais je ne m'y retrouve plus. » | Les journées s'enchaînent, les objectifs sont tenus, et le sens, lui, s'est fait la malle.",
          "« J'y pense depuis des mois. » | Changer de poste, de rythme, de vie. Vous savez ce qu'il faudrait faire. Quelque chose vous retient.",
          '« Je suis épuisé·e, sans savoir pourquoi. » | Une fatigue qui ne dit pas son nom, au travail comme à la maison.',
        ].join('\n'),
      },
      {
        type: 'split', title: 'Pas juste aller mieux.',
        text: "Aller mieux, c'est bien. Mais le bonheur se joue surtout dans la façon dont on traverse ce qui ne se passe pas comme prévu. Et une seule discipline ne suffit pas pour ça.\n\nHappiness Design assemble six approches dans un seul parcours : psychologie classique, psychologie positive, méditation, coaching, life design et pratique philosophique.",
        image: `${IMG}/cactus-force.webp`, imageAlt: 'Un bras de cactus qui montre sa force', layout: 'image-left',
      },
      {
        type: 'etapes', badge: 'Le programme', title: 'Les 12 étapes',
        intro: 'Une séance toutes les deux semaines, des exercices entre deux, et quatre rendez-vous de suivi pour que ça tienne.',
        text: [
          '# Phase 1 · Faire le point',
          "Comment ça marche + Audit de sa vie | Comprendre comment le cerveau fonctionne, le recalibrer vers l'optimisme, et faire le bilan de votre vie et de votre bonheur.",
          "Audit du boulot | Le même regard sur votre travail, avec le design thinking et les trois types de travail d'Hannah Arendt.",
          'Audit des forces | Repérer les forces qui vous donnent de l’énergie, et lire vos échecs comme des signes de caractère.',
          'Audit Freins | Identifier les forces inconscientes qui dirigent vos actes et vos émotions.',
          "# Phase 2 · Passer à l'acte",
          "Imparfait mais impactant | Accepter l'imperfection et agir maintenant, pour un impact qui compte.",
          "V1/V2 | Apprendre à passer d'une première version à une seconde, et à le refaire.",
          'Les 3 métamorphoses | Une séance, trois transformations, pour consolider tout ce qui précède.',
          "The Child's plan | Un plan de vie qui associe le life design et le « oui » radical de Nietzsche.",
          '# Phase 3 · Ancrer',
          'Suivi 1 | Faire le point sur votre usage des outils et recalibrer.',
          'Suivi 2 | Identifier ce qui bloque encore, et redessiner.',
          'Suivi 3 | À définir ensemble, selon ce dont vous avez besoin.',
          'Suivi 4 | À définir ensemble, selon ce dont vous avez besoin.',
        ].join('\n'),
        style: { anchor: 'programme' },
      },
      {
        type: 'offre', badge: 'Comment ça se passe', title: 'Le parcours complet',
        text: [
          "8 séances d'une heure, une toutes les deux semaines, puis 4 suivis",
          'Sur Zoom, où que vous soyez',
          'Une disponibilité quotidienne sur WhatsApp pour répondre à vos questions si besoin',
          'Des exercices entre les séances, pour que ça vive hors du cabinet',
          'Une séance découverte de 45 minutes, offerte, pour voir si le courant passe',
        ].join('\n'),
        price: '[Tarif du parcours]', priceNote: '8 séances + 4 suivis · Paiement en 3 fois possible',
        button: 'Réserver ma séance découverte', href: CALENDLY,
        image: `${IMG}/cactus-cadeau.webp`, imageAlt: 'Un cadeau en forme de cactus',
      },
      {
        type: 'liste', title: 'À qui s’adresse le coaching avec Monica ?',
        text: [
          "Aux personnes en poste qui ont perdu le fil, qui hésitent à changer, ou qui veulent retrouver de l'élan, au travail comme dans la vie",
          'À ceux qui cherchent leur voie',
          "À ceux qui veulent s'offrir un moment de réflexion pour ne pas se retrouver à 40, 50 ou 60 ans avec l'impression que la vie leur est passée à côté",
        ].join('\n'),
      },
      {
        type: 'texte', badge: 'Ce n’est pas pour vous si…', align: 'left',
        text: "Vous traversez une détresse aiguë ou un burn-out sévère : le coaching n'est alors pas le bon soin, parlez-en d'abord à un médecin ou à un thérapeute.\nLe coaching philosophique n'est pas une thérapie. Il travaille sur vos choix, votre sens et votre action.",
        style: { space: 'compact' },
      },
      {
        type: 'split', badge: 'Qui vous accompagne', title: 'Monica Schneider',
        text: "Monica est executive coach (certification EMCC) et praticienne philosophe, diplômée d'un master en pratique philosophique et d'un certificat de coaching d'équipe.\n\nDix ans de marketing international chez L'Oréal, LVMH et Henkel avant de changer de voie. Elle sait ce que c'est de quitter une belle carrière pour retrouver du sens.\n\nIntervenante à l'INSEEC Paris · Happy Humans est sélectionné par l'incubateur WILLA",
        image: '/monica-schneider.jpg', imageAlt: 'Portrait de Monica Schneider', layout: 'image-left',
        ctaLabel: 'Découvrir mon parcours', ctaHref: '/p/monica',
      },
      {
        type: 'faq', badge: 'Questions fréquentes', title: 'Avant de commencer',
        items: [
          { q: "C'est quoi exactement une séance découverte ?", a: '45 minutes, offertes, pour faire connaissance, poser ce qui vous occupe et voir si le parcours vous convient.' },
          { q: "En quoi est-ce différent d'une thérapie ?", a: "Ici, on travaille sur vos choix, vos blocages d'action et votre projet de vie, avec des outils de coaching et de philosophie pratique. Si vous avez besoin d'un soin, je vous orienterai vers un professionnel de santé." },
          { q: 'Comment se déroulent les séances ?', a: 'Sur Zoom, avec des exercices à faire entre deux séances. Entre les séances, je suis disponible chaque jour sur WhatsApp pour répondre à vos questions si besoin.' },
        ],
      },
      { type: 'cta', title: 'Venir tout entier. Au travail comme dans la vie.', text: 'Commençons par 45 minutes pour voir où vous en êtes.', button: 'Réserver ma séance découverte', href: CALENDLY },
    ],
  },
]
