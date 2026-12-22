import React from 'react';
import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';
import { RUBRIQUES } from '../data/editorialContent';
import type { AppRoute, Article } from '../types/editorial';
import { routeToPath } from '../utils/routes';
import { formatFrenchDate } from '../utils/storage';
import { EpistemicTag } from '../components/EpistemicTag';

interface BookmarksViewProps {
  articles: Article[];
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  articles,
  bookmarks,
  onToggleBookmark,
  onNavigate,
}) => {
  const savedArticles = articles.filter((a) => bookmarks.includes(a.id));

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-10">
      <header className="space-y-3 pb-8 border-b border-[#E8DCC4]">
        <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          Bibliothèque personnelle
        </p>
        <h1 className="font-serif text-[38px] md:text-[48px] leading-tight text-[#1F3D2B]">
          Mes favoris
        </h1>
        <p className="text-[15px] text-[#4A544C] leading-relaxed">
          Vos articles enregistrés sont conservés localement dans ce navigateur. La synchronisation
          avec un compte lecteur sera bientôt disponible.
        </p>
      </header>

      {savedArticles.length === 0 ? (
        <div className="py-16 border border-[#E8DCC4] bg-[#F2EBD9]/40 text-center px-6 space-y-4">
          <Bookmark className="w-8 h-8 text-[#7F631F] mx-auto" strokeWidth={1.5} />
          <p className="font-serif text-[25px] text-[#1F3D2B]">
            Aucun article enregistré pour le moment
          </p>
          <p className="text-[14px] text-[#4A544C] max-w-md mx-auto">
            Cliquez sur « Favori » sur un article pour le retrouver ici lors de votre prochaine
            visite.
          </p>
          <a
            href="/"
            onClick={(e) => handleLink(e, { view: 'home' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1F3D2B] text-[#FAF7F0] text-[13px] font-medium hover:bg-[#152A1D] transition-colors"
          >
            <span>Découvrir les articles</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      ) : (
        <div className="divide-y divide-[#E8DCC4] border-b border-[#E8DCC4]">
          {savedArticles.map((article) => {
            const target: AppRoute = { view: 'article', slug: article.slug };
            return (
              <div
                key={article.id}
                className="py-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-[#4A544C]">
                    <span className="text-[#6B4A33] font-medium">
                      {RUBRIQUES.find((r) => r.slug === article.rubrique)?.title}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatFrenchDate(article.publishedAt)}</span>
                  </div>
                  <a
                    href={routeToPath(target)}
                    onClick={(e) => handleLink(e, target)}
                    className="text-left group block"
                  >
                    <h2 className="font-serif text-[26px] leading-snug text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                      {article.title}
                    </h2>
                  </a>
                  <EpistemicTag kind={article.primaryTag} compact />
                </div>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(article.id)}
                  className="inline-flex items-center gap-1.5 text-[12px] text-[#6B4A33] hover:text-[#1F3D2B] shrink-0 self-start pt-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Retirer</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
