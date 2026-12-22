import React from 'react';
import { ArrowRight } from 'lucide-react';
import { RUBRIQUES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AppRoute, Article } from '../types/editorial';
import type { SitePagesContent } from '../types/siteContent';
import { routeToPath } from '../utils/routes';
import { LibraryPlateGraphic } from '../components/Icons';
import { ResilientImage } from '../components/ResilientImage';

interface RubriquesIndexViewProps {
  articles: Article[];
  onNavigate: (route: AppRoute) => void;
  imageOverrides: Record<string, string>;
  sitePages?: SitePagesContent;
}

export const RubriquesIndexView: React.FC<RubriquesIndexViewProps> = ({
  articles,
  onNavigate,
  imageOverrides,
  sitePages,
}) => {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-14">
      <header className="max-w-3xl space-y-4 pb-8 border-b border-[#E8DCC4]">
        <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          Bibliothèque thématique
        </p>
        <h1 className="font-serif text-[38px] md:text-[52px] leading-[1.08] text-[#1F3D2B]">
          Les six rubriques
        </h1>
        <p className="text-[16px] text-[#4A544C] leading-[1.72]">
          Chaque rubrique rassemble des textes classés avec clarté entre observations scientifiques,
          savoirs traditionnels, réflexions philosophiques et approches contemplatives.
        </p>
      </header>

      <div className="divide-y divide-[#E8DCC4]">
        {RUBRIQUES.map((rub) => {
          const override = sitePages?.rubriques.find((r) => r.slug === rub.slug);
          const rubTitle = override?.title || rub.title;
          const rubDesc = override?.description || rub.description;
          const rubImg = imageOverrides[`rubrique-${rub.slug}`] || override?.image || rub.image;
          const rubImgAlt = override?.imageAlt || rub.imageAlt;
          const matching = articles.filter((a) => a.rubrique === rub.slug);
          const count = matching.length;
          const allExamples = count > 0 && matching.every((a) => a.isExample);
          const target: AppRoute = { view: 'rubrique', slug: rub.slug };
          const overridden = Boolean(
            imageOverrides[`rubrique-${rub.slug}`] || (override?.image && override.image !== rub.image)
          );
          return (
            <article
              key={rub.slug}
              className="py-10 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-5 space-y-1.5">
                <a
                  href={routeToPath(target)}
                  onClick={(e) => handleLink(e, target)}
                  className="aspect-[4/3] block overflow-hidden bg-[#E8DCC4]/40 group"
                >
                  {rub.isTypographicPlate && !override?.image ? (
                    <LibraryPlateGraphic className="transition-transform duration-500 group-hover:scale-[1.02]" />
                  ) : (
                    <ResilientImage
                      src={rubImg}
                      alt={rubImgAlt}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      fallbackTitle={rubTitle}
                    />
                  )}
                </a>
                {rub.isAiGenerated && !overridden && (
                  <p className="text-[11px] text-[#4A544C] italic">
                    {fr.disclaimers.aiImageCredit}
                  </p>
                )}
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-2 text-[12px] text-[#6B4A33]">
                  <span className="font-semibold tabular-nums text-[#7F631F]">{rub.number}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {count === 0
                      ? 'Aucun article publié'
                      : allExamples
                        ? `${count} ${count > 1 ? 'exemples publiés' : 'exemple publié'}`
                        : `${count} ${count > 1 ? 'articles publiés' : 'article publié'}`}
                  </span>
                </div>

                <h2 className="font-serif text-[30px] md:text-[36px] leading-tight text-[#1F3D2B]">
                  {rubTitle}
                </h2>
                <p className="text-[15px] text-[#4A544C] leading-[1.72] max-w-2xl">
                  {rubDesc}
                </p>

                <p className="text-[13px] text-[#6B4A33]">{rub.themes.join(' · ')}</p>

                <div className="pt-2">
                  <a
                    href={routeToPath(target)}
                    onClick={(e) => handleLink(e, target)}
                    className="inline-flex items-center gap-2.5 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33] transition-colors"
                  >
                    <span>Explorer la rubrique</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
