import type {
  Article,
  AudioSubCategory,
  LibrarySlot,
  ProjectStage,
  Rubrique,
} from '../types/editorial';

export const HERO_IMAGE = '/src/assets/images/hero_baobab_dawn_1797927161115.jpg';

export const RUBRIQUES: Rubrique[] = [
  {
    slug: 'botanique-et-plantes',
    number: '01',
    title: 'Botanique et plantes',
    shortTitle: 'Botanique',
    subtitle: 'Herbes, arbres, racines, fleurs, graines, plantes alimentaires et médicinales',
    description:
      'Observer avec rigueur la morphologie, la diversité et les usages documentés des espèces végétales d’Afrique et d’ailleurs, en distinguant toujours ce qui relève de la botanique établie et ce qui appartient aux usages traditionnels.',
    themes: [
      'Arbres et savanes',
      'Racines et écorces',
      'Plantes alimentaires',
      'Plantes médicinales (approche prudente)',
      'Graines et fleurs',
    ],
    image: '/src/assets/images/rubrique_botanique_1797927162039.jpg',
    imageAlt: 'Feuilles de moringa, racines séchées, calices d’hibiscus et graines de baobab posés sur du lin naturel',
  },
  {
    slug: 'sagesse-africaine',
    number: '02',
    title: 'Sagesse africaine',
    shortTitle: 'Sagesse africaine',
    subtitle: 'Connaissances ancestrales, traditions botaniques, transmission des savoirs, symbolisme',
    description:
      'Recueillir et documenter avec respect les savoirs hérités, la symbolique de l’arbre à palabres et les traditions liées au monde végétal, sans jamais confondre patrimoine culturel et démonstration clinique.',
    themes: [
      'Transmissions orales',
      'Traditions botaniques',
      'Arbres et lieux de mémoire',
      'Symbolisme végétal',
      'Récits du Sahel et des forêts',
    ],
    image: '/src/assets/images/rubrique_sagesse_1797927161266.jpg',
    imageAlt: 'Espace ombragé sous un grand arbre africain avec un tabouret en bois sculpté et une cruche en terre cuite',
  },
  {
    slug: 'science-et-decouverte',
    number: '03',
    title: 'Science et découverte',
    shortTitle: 'Science',
    subtitle: 'Biologie végétale, physiologie, écologie, adaptation et résilience',
    description:
      'Explorer le fonctionnement intime du vivant végétal : gestion de l’eau, croissance, photosynthèse, réseaux racinaires et stratégies d’adaptation aux climats arides ou tropicaux.',
    themes: [
      'Physiologie végétale',
      'Adaptation à la sécheresse',
      'Écologie et sols',
      'Anatomie du bois et des feuilles',
      'Recherches à documenter',
    ],
    image: '/src/assets/images/rubrique_science_1797927164267.jpg',
    imageAlt: 'Coupe transversale d’un tronc révélant les cernes de croissance à côté d’une feuille verte rétroéclairée',
  },
  {
    slug: 'philosophie-et-sagesse',
    number: '04',
    title: 'Philosophie et sagesse',
    shortTitle: 'Philosophie',
    subtitle: 'Leçons de la nature, résilience humaine, transformation intérieure, mission de vie',
    description:
      'Tirer de l’observation patiente des arbres, des saisons et des racines des pistes de réflexion sur la constance, la patience, l’enracinement et la maturation de l’être humain.',
    themes: [
      'Enracinement et patience',
      'Résilience face aux cycles',
      'Transformation intérieure',
      'Rapport au temps',
      'Développement humain',
    ],
    image: '/src/assets/images/rubrique_philosophie_1797927163591.jpg',
    imageAlt: 'Racines anciennes d’un arbre ancrées dans la terre sombre d’une forêt tropicale au lever du jour',
  },
  {
    slug: 'spiritualite-et-nature',
    number: '05',
    title: 'Spiritualité et nature',
    shortTitle: 'Spiritualité',
    subtitle: 'Nature et existence, éléments fondamentaux, harmonie entre l’homme et son environnement',
    description:
      'Accueillir la dimension contemplative que suscite le monde végétal : le silence, le souffle, l’eau, la terre et l’attention portée au vivant, exprimés clairement comme des sensibilités spirituelles ou personnelles.',
    themes: [
      'Contemplation et silence',
      'Eau, terre, air et lumière',
      'Harmonie écologique',
      'Réflexions existentielles',
      'Éthique du respect du vivant',
    ],
    image: '/src/assets/images/rubrique_spiritualite_1797927165336.jpg',
    imageAlt: 'Gouttes de rosée matinale posées sur les nervures d’une large feuille tropicale dans une lumière douce',
  },
  {
    slug: 'bibliotheque',
    number: '06',
    title: 'Bibliothèque',
    shortTitle: 'Bibliothèque',
    subtitle: 'Livres recommandés, auteurs, références scientifiques, documents et ressources',
    description:
      'Un catalogue méthodique destiné à rassembler les ouvrages vérifiés, flores botaniques, sources académiques et documents de référence sélectionnés par Maurice BATCHO.',
    themes: [
      'Ouvrages de botanique',
      'Références ethnobotaniques',
      'Essais philosophiques',
      'Archives et documents',
      'Sources à compléter',
    ],
    imageAlt: 'Planche typographique et botanique représentant la Bibliothèque vivante',
    isTypographicPlate: true,
  },
];

export const EXAMPLE_ARTICLES: Article[] = [
  {
    id: 'ex-baobab-eau-memoire',
    slug: 'le-baobab-et-l-art-silencieux-de-la-reserve',
    rubrique: 'science-et-decouverte',
    title: 'Le baobab et l’art silencieux de la réserve',
    subtitle:
      'Ce que la physiologie d’Adansonia digitata nous apprend sur la patience, l’économie et la traversée des saisons sèches',
    introduction:
      'Dans les paysages ouverts du Sahel et d’une grande partie de l’Afrique subsaharienne, le baobab se dresse comme une architecture vivante. Avant d’en faire un symbole, il mérite d’être observé dans sa réalité biologique la plus simple.',
    author: 'Maurice BATCHO',
    publishedAt: '2026-03-14',
    readingMinutes: 5,
    isExample: true,
    isFeatured: true,
    hasMedicinalContext: true,
    primaryTag: 'scientific_fact',
    tags: ['scientific_fact', 'traditional_knowledge', 'philosophical_reflection'],
    keywords: ['baobab', 'Adansonia digitata', 'Sahel', 'eau', 'adaptation', 'résilience'],
    image: HERO_IMAGE,
    imageAlt: 'Baobab africain majestueux dans la savane au lever du jour',
    sections: [
      {
        heading: '1. Un tronc conçu pour traverser la sécheresse',
        epistemicTag: 'scientific_fact',
        paragraphs: [
          'Le baobab africain (Adansonia digitata) appartient à la famille des Malvacées. Contrairement à de nombreux arbres dont le bois est dense et rigide, son tronc possède des tissus fibreux et riches en parenchyme capables de retenir d’importantes quantités d’eau.',
          'Autre caractéristique remarquable : il perd ses feuilles durant une grande partie de la saison sèche. Cette perte foliaire réduit fortement l’évapotranspiration, permettant à l’arbre de limiter ses pertes hydriques jusqu’au retour des pluies.',
        ],
        figure: {
          caption:
            'Fig. 1 — Schéma illustratif simplifié des principes généraux d’adaptation hydrique (réserve interne du tronc, perte saisonnière des feuilles et réseau racinaire étendu).',
          type: 'baobab-diagram',
        },
      },
      {
        heading: '2. Une présence centrale dans les récits et les usages',
        epistemicTag: 'traditional_knowledge',
        paragraphs: [
          'Dans de nombreuses communautés africaines, le baobab est à la fois repère géographique, lieu de rassemblement et ressource du quotidien. La pulpe de son fruit et ses jeunes feuilles entrent traditionnellement dans l’alimentation dans plusieurs régions.',
          'Certains usages traditionnels évoquent aussi des préparations liées à l’arbre. Ils relèvent du patrimoine culturel et de la transmission orale ; toute application à visée de santé exige vérification scientifique et prudence médicale.',
        ],
      },
      {
        heading: '3. Ce que nous pouvons méditer à son ombre',
        epistemicTag: 'philosophical_reflection',
        paragraphs: [
          'Lorsque la pluie se fait rare, le baobab ne lutte pas contre l’absence d’eau par une agitation inutile. Il se dépouille de l’accessoire pour préserver l’essentiel. Sa silhouette dénudée en saison sèche n’est pas un échec : c’est une discipline de conservation.',
          'Transposée avec mesure à la vie humaine, cette observation invite à reconnaître les périodes où l’on gagne à ralentir, à consolider ses réserves intérieures et à accepter l’apparente aridité avant un nouveau cycle de croissance.',
        ],
        pullQuote:
          'Se dépouiller de ce qui épuise pour traverser une saison difficile n’est pas un renoncement, mais une manière d’honorer la vie qui attend sous l’écorce.',
      },
    ],
    references: [
      {
        label: 'Classification botanique générale : Adansonia digitata L. (Malvaceae)',
        note: 'Emplacement réservé : ajoutez ici une flore ou une publication vérifiée issue de vos lectures.',
        isPlaceholder: true,
      },
      {
        label: 'Source ethnobotanique ou écologique complémentaire',
        note: 'Aucune étude ni référence inventée : à renseigner avec des auteurs, dates et pages vérifiables.',
        isPlaceholder: true,
      },
    ],
    relatedLinks: [
      {
        label: 'Lien externe ou base botanique vérifiée',
        note: 'À ajouter depuis le tableau de bord administrateur (étape 2).',
      },
    ],
  },
  {
    id: 'ex-moringa-feuilles-et-nuance',
    slug: 'observer-le-moringa-entre-botanique-et-usages-traditionnels',
    rubrique: 'botanique-et-plantes',
    title: 'Observer le moringa entre botanique et usages traditionnels',
    subtitle:
      'Comment présenter une plante très connue en séparant avec honnêteté ce qui est alimentaire, traditionnel et scientifiquement vérifié',
    introduction:
      'Parmi les arbres les plus commentés d’Afrique et d’Asie tropicale, Moringa oleifera suscite autant d’intérêt légitime que de promesses exagérées. Une revue exigeante commence toujours par remettre de la clarté dans les mots.',
    author: 'Maurice BATCHO',
    publishedAt: '2026-03-08',
    readingMinutes: 4,
    isExample: true,
    isFeatured: true,
    hasMedicinalContext: true,
    primaryTag: 'traditional_knowledge',
    tags: ['scientific_fact', 'traditional_knowledge', 'hypothesis'],
    keywords: ['moringa', 'Moringa oleifera', 'feuilles', 'nutrition', 'prudence', 'botanique'],
    image: '/src/assets/images/rubrique_botanique_1797927162039.jpg',
    imageAlt: 'Spécimens botaniques dont des feuilles de moringa posées sur un tissu de lin clair',
    sections: [
      {
        heading: '1. Repères botaniques élémentaires',
        epistemicTag: 'scientific_fact',
        paragraphs: [
          'Moringa oleifera est un arbre de taille modeste à croissance rapide, reconnaissable à ses feuilles composées bipennées ou tripennées formées de petites folioles ovales. Il est cultivé dans de nombreuses zones tropicales et subtropicales.',
          'Sur le plan alimentaire, ses feuilles et certaines de ses gousses immatures sont consommées depuis longtemps comme légumes dans diverses traditions culinaires.',
        ],
      },
      {
        heading: '2. Entre popularité et prudence nécessaire',
        epistemicTag: 'hypothesis',
        paragraphs: [
          'Le succès médiatique de certaines plantes favorise parfois des généralisations hâtives : une richesse nutritionnelle mesurée dans un aliment séché ne signifie pas automatiquement un effet thérapeutique démontré contre telle ou telle maladie chez l’être humain.',
          'Dans cet esprit, cet article exemple illustre la méthode éditoriale des Enseignantes Silencieuses : accueillir la curiosité pour les plantes utiles, tout en refusant toute allégation médicale non établie.',
        ],
      },
    ],
    references: [
      {
        label: 'Monographie botanique ou nutritionnelle de référence',
        note: 'Emplacement à compléter avec une source vérifiée (institution, auteur, année).',
        isPlaceholder: true,
      },
    ],
    relatedLinks: [
      {
        label: 'Documentation complémentaire vérifiée',
        note: 'À ajouter lors de la mise en ligne définitive de l’article.',
      },
    ],
  },
  {
    id: 'ex-arbre-a-palabres',
    slug: 'l-ombre-de-l-arbre-et-la-transmission-de-la-parole',
    rubrique: 'sagesse-africaine',
    title: 'L’ombre de l’arbre et la transmission de la parole',
    subtitle:
      'Réflexion sur la manière dont le végétal façonne les espaces d’écoute, de dialogue et de mémoire collective',
    introduction:
      'Avant les salles climatisées et les amphithéâtres, c’est souvent un grand arbre qui offrait le plafond commun d’une communauté. Sa fraîcheur invitait à s’asseoir, à ralentir et à écouter avant de répondre.',
    author: 'Maurice BATCHO',
    publishedAt: '2026-03-02',
    readingMinutes: 4,
    isExample: true,
    isFeatured: true,
    primaryTag: 'traditional_knowledge',
    tags: ['traditional_knowledge', 'philosophical_reflection'],
    keywords: ['arbre à palabres', 'écoute', 'transmission', 'tradition', 'communauté'],
    image: '/src/assets/images/rubrique_sagesse_1797927161266.jpg',
    imageAlt: 'Espace de rassemblement paisible sous un grand arbre africain',
    sections: [
      {
        heading: '1. Un lieu vivant au cœur du village',
        epistemicTag: 'traditional_knowledge',
        paragraphs: [
          'Dans plusieurs sociétés africaines, l’arbre qui rassemble sert traditionnellement d’abri pour les échanges familiaux, les conseils et la transmission des récits entre générations. Son âge même rappelle à chacun qu’il s’inscrit dans une continuité.',
          'Cette coutume varie évidemment d’une région, d’une langue et d’une culture à l’autre : l’Afrique ne parle pas d’une seule voix uniforme, mais d’une remarquable pluralité de traditions botaniques et sociales.',
        ],
      },
      {
        heading: '2. Écouter comme condition du savoir',
        epistemicTag: 'philosophical_reflection',
        paragraphs: [
          'Sous un feuillage large, la parole ne cherche pas d’abord à impressionner ; elle cherche à durer. Peut-être est-ce aussi l’esprit que souhaite cultiver cette revue : un lieu numérique où l’on prend le temps d’observer avant de conclure.',
        ],
        pullQuote:
          'Là où l’arbre offre l’ombre sans rien réclamer en retour, la parole peut apprendre la patience et la mesure.',
      },
    ],
    references: [
      {
        label: 'Ouvrage d’anthropologie ou témoignage oral documenté',
        note: 'Emplacement à compléter avec vos sources et entretiens vérifiés.',
        isPlaceholder: true,
      },
    ],
    relatedLinks: [],
  },
  {
    id: 'ex-racines-croissance-invisible',
    slug: 'le-travail-invisible-des-racines',
    rubrique: 'philosophie-et-sagesse',
    title: 'Le travail invisible des racines',
    subtitle:
      'Pourquoi ce qui stabilise durablement une vie ou une œuvre échappe souvent au regard pressé',
    introduction:
      'Nous admirons volontiers la hauteur d’une cime, l’éclat d’une fleur ou la densité d’un fruit. Nous pensons plus rarement au patient ouvrage souterrain qui rend possible chacune de ces apparitions.',
    author: 'Maurice BATCHO',
    publishedAt: '2026-02-24',
    readingMinutes: 3,
    isExample: true,
    primaryTag: 'philosophical_reflection',
    tags: ['philosophical_reflection', 'scientific_fact'],
    keywords: ['racines', 'patience', 'profondeur', 'constance', 'maturation'],
    image: '/src/assets/images/rubrique_philosophie_1797927163591.jpg',
    imageAlt: 'Racines robustes s’enfonçant dans la terre humide d’une forêt tropicale',
    sections: [
      {
        heading: '1. Ancrage et échanges silencieux',
        epistemicTag: 'scientific_fact',
        paragraphs: [
          'Chez la grande majorité des plantes terrestres, le système racinaire assure à la fois l’ancrage mécanique dans le sol et l’absorption de l’eau ainsi que des minéraux nécessaires à la croissance de la partie aérienne.',
        ],
      },
      {
        heading: '2. Ne pas confondre lenteur et stagnation',
        epistemicTag: 'philosophical_reflection',
        paragraphs: [
          'Dans une époque qui valorise l’effet immédiat, le temps des racines peut sembler frustrant. Pourtant, un projet intellectuel, une connaissance solide ou une transformation intérieure obéissent souvent à la même loi : ce qui n’a pas pris le temps de s’ancrer vacille au premier vent.',
        ],
      },
    ],
    references: [
      {
        label: 'Référence de biologie végétale ou d’essai philosophique',
        note: 'À compléter par l’auteur.',
        isPlaceholder: true,
      },
    ],
    relatedLinks: [],
  },
  {
    id: 'ex-rosee-silence-attention',
    slug: 'la-rosee-du-matin-et-la-qualite-de-presence',
    rubrique: 'spiritualite-et-nature',
    title: 'La rosée du matin et la qualité de présence',
    subtitle:
      'Méditation personnelle sur la délicatesse des phénomènes discrets et le respect du monde vivant',
    introduction:
      'Certains matins, quelques gouttes d’eau rassemblées le long d’une nervure suffisent à interrompre la précipitation intérieure. Cette page relève explicitement du regard contemplatif et de la sensibilité spirituelle.',
    author: 'Maurice BATCHO',
    publishedAt: '2026-02-18',
    readingMinutes: 3,
    isExample: true,
    primaryTag: 'spiritual_belief',
    tags: ['spiritual_belief', 'philosophical_reflection'],
    keywords: ['rosée', 'silence', 'contemplation', 'présence', 'harmonie'],
    image: '/src/assets/images/rubrique_spiritualite_1797927165336.jpg',
    imageAlt: 'Gouttes de rosée lumineuses sur une feuille verte tropicale au matin',
    sections: [
      {
        heading: '1. Habiter un instant sans le saisir',
        epistemicTag: 'spiritual_belief',
        paragraphs: [
          'Pour beaucoup de traditions contemplatives comme pour la simple sensibilité poétique, observer une feuille couverte de rosée éveille un sentiment d’humilité et de gratitude : la vie se déploie avec justesse, bien au-delà de notre agitation.',
          'Cette lecture n’entend rien prouver scientifiquement ; elle témoigne d’une manière intérieure d’habiter la nature avec respect, silence et émerveillement.',
        ],
        figure: {
          caption:
            'Fig. 1 — Schéma d’observation des nervures foliaires, voies de circulation de l’eau et des nutriments.',
          type: 'leaf-venation-diagram',
        },
      },
    ],
    references: [
      {
        label: 'Note de lecture contemplative ou philosophique',
        note: 'Emplacement libre pour citer un texte source que vous aurez vérifié.',
        isPlaceholder: true,
      },
    ],
    relatedLinks: [],
  },
  {
    id: 'ex-methode-bibliotheque',
    slug: 'comment-batir-une-bibliotheque-botanique-fiable',
    rubrique: 'bibliotheque',
    title: 'Comment bâtir une bibliothèque botanique fiable',
    subtitle:
      'Guide d’organisation des futures fiches de lecture, flores de référence et sources scientifiques vérifiées',
    introduction:
      'Une bibliothèque vivante tire sa valeur de l’exactitude de ses références. Cet article exemple sert de modèle éditorial en attendant les premiers ouvrages et documents sélectionnés par Maurice BATCHO.',
    author: 'Maurice BATCHO',
    publishedAt: '2026-02-10',
    readingMinutes: 3,
    isExample: true,
    primaryTag: 'hypothesis',
    tags: ['hypothesis', 'scientific_fact'],
    keywords: ['bibliothèque', 'sources', 'méthode', 'vérification', 'lectures'],
    image: '/src/assets/images/rubrique_science_1797927164267.jpg',
    imageAlt: 'Cernes de croissance d’un tronc ancien et feuille verte rétroéclairée',
    sections: [
      {
        heading: '1. Des critères simples pour chaque référence ajoutée',
        epistemicTag: 'hypothesis',
        paragraphs: [
          'Chaque fiche de la Bibliothèque indiquera clairement le titre exact, le ou les auteurs, l’année de parution, l’éditeur ou l’institution émettrice, ainsi que la nature du document (flore botanique, étude académique, ouvrage d’ethnobotanique ou essai philosophique).',
          'Aucune référence, aucune date et aucune citation ne seront publiées sans avoir été consultées et vérifiées à la source.',
        ],
      },
    ],
    references: [
      {
        label: 'Premier ouvrage recommandé par l’auteur',
        note: 'Emplacement vierge prêt à être renseigné.',
        isPlaceholder: true,
      },
      {
        label: 'Première référence scientifique vérifiée',
        note: 'Emplacement vierge prêt à être renseigné.',
        isPlaceholder: true,
      },
    ],
    relatedLinks: [],
    featuredInLibraryNote: 'Modèle de fiche — aucun livre inventé',
  },
];

export const AUDIO_SUBCATEGORIES: AudioSubCategory[] = [
  {
    slug: 'pensees-du-jour',
    number: '01',
    title: 'Pensées du jour',
    description: 'Courtes réflexions quotidiennes à écouter en quelques instants de silence.',
    rhythmNote: 'Format court · Publication par Maurice BATCHO',
  },
  {
    slug: 'minute-botanique',
    number: '02',
    title: 'La Minute botanique',
    description: 'Petites découvertes précises sur les plantes, les arbres, leurs formes et leurs propriétés connues.',
    rhythmNote: 'Vulgarisation rigoureuse · Étiquetage scientifique',
  },
  {
    slug: 'meditations-philosophiques',
    number: '03',
    title: 'Méditations philosophiques',
    description: 'Messages plus profonds sur la vie, la résilience, le temps et notre rapport à la nature.',
    rhythmNote: 'Format long · Écoute continue',
  },
  {
    slug: 'savoirs-africains',
    number: '04',
    title: 'Savoirs africains',
    description: 'Transmission orale des connaissances, mémoires botaniques et traditions culturelles.',
    rhythmNote: 'Patrimoine oral · Distinct de la preuve clinique',
  },
  {
    slug: 'carnet-vocal',
    number: '05',
    title: 'Carnet vocal de l’auteur',
    description: 'Réflexions spontanées, lectures en cours et découvertes libres de Maurice BATCHO.',
    rhythmNote: 'Enregistrement direct ou import audio (étape 4)',
  },
];

export const LIBRARY_SLOTS: LibrarySlot[] = [
  {
    id: 'lib-1',
    category: 'Botanique & flores africaines',
    title: 'Ouvrage de référence — emplacement réservé',
    description:
      'Espace prêt à accueillir le titre exact, l’auteur, l’année, l’éditeur et la note de lecture de Maurice BATCHO.',
    statusNote: 'À compléter depuis le tableau de bord (étape 2)',
    isExample: true,
  },
  {
    id: 'lib-2',
    category: 'Sciences végétales & écologie',
    title: 'Publication scientifique vérifiée — emplacement réservé',
    description:
      'Aucun article académique ni chiffre n’est inventé : ajoutez ici vos études et synthèses consultées à la source.',
    statusNote: 'À compléter depuis le tableau de bord (étape 2)',
    isExample: true,
  },
  {
    id: 'lib-3',
    category: 'Ethnobotanique & savoirs africains',
    title: 'Ressource culturelle ou archive — emplacement réservé',
    description:
      'Espace dédié aux documents de transmission, monographies locales et travaux ethnobotaniques rigoureux.',
    statusNote: 'À compléter depuis le tableau de bord (étape 2)',
    isExample: true,
  },
  {
    id: 'lib-4',
    category: 'Philosophie & contemplation',
    title: 'Essai recommandé — emplacement réservé',
    description:
      'Notez ici les livres philosophiques ou littéraires qui nourrissent votre dialogue avec le vivant.',
    statusNote: 'À compléter depuis le tableau de bord (étape 2)',
    isExample: true,
  },
];

export const PROJECT_STAGES: ProjectStage[] = [
  {
    number: 1,
    title: 'Design, navigation, accueil, rubriques, articles et page Auteur',
    summary:
      'Identité visuelle, architecture mobile-first, 6 rubriques, articles exemples étiquetés, favoris locaux, partage, impression, recherche et lecteur audio de test.',
    status: 'active',
  },
  {
    number: 2,
    title: 'Base de données, connexion et tableau de bord',
    summary:
      'Authentification sécurisée de l’administrateur, règles de protection des données, éditeur d’articles (brouillon/aperçu/publication) et gestion des images et pages.',
    status: 'upcoming',
  },
  {
    number: 3,
    title: 'Commentaires et Le Cercle des Curieux',
    summary:
      'Espace « La Parole aux Lecteurs » sous chaque article, forum « Le Cercle des Curieux », réactions, signalements et modération avant publication.',
    status: 'upcoming',
  },
  {
    number: 4,
    title: 'Espace audio complet',
    summary:
      'Enregistrement microphone, import de fichiers audio, préécoute, édition, autorisation de téléchargement par message et écoute persistante.',
    status: 'upcoming',
  },
  {
    number: 5,
    title: 'Newsletter, statistiques, SEO et finitions',
    summary:
      'Envoi réel d’e-mails avec confirmation et désabonnement, tableau de bord de fréquentation, plan du site et préparation multilingue.',
    status: 'upcoming',
  },
];
