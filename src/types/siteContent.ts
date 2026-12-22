import type { RubriqueSlug } from './editorial';

export interface EditableRubriqueContent {
  slug: RubriqueSlug;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  imageAlt: string;
}

export interface EditableAuthorSlot {
  title: string;
  placeholder: string;
}

export interface SitePagesContent {
  home: {
    motto: string;
    founderCredit: string;
    homeIntro: string;
    primaryCta: string;
    heroImage: string;
    heroImageAlt: string;
    audioSectionTitle: string;
    audioSectionIntro: string;
    cercleIntro: string;
    newsletterTitle: string;
    newsletterDescription: string;
  };
  auteur: {
    pageTitle: string;
    subtitle: string;
    portraitUrl: string;
    portraitAlt: string;
    bioParagraphs: string[];
    slots: EditableAuthorSlot[];
  };
  audio: {
    title: string;
    subtitle: string;
    comingSoon: string;
  };
  cercle: {
    title: string;
    description: string;
  };
  charte: {
    title: string;
    intro: string;
    medicalTitle: string;
    medicalBody: string;
    privacyIntro: string;
    privacyCommunity: string;
  };
  footer: {
    description: string;
    medicalNote: string;
  };
  rubriques: EditableRubriqueContent[];
}
