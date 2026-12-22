import React from 'react';
import { ArrowRight, Bookmark, Headphones, ImagePlus, Mail } from 'lucide-react';
import {
  AUDIO_SUBCATEGORIES,
  EXAMPLE_ARTICLES,
  HERO_IMAGE,
  RUBRIQUES,
} from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AppRoute } from '../types/editorial';
import { formatFrenchDate } from '../utils/storage';
import { EpistemicTag } from '../components/EpistemicTag';
import { LibraryPlateGraphic } from '../components/Icons';
import { ResilientImage } from '../components/ResilientImage';

interface HomeViewProps {
  onNavigate: (route: AppRoute) => void;
  bookmarks: string[];
  onToggleBookmark: (articleId: string) => void;
  imageOverrides: Record<string, string>;
  onOverrideImage: (key: string, file: File) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  bookmarks,
  onToggleBookmark,
  imageOverrides,
  onOverrideImage,
}) => {
  const leadArticle = EXAMPLE_ARTICLES[0];
  const secondaryArticles = EXAMPLE_ARTICLES.slice(1, 3);
  const archiveArticles = EXAMPLE_ARTICLES.slice(3);

  const heroSrc = imageOverrides['hero'] || HERO_IMAGE;

  const scrollToExplore = () => {
    const el = document.getElementById('explorer-enseignements');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Bannière héroïque contemplative avec la devise exacte */}
      <section className="relative min-h-[76vh] md:min-h-[82vh] flex items-end bg-[#152A1D] overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={heroSrc}
            alt="Baobab africain solitaire dans la savane sahélienne au lever du jour"
            className="w-full h-full object-cover object-center"
            fallbackTitle={fr.site.name}
            priority
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#152A1D]/92 via-[#152A1D]/50 to-[#152A1D]/20"
            aria-hidden="true"
          />
        </div>

        {/* Bouton discret pour tester le remplacement de la photo de bannière */}
        <label
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 inline-flex items-center gap-2 px-3 py-2 bg-[#152A1D]/75 hover:bg-[#152A1D] text-[#FAF7F0] text-[12px] border border-[#FAF7F0]/25 backdrop-blur-xs transition-colors cursor-pointer"
          title="Tester votre propre photographie en aperçu local (non enregistré en ligne)"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#D6B866]" />
          <span className="hidden sm:inline">Tester une image</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onOverrideImage('hero', file);
            }}
          />
        </label>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-12 md:pb-16 lg:pb-20">
          <div className="max-w-3xl space-y-6">
            <p className="text-[12px] sm:text-[13px] tracking-[0.16em] uppercase text-[#E8DCC4]">
              {fr.site.founderCredit}
            </p>

            <h1 className="font-serif font-medium text-[#FAF7F0] text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.08] tracking-[-0.01em]">
              {fr.site.motto}
            </h1>

            <p className="text-[15px] sm:text-[16px] md:text-[17px] text-[#FAF7F0]/90 leading-[1.72] max-w-2xl">
              {fr.site.homeIntro}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToExplore}
                className="inline-flex items-center gap-3 px-6 py-3.5 bg-[#D6B866] hover:bg-[#E8DCC4] text-[#152A1D] text-[13px] font-semibold tracking-[0.09em] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{fr.site.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ view: 'audio' })}
                className="inline-flex items-center gap-2.5 px-5 py-3.5 border border-[#FAF7F0]/40 hover:border-[#FAF7F0] text-[#FAF7F0] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Headphones className="w-4 h-4 text-[#D6B866]" />
                <span>Écouter la voix de l’auteur</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section : Articles récents (hiérarchie éditoriale à 3 niveaux) */}
      <section
        id="explorer-enseignements"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 md:pt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-8 border-b border-[#E8DCC4]">
          <div className="space-y-1.5">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              Publications récentes
            </p>
            <h2 className="font-serif text-[32px] md:text-[40px] leading-tight text-[#1F3D2B]">
              Derniers enseignements
            </h2>
          </div>
          <p className="text-[13px] text-[#4A544C] max-w-sm">
            Les contenus présentés à l’étape 1 sont des <strong>exemples</strong> destinés à être
            modifiés ou supprimés depuis votre tableau de bord à l’étape 2.
          </p>
        </div>

        {/* Niveau 1 : Article principal à la une */}
        <article className="py-10 border-b border-[#E8DCC4] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div
            className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[380px] overflow-hidden bg-[#E8DCC4]/40 cursor-pointer group"
            onClick={() => onNavigate({ view: 'article', slug: leadArticle.slug })}
          >
            <ResilientImage
              src={imageOverrides[leadArticle.id] || leadArticle.image}
              alt={leadArticle.imageAlt}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              fallbackTitle={leadArticle.title}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[12px] text-[#4A544C]">
              <span className="font-medium text-[#6B4A33]">
                {RUBRIQUES.find((r) => r.slug === leadArticle.rubrique)?.title}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatFrenchDate(leadArticle.publishedAt)}</span>
              <span aria-hidden="true">·</span>
              <span>{leadArticle.readingMinutes} min de lecture</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#7F631F] font-medium">Exemple</span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ view: 'article', slug: leadArticle.slug })}
              className="text-left group cursor-pointer"
            >
              <h3 className="font-serif text-[30px] sm:text-[36px] leading-[1.14] text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                {leadArticle.title}
              </h3>
            </button>

            <p className="text-[15px] text-[#4A544C] leading-[1.72]">{leadArticle.introduction}</p>

            <div className="flex flex-wrap gap-2">
              {leadArticle.tags.map((tag) => (
                <EpistemicTag key={tag} kind={tag} compact />
              ))}
            </div>

            <div className="pt-2 flex items-center gap-5">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'article', slug: leadArticle.slug })}
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33] transition-colors cursor-pointer"
              >
                <span>Lire l’article</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onToggleBookmark(leadArticle.id)}
                className="inline-flex items-center gap-1.5 text-[13px] text-[#4A544C] hover:text-[#1F3D2B] transition-colors cursor-pointer"
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={bookmarks.includes(leadArticle.id) ? '#1F3D2B' : 'none'}
                />
                <span>{bookmarks.includes(leadArticle.id) ? 'Enregistré' : 'Favori'}</span>
              </button>
            </div>
          </div>
        </article>

        {/* Niveau 2 : Deux articles secondaires */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 py-10 border-b border-[#E8DCC4]">
          {secondaryArticles.map((article) => {
            const rub = RUBRIQUES.find((r) => r.slug === article.rubrique);
            const saved = bookmarks.includes(article.id);
            return (
              <article key={article.id} className="flex flex-col space-y-4">
                <div
                  className="aspect-[4/3] overflow-hidden bg-[#E8DCC4]/40 cursor-pointer group"
                  onClick={() => onNavigate({ view: 'article', slug: article.slug })}
                >
                  <ResilientImage
                    src={imageOverrides[article.id] || article.image}
                    alt={article.imageAlt}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    fallbackTitle={article.title}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-[#4A544C]">
                  <span className="text-[#6B4A33] font-medium">{rub?.title}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatFrenchDate(article.publishedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#7F631F] font-medium">Exemple</span>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'article', slug: article.slug })}
                  className="text-left group cursor-pointer"
                >
                  <h3 className="font-serif text-[26px] leading-[1.2] text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                    {article.title}
                  </h3>
                </button>

                <p className="text-[15px] text-[#4A544C] leading-relaxed flex-1">
                  {article.subtitle}
                </p>

                <div className="pt-1 flex items-center justify-between gap-4">
                  <EpistemicTag kind={article.primaryTag} compact />
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(article.id)}
                    aria-label={saved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    className="inline-flex items-center gap-1.5 text-[12px] text-[#4A544C] hover:text-[#1F3D2B] cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4" fill={saved ? '#1F3D2B' : 'none'} />
                    <span>{saved ? 'Enregistré' : 'Favori'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Niveau 3 : Lignes d’archives compactes */}
        <div className="divide-y divide-[#E8DCC4]">
          {archiveArticles.map((article) => {
            const rub = RUBRIQUES.find((r) => r.slug === article.rubrique);
            return (
              <button
                key={article.id}
                type="button"
                onClick={() => onNavigate({ view: 'article', slug: article.slug })}
                className="w-full py-6 text-left grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline group cursor-pointer"
              >
                <div className="md:col-span-3 flex items-center gap-2 text-[12px] text-[#6B4A33]">
                  <span className="font-medium">{rub?.title}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#7F631F]">Exemple</span>
                </div>
                <div className="md:col-span-6">
                  <h3 className="font-serif text-[23px] leading-snug text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                    {article.title}
                  </h3>
                </div>
                <div className="md:col-span-3 flex items-center md:justify-end gap-3 text-[12px] text-[#4A544C]">
                  <span className="tabular-nums">{article.readingMinutes} min</span>
                  <ArrowRight className="w-4 h-4 text-[#B8963E] transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Innovation mise en avant : La Voix des Enseignantes Silencieuses */}
      <section className="mt-16 md:mt-24 bg-[#1F3D2B] text-[#FAF7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#D6B866]">
              Espace audio de l’auteur
            </p>
            <h2 className="font-serif text-[34px] md:text-[42px] leading-[1.12] text-[#FAF7F0]">
              {fr.audio.title}
            </h2>
            <p className="text-[15px] text-[#E8DCC4]/90 leading-[1.72]">
              Pensées du jour, minutes botaniques, méditations et carnets vocaux enregistrés
              exclusivement par Maurice BATCHO. La lecture continue pendant votre navigation sur le
              magazine.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'audio' })}
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#FAF7F0] text-[#1F3D2B] hover:bg-[#E8DCC4] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                <span>Ouvrir l’espace audio</span>
              </button>
            </div>
            <p className="text-[12px] text-[#E8DCC4]/75 leading-relaxed">{fr.audio.stageNote}</p>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#E8DCC4]/20 border-t border-b border-[#E8DCC4]/20">
            {AUDIO_SUBCATEGORIES.map((sub) => (
              <button
                key={sub.slug}
                type="button"
                onClick={() => onNavigate({ view: 'audio' })}
                className="w-full py-5 text-left grid grid-cols-12 gap-4 items-baseline group cursor-pointer"
              >
                <span className="col-span-2 sm:col-span-1 text-[13px] font-medium tabular-nums text-[#D6B866]">
                  {sub.number}.
                </span>
                <div className="col-span-10 sm:col-span-10 space-y-1">
                  <h3 className="font-serif text-[23px] text-[#FAF7F0] group-hover:text-[#D6B866] transition-colors">
                    {sub.title}
                  </h3>
                  <p className="text-[14px] text-[#E8DCC4]/80 leading-relaxed">{sub.description}</p>
                </div>
                <ArrowRight className="hidden sm:block col-span-1 w-4 h-4 text-[#D6B866] justify-self-end transition-transform group-hover:translate-x-1" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Les six rubriques */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 md:pt-24">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-8 border-b border-[#E8DCC4]">
          <div className="space-y-1.5">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              Architecture de la revue
            </p>
            <h2 className="font-serif text-[32px] md:text-[40px] leading-tight text-[#1F3D2B]">
              Les six rubriques
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'rubriques' })}
            className="inline-flex items-center gap-2 text-[14px] font-medium text-[#1F3D2B] hover:text-[#6B4A33] cursor-pointer whitespace-nowrap"
          >
            <span>Voir toutes les rubriques</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 pt-10">
          {RUBRIQUES.map((rub) => (
            <button
              key={rub.slug}
              type="button"
              onClick={() => onNavigate({ view: 'rubrique', slug: rub.slug })}
              className="text-left group flex flex-col cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E8DCC4]/40 mb-5">
                {rub.isTypographicPlate ? (
                  <LibraryPlateGraphic className="transition-transform duration-500 group-hover:scale-[1.02]" />
                ) : (
                  <ResilientImage
                    src={imageOverrides[`rubrique-${rub.slug}`] || rub.image}
                    alt={rub.imageAlt}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    fallbackTitle={rub.title}
                  />
                )}
              </div>

              <div className="flex items-baseline gap-2.5">
                <span className="text-[12px] font-semibold tabular-nums text-[#7F631F]">
                  {rub.number}.
                </span>
                <h3 className="font-serif text-[25px] leading-snug text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                  {rub.title}
                </h3>
              </div>
              <p className="mt-2 text-[14px] text-[#4A544C] leading-relaxed">{rub.subtitle}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Aperçu communauté + newsletter (transparent sur l'avancement des étapes) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 md:pt-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-b border-[#E8DCC4]">
          {/* Le Cercle des Curieux */}
          <div className="py-12 lg:pr-12 lg:border-r border-[#E8DCC4] space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
                Dialogue communautaire
              </p>
              <h2 className="font-serif text-[32px] leading-tight text-[#1F3D2B]">
                {fr.cercle.title}
              </h2>
              <p className="text-[15px] text-[#4A544C] leading-[1.72]">
                Un espace calme et modéré où les lecteurs lancent des discussions, posent des
                questions et partagent leurs découvertes autour des plantes, de la science, de la
                philosophie et des savoirs africains.
              </p>
            </div>
            <div className="space-y-3 pt-2">
              <p className="text-[13px] text-[#6B4A33]">{fr.cercle.stageNote}</p>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'cercle' })}
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33] cursor-pointer"
              >
                <span>Découvrir le fonctionnement</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Restons à l'écoute de la nature */}
          <div className="py-12 lg:pl-12 border-t lg:border-t-0 border-[#E8DCC4] space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
                Lettre éditoriale gratuite
              </p>
              <h2 className="font-serif text-[32px] leading-tight text-[#1F3D2B]">
                {fr.newsletter.title}
              </h2>
              <p className="text-[15px] text-[#4A544C] leading-[1.72]">
                {fr.newsletter.description}
              </p>
            </div>
            <div className="space-y-3 pt-2">
              <p className="text-[13px] text-[#6B4A33] inline-flex items-start gap-2">
                <Mail className="w-4 h-4 mt-0.5 shrink-0 text-[#7F631F]" />
                <span>{fr.newsletter.stageNote}</span>
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'charte' })}
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33] cursor-pointer"
                >
                  <span>Voir la charte et les 5 étapes</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
