import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, ImagePlus } from 'lucide-react';
import { LIBRARY_SLOTS, RUBRIQUES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AppRoute, Article, EpistemicKind, RubriqueSlug } from '../types/editorial';
import type { SitePagesContent } from '../types/siteContent';
import { routeToPath } from '../utils/routes';
import { formatFrenchDate } from '../utils/storage';
import { EpistemicTag } from '../components/EpistemicTag';
import { LibraryPlateGraphic } from '../components/Icons';
import { ResilientImage } from '../components/ResilientImage';

interface RubriqueViewProps {
  articles: Article[];
  slug: RubriqueSlug;
  onNavigate: (route: AppRoute) => void;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  imageOverrides: Record<string, string>;
  onOverrideImage: (key: string, file: File) => void;
  sitePages?: SitePagesContent;
}

const ALL_KINDS: EpistemicKind[] = [
  'scientific_fact',
  'hypothesis',
  'traditional_knowledge',
  'philosophical_reflection',
  'spiritual_belief',
];

export const RubriqueView: React.FC<RubriqueViewProps> = ({
  articles: allArticles,
  slug,
  onNavigate,
  bookmarks,
  onToggleBookmark,
  imageOverrides,
  onOverrideImage,
  sitePages,
}) => {
  const [selectedKind, setSelectedKind] = useState<'all' | EpistemicKind>('all');
  const baseRubrique = RUBRIQUES.find((r) => r.slug === slug) || RUBRIQUES[0];
  const override = sitePages?.rubriques.find((r) => r.slug === baseRubrique.slug);
  const rubrique = {
    ...baseRubrique,
    title: override?.title || baseRubrique.title,
    subtitle: override?.subtitle || baseRubrique.subtitle,
    description: override?.description || baseRubrique.description,
    image: override?.image || baseRubrique.image,
    imageAlt: override?.imageAlt || baseRubrique.imageAlt,
    isTypographicPlate: override?.image ? false : baseRubrique.isTypographicPlate,
  };

  // Réinitialise le filtre sur « Tous » à chaque changement de rubrique
  useEffect(() => {
    setSelectedKind('all');
  }, [slug]);

  const articles = useMemo(() => {
    const base = allArticles.filter((a) => a.rubrique === rubrique.slug);
    if (selectedKind === 'all') return base;
    return base.filter((a) => a.tags.includes(selectedKind));
  }, [allArticles, rubrique.slug, selectedKind]);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  const rubOverridden = Boolean(
    imageOverrides[`rubrique-${rubrique.slug}`] ||
      (override?.image && override.image !== baseRubrique.image)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 space-y-14">
      <div>
        <a
          href="/rubriques"
          onClick={(e) => handleLink(e, { view: 'rubriques' })}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#6B4A33] hover:text-[#1F3D2B]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Toutes les rubriques</span>
        </a>
      </div>

      {/* Présentation visuelle de la rubrique */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-12 border-b border-[#E8DCC4]">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-[12px] tracking-[0.14em] uppercase text-[#7F631F]">
            Rubrique {rubrique.number}
          </p>
          <h1 className="font-serif text-[38px] md:text-[52px] leading-[1.08] text-[#1F3D2B]">
            {rubrique.title}
          </h1>
          <p className="font-serif italic text-[20px] text-[#6B4A33] leading-snug">
            {rubrique.subtitle}
          </p>
          <p className="text-[15px] text-[#4A544C] leading-[1.72] max-w-xl">
            {rubrique.description}
          </p>
          <p className="text-[13px] text-[#4A544C] pt-1">
            <strong className="text-[#1F3D2B] font-medium">Thèmes abordés :</strong>{' '}
            {rubrique.themes.join(' · ')}
          </p>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-2">
          <div className="relative aspect-[4/3] lg:flex-1 lg:min-h-[340px] overflow-hidden bg-[#E8DCC4]/40">
            {rubrique.isTypographicPlate ? (
              <LibraryPlateGraphic />
            ) : (
              <>
                <ResilientImage
                  src={imageOverrides[`rubrique-${rubrique.slug}`] || rubrique.image}
                  alt={rubrique.imageAlt}
                  className="w-full h-full object-cover"
                  fallbackTitle={rubrique.title}
                  priority
                />
                {import.meta.env.DEV && (
                  <label
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#152A1D]/90 hover:bg-[#152A1D] text-[#FAF7F0] text-[12px] cursor-pointer"
                    title="Mode développement : tester une image locale"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#D6B866]" />
                    <span>Tester une image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onOverrideImage(`rubrique-${rubrique.slug}`, file);
                      }}
                    />
                  </label>
                )}
              </>
            )}
          </div>
          {rubrique.isAiGenerated && !rubOverridden && (
            <p className="text-[11px] text-[#4A544C] italic">{fr.disclaimers.aiImageCredit}</p>
          )}
        </div>
      </header>

      {/* Filtre par nature du savoir */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <h2 className="font-serif text-[28px] text-[#1F3D2B]">Articles de la rubrique</h2>
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Filtrer par type de contenu"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedKind === 'all'}
              onClick={() => setSelectedKind('all')}
              className={`px-3 py-1.5 text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                selectedKind === 'all'
                  ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                  : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
              }`}
            >
              Tous
            </button>
            {ALL_KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                role="tab"
                aria-selected={selectedKind === kind}
                onClick={() => setSelectedKind(kind)}
                className={`px-3 py-1.5 text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedKind === kind
                    ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                    : 'border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B]'
                }`}
              >
                {fr.epistemicLabels[kind].short}
              </button>
            ))}
          </div>
        </div>

        {articles.length === 0 ? (
          <div className="py-12 border border-[#E8DCC4] bg-[#F2EBD9]/45 px-6 text-center space-y-3">
            <p className="font-serif text-[22px] text-[#1F3D2B]">
              Aucun article publié ne correspond à ce filtre dans cette rubrique.
            </p>
            <button
              type="button"
              onClick={() => setSelectedKind('all')}
              className="text-[13px] font-medium text-[#6B4A33] border-b border-[#B8963E] pb-0.5 cursor-pointer"
            >
              Réafficher tous les articles
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E8DCC4] border-t border-b border-[#E8DCC4]">
            {articles.map((article) => {
              const saved = bookmarks.includes(article.id);
              const target: AppRoute = { view: 'article', slug: article.slug };
              return (
                <article
                  key={article.id}
                  className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                >
                  <div className="md:col-span-4 space-y-1.5">
                    <a
                      href={routeToPath(target)}
                      onClick={(e) => handleLink(e, target)}
                      className="aspect-[4/3] block overflow-hidden bg-[#E8DCC4]/40 group"
                    >
                      <ResilientImage
                        src={imageOverrides[article.id] || article.image}
                        alt={article.imageAlt}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        fallbackTitle={article.title}
                      />
                    </a>
                    {article.isAiGenerated && !imageOverrides[article.id] && (
                      <p className="text-[11px] text-[#4A544C] italic">
                        {fr.disclaimers.aiImageCredit}
                      </p>
                    )}
                  </div>
                  <div className="md:col-span-8 space-y-3.5">
                    <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-[#4A544C]">
                      <span>{formatFrenchDate(article.publishedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{article.readingMinutes} min de lecture</span>
                      {article.isExample && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7F631F] font-medium">
                            {fr.disclaimers.exampleBadge}
                          </span>
                        </>
                      )}
                    </div>

                    <a
                      href={routeToPath(target)}
                      onClick={(e) => handleLink(e, target)}
                      className="text-left group block"
                    >
                      <h3 className="font-serif text-[28px] leading-snug text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                        {article.title}
                      </h3>
                    </a>

                    <p className="text-[15px] text-[#4A544C] leading-[1.7]">
                      {article.introduction}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {article.tags.map((t) => (
                        <EpistemicTag key={t} kind={t} compact />
                      ))}
                    </div>

                    <div className="pt-2 flex items-center gap-6">
                      <a
                        href={routeToPath(target)}
                        onClick={(e) => handleLink(e, target)}
                        className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-0.5 hover:text-[#6B4A33]"
                      >
                        <span>Lire</span>
                        <ArrowRight className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(article.id)}
                        className="inline-flex items-center gap-1.5 text-[13px] text-[#4A544C] hover:text-[#1F3D2B] cursor-pointer"
                      >
                        <Bookmark className="w-4 h-4" fill={saved ? '#1F3D2B' : 'none'} />
                        <span>{saved ? 'Enregistré' : 'Ajouter aux favoris'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Catalogue Bibliothèque */}
      {rubrique.slug === 'bibliotheque' && (
        <section className="space-y-6 pt-4">
          <div className="space-y-1.5">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
              Sélection documentaire
            </p>
            <h2 className="font-serif text-[30px] text-[#1F3D2B]">
              Ouvrages et sources vérifiées
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {LIBRARY_SLOTS.map((slot) => (
              <div
                key={slot.id}
                className="p-6 border border-[#E8DCC4] bg-[#F2EBD9]/40 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-[12px] text-[#6B4A33] font-medium">{slot.category}</p>
                  <h3 className="font-serif text-[23px] text-[#1F3D2B] leading-snug">
                    {slot.title}
                  </h3>
                  <p className="text-[14px] text-[#4A544C] leading-relaxed">{slot.description}</p>
                </div>
                <p className="text-[12px] text-[#7F631F] pt-3 border-t border-[#E8DCC4]">
                  {slot.statusNote}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
