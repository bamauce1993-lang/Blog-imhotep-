export type RubriqueSlug =
  | 'botanique-et-plantes'
  | 'sagesse-africaine'
  | 'science-et-decouverte'
  | 'philosophie-et-sagesse'
  | 'spiritualite-et-nature'
  | 'bibliotheque';

export type EpistemicKind =
  | 'scientific_fact'
  | 'hypothesis'
  | 'traditional_knowledge'
  | 'philosophical_reflection'
  | 'spiritual_belief';

export type AudioSubSlug =
  | 'pensees-du-jour'
  | 'minute-botanique'
  | 'meditations-philosophiques'
  | 'savoirs-africains'
  | 'carnet-vocal';

export type AppRoute =
  | { view: 'home' }
  | { view: 'rubriques' }
  | { view: 'rubrique'; slug: RubriqueSlug }
  | { view: 'article'; slug: string }
  | { view: 'auteur' }
  | { view: 'audio' }
  | { view: 'cercle' }
  | { view: 'favoris' }
  | { view: 'charte' }
  | { view: 'admin' }
  | { view: 'not-found'; kind: 'article' | 'page' };

export interface Rubrique {
  slug: RubriqueSlug;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  themes: string[];
  image?: string;
  imageAlt: string;
  isAiGenerated?: boolean;
  isTypographicPlate?: boolean;
}

export interface ArticleSection {
  heading: string;
  epistemicTag?: EpistemicKind;
  paragraphs: string[];
  pullQuote?: string;
  figure?: {
    caption: string;
    type: 'photo' | 'baobab-diagram' | 'leaf-venation-diagram';
    image?: string;
    imageAlt?: string;
  };
}

export interface ReferenceSlot {
  label: string;
  note: string;
  isPlaceholder?: boolean;
  url?: string;
}

export interface Article {
  id: string;
  slug: string;
  rubrique: RubriqueSlug;
  title: string;
  subtitle: string;
  introduction: string;
  author: string;
  publishedAt: string;
  readingMinutes: number;
  isExample: boolean;
  isFeatured?: boolean;
  hasMedicinalContext?: boolean;
  primaryTag: EpistemicKind;
  tags: EpistemicKind[];
  keywords: string[];
  image?: string;
  imageAlt: string;
  isAiGenerated?: boolean;
  sections: ArticleSection[];
  references: ReferenceSlot[];
  relatedLinks: { label: string; note: string }[];
  featuredInLibraryNote?: string;
}

export interface AudioSubCategory {
  slug: AudioSubSlug;
  number: string;
  title: string;
  description: string;
  rhythmNote: string;
}

export interface LibrarySlot {
  id: string;
  category: string;
  title: string;
  description: string;
  statusNote: string;
  isExample: boolean;
}

export interface LocalAudioTrack {
  id: string;
  title: string;
  subCategory: AudioSubSlug;
  url: string;
  fileName: string;
  duration?: number;
}
