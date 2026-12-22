import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { AUDIO_SUBCATEGORIES, RUBRIQUES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AppRoute, Article } from '../types/editorial';
import { normalizeForSearch, routeToPath } from '../utils/routes';
import { EpistemicTag } from './EpistemicTag';

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
  articles: Article[];
}

export const SearchOverlay: React.FC<SearchOverlayProps> = ({
  open,
  onClose,
  onNavigate,
  articles: sourceArticles,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
    setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const normalized = normalizeForSearch(query);

  const results = useMemo(() => {
    if (!normalized) {
      return {
        articles: sourceArticles.slice(0, 3),
        rubriques: RUBRIQUES,
        audio: AUDIO_SUBCATEGORIES.slice(0, 2),
      };
    }

    const articles = sourceArticles.filter((a) => {
      const haystack = normalizeForSearch(
        [
          a.title,
          a.subtitle,
          a.introduction,
          a.keywords.join(' '),
          a.tags.map((t) => fr.epistemicLabels[t].label).join(' '),
          a.sections.map((s) => `${s.heading} ${s.paragraphs.join(' ')}`).join(' '),
        ].join(' ')
      );
      return haystack.includes(normalized);
    });

    const rubriques = RUBRIQUES.filter((r) =>
      normalizeForSearch(`${r.title} ${r.subtitle} ${r.description} ${r.themes.join(' ')}`).includes(
        normalized
      )
    );

    const audio = AUDIO_SUBCATEGORIES.filter((s) =>
      normalizeForSearch(`${s.title} ${s.description}`).includes(normalized)
    );

    return { articles, rubriques, audio };
  }, [normalized, sourceArticles]);

  if (!open) return null;

  const totalMatches =
    results.articles.length + results.rubriques.length + results.audio.length;

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onClose();
    onNavigate(target);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#152A1D]/70 flex items-start justify-center p-4 sm:pt-20 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche dans Les Enseignantes Silencieuses"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-[#FAF7F0] border border-[#E8DCC4] shadow-xl">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#E8DCC4]">
          <Search className="w-5 h-5 text-[#1F3D2B] shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={fr.nav.searchPlaceholder}
            className="w-full bg-transparent text-[16px] text-[#1C241E] placeholder:text-[#4A544C]/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche"
            className="p-2 text-[#4A544C] hover:text-[#1F3D2B] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-5 sm:p-6 max-h-[70vh] overflow-y-auto space-y-7">
          {normalized && totalMatches === 0 ? (
            <p className="text-[15px] text-[#4A544C] py-6 text-center">
              Aucun résultat pour « {query} ». Essayez un mot comme <em>baobab</em>,{' '}
              <em>moringa</em>, <em>rosee</em> ou <em>philosophie</em>.
            </p>
          ) : (
            <>
              {results.articles.length > 0 && (
                <section>
                  <h3 className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#6B4A33] mb-3">
                    {normalized ? `Articles (${results.articles.length})` : 'Articles récents'}
                  </h3>
                  <div className="divide-y divide-[#E8DCC4]">
                    {results.articles.map((article) => {
                      const target: AppRoute = { view: 'article', slug: article.slug };
                      return (
                        <a
                          key={article.id}
                          href={routeToPath(target)}
                          onClick={(e) => handleLink(e, target)}
                          className="w-full py-3.5 text-left group flex items-start justify-between gap-4"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#4A544C]">
                              <EpistemicTag kind={article.primaryTag} compact />
                              {article.isExample && <span>· Exemple</span>}
                            </div>
                            <p className="font-serif text-[20px] leading-snug text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                              {article.title}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#B8963E] mt-2 shrink-0 transition-transform group-hover:translate-x-1" />
                        </a>
                      );
                    })}
                  </div>
                </section>
              )}

              {results.rubriques.length > 0 && (
                <section>
                  <h3 className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#6B4A33] mb-3">
                    Rubriques
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {results.rubriques.map((rub) => {
                      const target: AppRoute = { view: 'rubrique', slug: rub.slug };
                      return (
                        <a
                          key={rub.slug}
                          href={routeToPath(target)}
                          onClick={(e) => handleLink(e, target)}
                          className="px-3.5 py-3 border border-[#E8DCC4] hover:border-[#1F3D2B]/45 bg-[#FAF7F0] text-left transition-colors"
                        >
                          <p className="font-serif text-[18px] text-[#1F3D2B]">
                            {rub.number}. {rub.title}
                          </p>
                          <p className="text-[12px] text-[#4A544C] line-clamp-1 mt-0.5">
                            {rub.subtitle}
                          </p>
                        </a>
                      );
                    })}
                  </div>
                </section>
              )}

              {results.audio.length > 0 && (
                <section>
                  <h3 className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[#6B4A33] mb-3">
                    La Voix des Enseignantes Silencieuses
                  </h3>
                  <div className="divide-y divide-[#E8DCC4]">
                    {results.audio.map((sub) => (
                      <a
                        key={sub.slug}
                        href="/audio"
                        onClick={(e) => handleLink(e, { view: 'audio' })}
                        className="w-full py-2.5 text-left flex items-center justify-between gap-4 hover:text-[#1F3D2B]"
                      >
                        <span className="font-serif text-[18px] text-[#1F3D2B]">{sub.title}</span>
                        <span className="text-[12px] text-[#7F631F] whitespace-nowrap">
                          Espace audio
                        </span>
                      </a>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
