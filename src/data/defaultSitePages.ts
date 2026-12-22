import { HERO_IMAGE, RUBRIQUES } from './editorialContent';
import { fr } from '../i18n/fr';
import type { SitePagesContent } from '../types/siteContent';

export function getDefaultSitePages(): SitePagesContent {
  return {
    home: {
      motto: fr.site.motto,
      founderCredit: fr.site.founderCredit,
      homeIntro: fr.site.homeIntro,
      primaryCta: fr.site.primaryCta,
      heroImage: HERO_IMAGE,
      heroImageAlt: 'Baobab africain solitaire dans la savane sahélienne au lever du jour',
      audioSectionTitle: fr.audio.title,
      audioSectionIntro:
        'Pensées du jour, minutes botaniques, méditations et carnets vocaux enregistrés exclusivement par Maurice BATCHO. La lecture continue pendant votre navigation sur le magazine.',
      cercleIntro:
        'Un espace calme et modéré où les lecteurs lancent des discussions, posent des questions et partagent leurs découvertes autour des plantes, de la science, de la philosophie et des savoirs africains.',
      newsletterTitle: fr.newsletter.title,
      newsletterDescription: fr.newsletter.description,
    },
    auteur: {
      pageTitle: 'Maurice BATCHO',
      subtitle: 'Fondateur de Les Enseignantes Silencieuses',
      portraitUrl: '',
      portraitAlt: 'Portrait de Maurice BATCHO',
      bioParagraphs: [...fr.site.authorBioExact],
      slots: [
        {
          title: 'Biographie détaillée',
          placeholder: 'Section prête à accueillir le parcours et les recherches de l’auteur.',
        },
        {
          title: 'Bibliographie et ouvrages',
          placeholder: 'Bientôt disponible : aucun diplôme ni ouvrage n’est inventé.',
        },
        {
          title: 'Publications et interventions',
          placeholder: 'Articles publiés, conférences et entretiens à venir.',
        },
        {
          title: 'Contact et correspondance',
          placeholder: 'Coordonnées éditoriales bientôt disponibles.',
        },
      ],
    },
    audio: {
      title: fr.audio.title,
      subtitle: fr.audio.subtitle,
      comingSoon: fr.audio.comingSoon,
    },
    cercle: {
      title: fr.cercle.title,
      description:
        'Le salon d’échange général du magazine : proposez des sujets, partagez vos observations végétales et dialoguez autour des sciences, de la philosophie et des savoirs africains. Aucune adresse e-mail n’est demandée ; chaque message est relu avant publication.',
    },
    charte: {
      title: 'Charte éditoriale et politique de confidentialité',
      intro:
        'Principes qui guident la publication des connaissances, la prudence sur les plantes médicinales et le respect des données personnelles des lecteurs.',
      medicalTitle: fr.disclaimers.medicalTitle,
      medicalBody: fr.disclaimers.medicalBody,
      privacyIntro:
        'Ce site ne dépose aucun cookie publicitaire et ne vend aucune donnée personnelle. Les articles ajoutés à vos favoris, le rappel de vos appréciations et signalements ainsi que le délai anti-spam entre deux envois sont enregistrés uniquement localement dans votre navigateur.',
      privacyCommunity:
        'Aucune adresse e-mail n’est demandée pour commenter un article, ouvrir un sujet ou répondre. Seuls le nom ou pseudonyme choisi, le contenu du message et la date d’envoi sont enregistrés dans le dossier privé Google Drive du fondateur afin de permettre la modération avant publication. Si un message est corrigé par la modération, la mention « modifié par la modération » est affichée. Vous pouvez demander la modification ou la suppression d’un message publié auprès de la rédaction.',
    },
    footer: {
      description:
        'Magazine numérique international et bibliothèque vivante du savoir, fondée et écrite par Maurice BATCHO. Édition en français — architecture préparée pour une ouverture multilingue.',
      medicalNote:
        'Les contenus sur les plantes ont une vocation éducative et réflexive ; ils ne remplacent jamais un avis médical.',
    },
    rubriques: RUBRIQUES.map((r) => ({
      slug: r.slug,
      title: r.title,
      subtitle: r.subtitle,
      description: r.description,
      image: r.image || '',
      imageAlt: r.imageAlt,
    })),
  };
}

/**
 * Fusionne prudemment les pages chargées depuis Google Drive avec les valeurs par défaut
 * pour garantir qu'aucun champ manquant ne casse l'affichage.
 */
export function mergeSitePages(remote: Partial<SitePagesContent> | null | undefined): SitePagesContent {
  const defaults = getDefaultSitePages();
  if (!remote || typeof remote !== 'object') return defaults;

  const mergedRubriques = defaults.rubriques.map((def) => {
    const found = Array.isArray(remote.rubriques)
      ? remote.rubriques.find((r) => r && r.slug === def.slug)
      : undefined;
    return found ? { ...def, ...found } : def;
  });

  return {
    home: { ...defaults.home, ...(remote.home || {}) },
    auteur: {
      ...defaults.auteur,
      ...(remote.auteur || {}),
      bioParagraphs:
        Array.isArray(remote.auteur?.bioParagraphs) && remote.auteur.bioParagraphs.length > 0
          ? remote.auteur.bioParagraphs
          : defaults.auteur.bioParagraphs,
      slots:
        Array.isArray(remote.auteur?.slots) && remote.auteur.slots.length > 0
          ? remote.auteur.slots
          : defaults.auteur.slots,
    },
    audio: { ...defaults.audio, ...(remote.audio || {}) },
    cercle: { ...defaults.cercle, ...(remote.cercle || {}) },
    charte: { ...defaults.charte, ...(remote.charte || {}) },
    footer: { ...defaults.footer, ...(remote.footer || {}) },
    rubriques: mergedRubriques,
  };
}
