import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ImagePlus,
  Link2,
  Printer,
  Share2,
} from 'lucide-react';
import { RUBRIQUES } from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AppRoute, Article } from '../types/editorial';
import { routeToPath } from '../utils/routes';
import { formatFrenchDate } from '../utils/storage';
import { EpistemicTag } from '../components/EpistemicTag';
import { BaobabAdaptationDiagram, LeafVenationDiagram } from '../components/Icons';
import { ResilientImage } from '../components/ResilientImage';
import { RichTextParagraph } from '../components/RichTextContent';
import { ArticleComments } from '../components/ArticleComments';

interface ArticleViewProps {
  articles: Article[];
  loading?: boolean;
  slug: string;
  onNavigate: (route: AppRoute) => void;
  bookmarks: string[];
  onToggleBookmark: (id: string) => void;
  imageOverrides: Record<string, string>;
  onOverrideImage: (key: string, file: File) => void;
}

export const ArticleView: React.FC<ArticleViewProps> = ({
  articles,
  loading = false,
  slug,
  onNavigate,
  bookmarks,
  onToggleBookmark,
  imageOverrides,
  onOverrideImage,
}) => {
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  const article = articles.find((a) => a.slug === slug);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [slug]);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  if (!article && loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 text-center space-y-4">
        <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
          {fr.site.name}
        </p>
        <p className="font-serif text-[30px] sm:text-[36px] text-[#1F3D2B]">
          Chargement…
        </p>
        <p className="text-[14px] text-[#4A544C]">
          Ouverture de l’article en cours.
        </p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 text-center space-y-6">
        <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">Erreur 404</p>
        <h1 className="font-serif text-[40px] sm:text-[48px] leading-tight text-[#1F3D2B]">
          Article introuvable
        </h1>
        <p className="text-[16px] text-[#4A544C] leading-relaxed max-w-lg mx-auto">
          L’article que vous recherchez n’existe pas ou son adresse a été modifiée.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-4">
          <a
            href="/"
            onClick={(e) => handleLink(e, { view: 'home' })}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#1F3D2B] text-[#FAF7F0] text-[13px] font-medium hover:bg-[#152A1D] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour à l’accueil</span>
          </a>
          <a
            href="/rubriques"
            onClick={(e) => handleLink(e, { view: 'rubriques' })}
            className="inline-flex items-center gap-2 px-6 py-3 border border-[#1F3D2B]/30 text-[#1F3D2B] text-[13px] font-medium hover:border-[#1F3D2B] transition-colors"
          >
            <span>Parcourir les rubriques</span>
          </a>
        </div>
      </div>
    );
  }

  const rubrique = RUBRIQUES.find((r) => r.slug === article.rubrique);
  const related = articles.filter((a) => a.id !== article.id).slice(0, 2);
  const saved = bookmarks.includes(article.id);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const shareText = `${article.title} — ${fr.site.name}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${currentUrl}`)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`;
  const xShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(currentUrl)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="relative">
      {/* Barre fine de progression de lecture */}
      <div
        className="fixed top-16 md:top-[72px] left-0 right-0 h-[2px] z-30 bg-transparent no-print"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#B8963E] transition-[width] duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 md:pt-14 pb-12">
        {/* Fil de retour */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 no-print">
          <a
            href={rubrique ? routeToPath({ view: 'rubrique', slug: rubrique.slug }) : '/rubriques'}
            onClick={(e) =>
              handleLink(
                e,
                rubrique ? { view: 'rubrique', slug: rubrique.slug } : { view: 'rubriques' }
              )
            }
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[#6B4A33] hover:text-[#1F3D2B]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{rubrique ? rubrique.title : 'Rubriques'}</span>
          </a>

          {article.isExample && (
            <span className="text-[12px] text-[#7F631F] font-medium border border-[#B8963E]/50 px-2.5 py-1">
              {fr.disclaimers.exampleBadge}
            </span>
          )}
        </div>

        {/* En-tête de l'article (visible à l'impression !) */}
        <header className="space-y-6 pb-8 border-b border-[#E8DCC4]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[#4A544C]">
            <span className="text-[#6B4A33] font-medium">{rubrique?.title}</span>
            <span aria-hidden="true">·</span>
            <span>{article.author}</span>
            <span aria-hidden="true">·</span>
            <span>{formatFrenchDate(article.publishedAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.readingMinutes} min de lecture</span>
          </div>

          <h1 className="font-serif text-[36px] sm:text-[46px] md:text-[54px] leading-[1.08] text-[#1F3D2B]">
            {article.title}
          </h1>

          <p className="font-serif italic text-[20px] sm:text-[23px] leading-snug text-[#6B4A33] max-w-3xl">
            {article.subtitle}
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {article.tags.map((kind) => (
              <EpistemicTag key={kind} kind={kind} />
            ))}
          </div>

          {/* Actions de lecture */}
          <div className="pt-4 flex flex-wrap items-center gap-3 no-print">
            <button
              type="button"
              onClick={() => onToggleBookmark(article.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium border transition-colors cursor-pointer ${
                saved
                  ? 'bg-[#1F3D2B] text-[#FAF7F0] border-[#1F3D2B]'
                  : 'border-[#1F3D2B]/30 text-[#1F3D2B] hover:border-[#1F3D2B]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
              <span>{saved ? 'Enregistré dans les favoris' : 'Ajouter aux favoris'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium border border-[#E8DCC4] text-[#4A544C] hover:border-[#1F3D2B]/45 hover:text-[#1F3D2B] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimer</span>
            </button>

            <div className="flex items-center gap-2 sm:ml-auto flex-wrap">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] text-[#4A544C] mr-1">
                <Share2 className="w-3.5 h-3.5" />
                Partager :
              </span>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 text-[12px] font-medium border border-[#E8DCC4] text-[#1F3D2B] hover:border-[#1F3D2B] transition-colors"
              >
                WhatsApp
              </a>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 text-[12px] font-medium border border-[#E8DCC4] text-[#1F3D2B] hover:border-[#1F3D2B] transition-colors"
              >
                Facebook
              </a>
              <a
                href={xShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 text-[12px] font-medium border border-[#E8DCC4] text-[#1F3D2B] hover:border-[#1F3D2B] transition-colors"
              >
                X
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium border border-[#E8DCC4] text-[#1F3D2B] hover:border-[#1F3D2B] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copié' : 'Lien'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Image principale */}
        <figure className="my-10 space-y-2.5">
          <div className="relative aspect-[16/9] overflow-hidden bg-[#E8DCC4]/40">
            <ResilientImage
              src={imageOverrides[article.id] || article.image}
              alt={article.imageAlt}
              className="w-full h-full object-cover"
              fallbackTitle={article.title}
              priority
            />
            {import.meta.env.DEV && (
              <label
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#152A1D]/90 hover:bg-[#152A1D] text-[#FAF7F0] text-[12px] cursor-pointer no-print"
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
                    if (file) onOverrideImage(article.id, file);
                  }}
                />
              </label>
            )}
          </div>
          <figcaption className="font-serif italic text-[14px] text-[#4A544C]">
            {article.isAiGenerated && !imageOverrides[article.id]
              ? `${fr.disclaimers.aiImageCredit} — ${article.imageAlt}.`
              : article.imageAlt}
          </figcaption>
        </figure>

        {/* Corps éditorial */}
        <div className="max-w-[68ch] mx-auto space-y-10">
          <p className="editorial-dropcap text-[17px] leading-[1.82] text-[#1C241E]">
            {article.introduction}
          </p>

          {article.hasMedicinalContext && (
            <aside className="p-5 border border-[#6B4A33]/35 bg-[#F2EBD9]/55 space-y-1.5">
              <p className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#6B4A33]">
                {fr.disclaimers.medicalTitle}
              </p>
              <p className="text-[14px] text-[#1C241E] leading-relaxed">
                {fr.disclaimers.medicalBody}
              </p>
            </aside>
          )}

          {article.sections.map((section, idx) => (
            <section key={idx} className="space-y-5">
              <div className="space-y-2.5 pt-2">
                {section.epistemicTag && <EpistemicTag kind={section.epistemicTag} />}
                <h2 className="font-serif text-[29px] sm:text-[33px] leading-snug text-[#1F3D2B]">
                  {section.heading}
                </h2>
              </div>

              {section.paragraphs.map((p, pIdx) => (
                <RichTextParagraph key={pIdx} text={p} />
              ))}

              {section.figure && (
                <figure className="my-8 space-y-2.5">
                  <div className="border border-[#E8DCC4] overflow-hidden bg-[#F2EBD9]">
                    {section.figure.type === 'baobab-diagram' && <BaobabAdaptationDiagram />}
                    {section.figure.type === 'leaf-venation-diagram' && <LeafVenationDiagram />}
                  </div>
                  <figcaption className="font-serif italic text-[14px] text-[#4A544C]">
                    {section.figure.caption}
                  </figcaption>
                </figure>
              )}

              {section.pullQuote && (
                <blockquote className="my-9 py-7 border-t border-b border-[#B8963E]/55 text-center">
                  <p className="font-serif italic text-[24px] sm:text-[28px] leading-[1.35] text-[#1F3D2B]">
                    « {section.pullQuote} »
                  </p>
                </blockquote>
              )}
            </section>
          ))}

          {/* Mots-clés */}
          <div className="pt-8 border-t border-[#E8DCC4] text-[13px] text-[#4A544C]">
            <strong className="text-[#1F3D2B] font-medium">Mots-clés :</strong>{' '}
            {article.keywords.join(' · ')}
          </div>

          {/* Références bibliographiques */}
          {article.references.length > 0 && (
            <section className="pt-8 border-t border-[#E8DCC4] space-y-4">
              <h2 className="font-serif text-[26px] text-[#1F3D2B]">
                Références bibliographiques et sources
              </h2>
              <ul className="space-y-3 text-[14px] text-[#4A544C]">
                {article.references.map((ref, rIdx) => (
                  <li key={rIdx} className="pb-3 border-b border-[#E8DCC4]/60 last:border-b-0">
                    <p className="font-medium text-[#1C241E]">
                      {rIdx + 1}.{' '}
                      {ref.url && /^https?:\/\//i.test(ref.url) ? (
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline decoration-[#B8963E] underline-offset-4 hover:text-[#6B4A33]"
                        >
                          {ref.label}
                        </a>
                      ) : (
                        ref.label
                      )}
                    </p>
                    <p className="text-[13px] text-[#6B4A33] mt-0.5">{ref.note}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* La Parole aux Lecteurs */}
          <ArticleComments
            articleId={article.id}
            articleSlug={article.slug}
            articleTitle={article.title}
          />
        </div>

        {/* Poursuivre la lecture */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E8DCC4] no-print">
            <h2 className="font-serif text-[28px] text-[#1F3D2B] mb-8">Poursuivre la lecture</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {related.map((item) => {
                const target: AppRoute = { view: 'article', slug: item.slug };
                return (
                  <a
                    key={item.id}
                    href={routeToPath(target)}
                    onClick={(e) => handleLink(e, target)}
                    className="text-left group space-y-2.5 block"
                  >
                    <p className="text-[12px] text-[#6B4A33]">
                      {RUBRIQUES.find((r) => r.slug === item.rubrique)?.title}
                      {item.isExample ? ' · Exemple' : ''}
                    </p>
                    <h3 className="font-serif text-[24px] leading-snug text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                      {item.title}
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#7F631F]">
                      <span>Lire</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </article>
  );
};
