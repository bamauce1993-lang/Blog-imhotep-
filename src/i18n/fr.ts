import type { EpistemicKind } from '../types/editorial';

/**
 * Dictionnaire principal en français.
 * Structure prévue pour accueillir ultérieurement l'anglais (`en.ts`)
 * et d'autres langues sans modifier la logique des composants.
 */
export const fr = {
  locale: 'fr-FR',
  site: {
    name: 'Les Enseignantes Silencieuses',
    motto: '« La nature enseigne. L’homme apprend à écouter. »',
    founderCredit: 'Fondé et écrit par Maurice BATCHO',
    homeIntro:
      '« Depuis toujours, les plantes accompagnent l’existence humaine. Elles nourrissent, soignent, abritent et inspirent. Mais au-delà de leur utilité biologique, elles constituent une formidable source de réflexion sur la vie, la résilience, la transformation et notre rapport au monde. Bienvenue dans l’univers des enseignantes silencieuses. »',
    primaryCta: 'EXPLORER LES ENSEIGNEMENTS',
    authorBioExact: [
      'Maurice BATCHO est un auteur et passionné de connaissances. À travers Les Enseignantes Silencieuses, il explore les relations entre la nature, les sciences, la philosophie, les savoirs africains et le développement intérieur de l’être humain.',
      'Son ambition est de faire découvrir une autre manière d’observer le monde végétal : non seulement comme une ressource naturelle, mais également comme une source permanente de réflexion, d’apprentissage et de connaissance.',
    ],
  },
  nav: {
    home: 'Accueil',
    rubriques: 'Rubriques',
    audio: 'Audio',
    cercle: 'Cercle',
    author: 'À propos',
    bookmarks: 'Favoris',
    charter: 'Charte & confidentialité',
    search: 'Rechercher',
    searchPlaceholder: 'Rechercher un article, une plante, un thème…',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    openAudio: 'Accéder à l’espace audio',
  },
  epistemicLabels: {
    scientific_fact: {
      label: 'Fait scientifique établi',
      short: 'Fait scientifique',
      description: 'Connaissance botanique ou biologique documentée et largement établie par la communauté scientifique.',
    },
    hypothesis: {
      label: 'Hypothèse ou interprétation',
      short: 'Hypothèse',
      description: 'Piste de réflexion, analogie ou interprétation qui demande prudence et approfondissement.',
    },
    traditional_knowledge: {
      label: 'Savoir traditionnel',
      short: 'Savoir traditionnel',
      description: 'Pratique culturelle, usage ancestral ou transmission orale, distinct d’une preuve clinique démontrée.',
    },
    philosophical_reflection: {
      label: 'Réflexion philosophique',
      short: 'Philosophie',
      description: 'Observation personnelle ou lecture existentielle inspirée par le monde végétal.',
    },
    spiritual_belief: {
      label: 'Croyance ou interprétation spirituelle',
      short: 'Spiritualité',
      description: 'Sensibilité intérieure, symbolisme ou vision spirituelle relevant de la conviction personnelle.',
    },
  } as Record<EpistemicKind, { label: string; short: string; description: string }>,
  disclaimers: {
    exampleBadge: 'Exemple à remplacer',
    medicalTitle: 'Avertissement relatif aux usages médicinaux',
    medicalBody:
      'Les informations botaniques et traditionnelles présentées sur ce site ont une vocation culturelle, éducative et réflexive. Elles ne constituent ni un diagnostic, ni une prescription, ni un avis médical, et ne remplacent jamais la consultation d’un professionnel de santé qualifié.',
  },
  audio: {
    title: 'La Voix des Enseignantes Silencieuses',
    subtitle: 'Espace d’écoute exclusivement alimenté par Maurice BATCHO',
    stageNote:
      'L’enregistrement direct au microphone, le stockage des messages vocaux et l’autorisation de téléchargement par message seront activés à l’étape 4.',
  },
  newsletter: {
    title: 'Restons à l’écoute de la nature',
    description:
      'Lettre gratuite pour recevoir les nouveaux articles, les messages audio, les découvertes botaniques et les réflexions philosophiques.',
    stageNote:
      'Pour éviter toute fausse inscription, le formulaire d’abonnement avec confirmation par e-mail et lien de désabonnement sera relié à un véritable service d’envoi à l’étape 5.',
  },
  cercle: {
    title: 'Le Cercle des Curieux',
    subtitle: 'Espace d’échange et de découvertes entre lecteurs',
    stageNote:
      'Les discussions publiques, la création de sujets et la modération avant publication seront mises en place à l’étape 3, une fois la base de données connectée à l’étape 2.',
  },
  comments: {
    title: 'La Parole aux Lecteurs',
    stageNote:
      'L’espace de commentaires (avec pseudonyme libre ou compte lecteur, réponses, réactions, signalement et modération avant publication) sera activé à l’étape 3.',
  },
} as const;
