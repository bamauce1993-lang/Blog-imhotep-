import React, { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, Bookmark, Headphones, ImagePlus, Mail, Pause, Play, RotateCcw } from 'lucide-react';
import {
  AUDIO_SUBCATEGORIES,
  HERO_IMAGE,
  RUBRIQUES,
} from '../data/editorialContent';
import { fr } from '../i18n/fr';
import type { AppRoute, Article } from '../types/editorial';
import type { SitePagesContent } from '../types/siteContent';
import { routeToPath } from '../utils/routes';
import { formatFrenchDate } from '../utils/storage';
import { EpistemicTag } from '../components/EpistemicTag';
import { LibraryPlateGraphic } from '../components/Icons';
import { ResilientImage } from '../components/ResilientImage';

const BaobabSeedScene = React.lazy(() => import('../components/BaobabSeedScene'));

interface NetworkInformationLike {
  saveData?: boolean;
}

interface HomeViewProps {
  articles: Article[];
  onNavigate: (route: AppRoute) => void;
  bookmarks: string[];
  onToggleBookmark: (articleId: string) => void;
  imageOverrides: Record<string, string>;
  onOverrideImage: (key: string, file: File) => void;
  sitePages?: SitePagesContent;
}

export const HomeView: React.FC<HomeViewProps> = ({
  articles,
  onNavigate,
  bookmarks,
  onToggleBookmark,
  imageOverrides,
  onOverrideImage,
  sitePages,
}) => {
  const leadArticle = articles[0];
  const secondaryArticles = articles.slice(1, 3);
  const archiveArticles = articles.slice(3);
  const hasAnyExample = articles.some((a) => a.isExample);
  const heroSrc = imageOverrides['hero'] || sitePages?.home.heroImage || HERO_IMAGE;
  const heroAlt =
    sitePages?.home.heroImageAlt ||
    'Baobab africain solitaire dans la savane sahélienne au lever du jour';

  const heroRef = useRef<HTMLElement>(null);
  const [sceneAllowed, setSceneAllowed] = useState(false);
  const [blockedByPrefs, setBlockedByPrefs] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [sceneRequested, setSceneRequested] = useState(false);
  const [sceneVisible, setSceneVisible] = useState(true);
  const [scenePaused, setScenePaused] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);

  // Vérifie les préférences de mouvement, le mode économie de données et charge la 3D après le texte
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const navConn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    const saveData = Boolean(navConn?.saveData);

    if (reducedMotion || saveData) {
      setBlockedByPrefs(true);
      setSceneAllowed(false);
      return;
    }

    setBlockedByPrefs(false);
    setSceneAllowed(true);
    const schedule = () => setSceneRequested(true);
    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(schedule, { timeout: 600 });
      return () => {
        if (typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleId);
        }
      };
    }
    const timer = globalThis.setTimeout(schedule, 300);
    return () => globalThis.clearTimeout(timer);
  }, []);

  // Met l'animation en veille lorsque la bannière quitte l'écran
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        setSceneVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: AppRoute) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(target);
  };

  const scrollToExplore = () => {
    const el = document.getElementById('explorer-enseignements');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const canShow3D = sceneAllowed && sceneRequested;

  return (
    <div>
      {/* Bannière héroïque avec texte immédiat + scène 3D contemplative chargée après le texte */}
      <section
        ref={heroRef}
        className="relative bg-[#152A1D] overflow-hidden"
      >
        {/* Photographie de fond fixe (visible immédiatement et en solution de repli 3D) */}
        <div className="absolute inset-0">
          <ResilientImage
            src={heroSrc}
            alt={heroAlt}
            className="w-full h-full object-cover object-center opacity-50"
            fallbackTitle={fr.site.name}
            priority
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#152A1D]/92 via-[#152A1D]/78 to-[#1F3D2B]/72"
            aria-hidden="true"
          />
        </div>

        {/* Bouton de remplacement d'image visible uniquement en mode développement */}
        {import.meta.env.DEV && (
          <label
            className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex items-center gap-2 px-3 py-2 bg-[#152A1D]/90 hover:bg-[#152A1D] text-[#FAF7F0] text-[12px] border border-[#FAF7F0]/25 transition-colors cursor-pointer"
            title="Mode développement : tester une image locale"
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
        )}

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Colonne éditoriale prioritaire (jamais masquée par la 3D) */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-[12px] sm:text-[13px] tracking-[0.16em] uppercase text-[#E8DCC4]">
              {sitePages?.home.founderCredit || fr.site.founderCredit}
            </p>

            <h1 className="font-serif font-medium text-[#FAF7F0] text-[clamp(2.2rem,4.6vw,4rem)] leading-[1.08] tracking-[-0.01em]">
              {sitePages?.home.motto || fr.site.motto}
            </h1>

            <p className="text-[15px] sm:text-[16px] text-[#FAF7F0]/92 leading-[1.74] max-w-2xl">
              {sitePages?.home.homeIntro || fr.site.homeIntro}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToExplore}
                className="inline-flex items-center gap-3 px-6 py-3.5 bg-[#D6B866] hover:bg-[#E8DCC4] text-[#152A1D] text-[13px] font-semibold tracking-[0.09em] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{sitePages?.home.primaryCta || fr.site.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="/audio"
                onClick={(e) => handleLink(e, { view: 'audio' })}
                className="inline-flex items-center gap-2.5 px-5 py-3.5 border border-[#FAF7F0]/40 hover:border-[#FAF7F0] text-[#FAF7F0] text-[13px] font-medium transition-colors whitespace-nowrap"
              >
                <Headphones className="w-4 h-4 text-[#D6B866]" />
                <span>Écouter la voix de l’auteur</span>
              </a>
            </div>

            {!imageOverrides['hero'] && (
              <p className="text-[11px] text-[#E8DCC4]/75 pt-1">
                {fr.disclaimers.aiImageCredit} (photographie de fond)
              </p>
            )}
          </div>

          {/* Colonne dédiée à la scène 3D contemplative (en haut sur mobile, 230px) */}
          <div className="order-first lg:order-none lg:col-span-5 flex flex-col items-center gap-3">
            <div className="relative w-full max-w-[440px] lg:max-w-none h-[230px] sm:h-[320px] lg:h-[400px] border border-[#E8DCC4]/20 bg-[#152A1D]/55 overflow-hidden">
              {!sceneReady && (
                <div className="absolute inset-0">
                  <ResilientImage
                    src={heroSrc}
                    alt="Baobab africain au lever du jour"
                    className="w-full h-full object-cover opacity-85"
                    fallbackTitle={fr.site.name}
                    priority
                  />
                </div>
              )}

              {canShow3D && (
                <Suspense fallback={null}>
                  <div
                    className={`absolute inset-0 transition-opacity duration-700 ${
                      sceneReady ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <BaobabSeedScene
                      paused={scenePaused}
                      replayNonce={replayNonce}
                      active={sceneVisible}
                      onWebGLUnavailable={() => {
                        setWebglFailed(true);
                        setSceneAllowed(false);
                      }}
                      onFirstFrame={() => setSceneReady(true)}
                    />
                  </div>
                </Suspense>
              )}
            </div>

            {canShow3D && sceneReady ? (
              <div className="flex items-center gap-3 text-[12px] text-[#E8DCC4]">
                <button
                  type="button"
                  onClick={() => setScenePaused((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E8DCC4]/30 hover:border-[#D6B866] text-[#FAF7F0] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {scenePaused ? (
                    <>
                      <Play className="w-3.5 h-3.5 text-[#D6B866]" />
                      <span>Reprendre</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5 text-[#D6B866]" />
                      <span>Mettre en pause</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScenePaused(false);
                    setReplayNonce((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E8DCC4]/20 hover:border-[#E8DCC4]/50 text-[#E8DCC4] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Revoir la germination</span>
                </button>
              </div>
            ) : blockedByPrefs && !sceneAllowed && !webglFailed ? (
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setBlockedByPrefs(false);
                    setSceneAllowed(true);
                    setSceneRequested(true);
                    setScenePaused(false);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-[#D6B866]/65 hover:border-[#D6B866] bg-[#152A1D]/80 text-[#FAF7F0] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 text-[#D6B866]" />
                  <span>Lancer l&apos;animation 3D</span>
                </button>
                <p className="text-[11px] text-[#E8DCC4]/75 text-center">
                  {fr.disclaimers.aiImageCredit}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-[#E8DCC4]/75 text-center">
                {fr.disclaimers.aiImageCredit}
              </p>
            )}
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
          {hasAnyExample && (
            <p className="text-[13px] text-[#4A544C] max-w-sm">
              Certains textes présentés ici sont des <strong>exemples</strong> destinés à être
              remplacés par les prochaines publications de l’auteur.
            </p>
          )}
        </div>

        {!leadArticle ? (
          <div className="py-16 border-b border-[#E8DCC4] text-center space-y-2">
            <p className="font-serif text-[26px] text-[#1F3D2B]">
              De nouveaux enseignements arrivent bientôt.
            </p>
            <p className="text-[14px] text-[#4A544C]">
              Aucun article n’est actuellement publié.
            </p>
          </div>
        ) : (
          <>
            {/* Niveau 1 : Article principal à la une */}
            <article className="py-10 border-b border-[#E8DCC4] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col gap-2">
                <a
                  href={routeToPath({ view: 'article', slug: leadArticle.slug })}
                  onClick={(e) => handleLink(e, { view: 'article', slug: leadArticle.slug })}
                  className="aspect-[16/10] lg:flex-1 lg:min-h-[360px] overflow-hidden bg-[#E8DCC4]/40 block group"
                >
                  <ResilientImage
                    src={imageOverrides[leadArticle.id] || leadArticle.image}
                    alt={leadArticle.imageAlt}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    fallbackTitle={leadArticle.title}
                  />
                </a>
                {leadArticle.isAiGenerated && !imageOverrides[leadArticle.id] && (
                  <p className="text-[11px] text-[#4A544C] italic">{fr.disclaimers.aiImageCredit}</p>
                )}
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
                  {leadArticle.isExample && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#7F631F] font-medium">Exemple</span>
                    </>
                  )}
                </div>

                <a
                  href={routeToPath({ view: 'article', slug: leadArticle.slug })}
                  onClick={(e) => handleLink(e, { view: 'article', slug: leadArticle.slug })}
                  className="text-left group block"
                >
                  <h3 className="font-serif text-[30px] sm:text-[36px] leading-[1.14] text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                    {leadArticle.title}
                  </h3>
                </a>

                <p className="text-[15px] text-[#4A544C] leading-[1.72]">{leadArticle.introduction}</p>

                <div className="flex flex-wrap gap-2">
                  {leadArticle.tags.map((tag) => (
                    <EpistemicTag key={tag} kind={tag} compact />
                  ))}
                </div>

                <div className="pt-2 flex items-center gap-5">
                  <a
                    href={routeToPath({ view: 'article', slug: leadArticle.slug })}
                    onClick={(e) => handleLink(e, { view: 'article', slug: leadArticle.slug })}
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33] transition-colors"
                  >
                    <span>Lire l’article</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>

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
            {secondaryArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 py-10 border-b border-[#E8DCC4]">
                {secondaryArticles.map((article) => {
                  const rub = RUBRIQUES.find((r) => r.slug === article.rubrique);
                  const saved = bookmarks.includes(article.id);
                  const target: AppRoute = { view: 'article', slug: article.slug };
                  return (
                    <article key={article.id} className="flex flex-col space-y-4">
                      <div className="space-y-1.5">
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

                      <div className="flex flex-wrap items-center gap-x-2 text-[12px] text-[#4A544C]">
                        <span className="text-[#6B4A33] font-medium">{rub?.title}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatFrenchDate(article.publishedAt)}</span>
                        {article.isExample && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#7F631F] font-medium">Exemple</span>
                          </>
                        )}
                      </div>

                      <a
                        href={routeToPath(target)}
                        onClick={(e) => handleLink(e, target)}
                        className="text-left group block"
                      >
                        <h3 className="font-serif text-[26px] leading-[1.2] text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                          {article.title}
                        </h3>
                      </a>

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
            )}

            {/* Niveau 3 : Lignes d’archives compactes */}
            {archiveArticles.length > 0 && (
              <div className="divide-y divide-[#E8DCC4]">
                {archiveArticles.map((article) => {
                  const rub = RUBRIQUES.find((r) => r.slug === article.rubrique);
                  const target: AppRoute = { view: 'article', slug: article.slug };
                  return (
                    <a
                      key={article.id}
                      href={routeToPath(target)}
                      onClick={(e) => handleLink(e, target)}
                      className="w-full py-6 text-left grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline group"
                    >
                      <div className="md:col-span-3 flex items-center gap-2 text-[12px] text-[#6B4A33]">
                        <span className="font-medium">{rub?.title}</span>
                        {article.isExample && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#7F631F]">Exemple</span>
                          </>
                        )}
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
                    </a>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* La Voix des Enseignantes Silencieuses */}
      <section className="mt-16 md:mt-24 bg-[#1F3D2B] text-[#FAF7F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#D6B866]">
              Espace audio de l’auteur
            </p>
            <h2 className="font-serif text-[34px] md:text-[42px] leading-[1.12] text-[#FAF7F0]">
              {sitePages?.home.audioSectionTitle || fr.audio.title}
            </h2>
            <p className="text-[15px] text-[#E8DCC4]/90 leading-[1.72]">
              {sitePages?.home.audioSectionIntro ||
                'Pensées du jour, minutes botaniques, méditations et carnets vocaux enregistrés exclusivement par Maurice BATCHO. La lecture continue pendant votre navigation sur le magazine.'}
            </p>
            <div className="pt-2">
              <a
                href="/audio"
                onClick={(e) => handleLink(e, { view: 'audio' })}
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#FAF7F0] text-[#1F3D2B] hover:bg-[#E8DCC4] text-[13px] font-semibold transition-colors"
              >
                <Headphones className="w-4 h-4" />
                <span>Ouvrir l’espace audio</span>
              </a>
            </div>
            <p className="text-[12px] text-[#E8DCC4]/75 leading-relaxed">{fr.audio.comingSoon}</p>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#E8DCC4]/20 border-t border-b border-[#E8DCC4]/20">
            {AUDIO_SUBCATEGORIES.map((sub) => (
              <a
                key={sub.slug}
                href="/audio"
                onClick={(e) => handleLink(e, { view: 'audio' })}
                className="w-full py-5 text-left grid grid-cols-12 gap-4 items-baseline group"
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
              </a>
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
          <a
            href="/rubriques"
            onClick={(e) => handleLink(e, { view: 'rubriques' })}
            className="inline-flex items-center gap-2 text-[14px] font-medium text-[#1F3D2B] hover:text-[#6B4A33] whitespace-nowrap"
          >
            <span>Voir toutes les rubriques</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 pt-10">
          {RUBRIQUES.map((rub) => {
            const override = sitePages?.rubriques.find((r) => r.slug === rub.slug);
            const rubTitle = override?.title || rub.title;
            const rubSubtitle = override?.subtitle || rub.subtitle;
            const rubImg = imageOverrides[`rubrique-${rub.slug}`] || override?.image || rub.image;
            const rubImgAlt = override?.imageAlt || rub.imageAlt;
            const target: AppRoute = { view: 'rubrique', slug: rub.slug };
            const overridden = Boolean(
              imageOverrides[`rubrique-${rub.slug}`] || (override?.image && override.image !== rub.image)
            );
            return (
              <a
                key={rub.slug}
                href={routeToPath(target)}
                onClick={(e) => handleLink(e, target)}
                className="text-left group flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#E8DCC4]/40 mb-2">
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
                </div>
                {rub.isAiGenerated && !overridden && (
                  <p className="text-[11px] text-[#4A544C] italic mb-3">
                    {fr.disclaimers.aiImageCredit}
                  </p>
                )}
                {!rub.isAiGenerated && <div className="mb-3" />}

                <div className="flex items-baseline gap-2.5">
                  <span className="text-[12px] font-semibold tabular-nums text-[#7F631F]">
                    {rub.number}.
                  </span>
                  <h3 className="font-serif text-[25px] leading-snug text-[#1F3D2B] group-hover:text-[#6B4A33] transition-colors">
                    {rubTitle}
                  </h3>
                </div>
                <p className="mt-2 text-[14px] text-[#4A544C] leading-relaxed">{rubSubtitle}</p>
              </a>
            );
          })}
        </div>
      </section>

      {/* Communauté & Newsletter */}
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
                {sitePages?.home.cercleIntro ||
                  'Un espace calme et modéré où les lecteurs lancent des discussions, posent des questions et partagent leurs découvertes autour des plantes, de la science, de la philosophie et des savoirs africains.'}
              </p>
            </div>
            <div className="space-y-3 pt-2">
              <p className="text-[13px] text-[#6B4A33]">{fr.cercle.comingSoon}</p>
              <a
                href="/cercle"
                onClick={(e) => handleLink(e, { view: 'cercle' })}
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33]"
              >
                <span>Découvrir l’espace</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Restons à l'écoute de la nature */}
          <div className="py-12 lg:pl-12 border-t lg:border-t-0 border-[#E8DCC4] space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">
                Lettre éditoriale gratuite
              </p>
              <h2 className="font-serif text-[32px] leading-tight text-[#1F3D2B]">
                {sitePages?.home.newsletterTitle || fr.newsletter.title}
              </h2>
              <p className="text-[15px] text-[#4A544C] leading-[1.72]">
                {sitePages?.home.newsletterDescription || fr.newsletter.description}
              </p>
            </div>
            <div className="space-y-3 pt-2">
              <p className="text-[13px] text-[#6B4A33] inline-flex items-start gap-2">
                <Mail className="w-4 h-4 mt-0.5 shrink-0 text-[#7F631F]" />
                <span>{fr.newsletter.comingSoon}</span>
              </p>
              <div>
                <a
                  href="/charte"
                  onClick={(e) => handleLink(e, { view: 'charte' })}
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#1F3D2B] border-b border-[#B8963E] pb-1 hover:text-[#6B4A33]"
                >
                  <span>Consulter la charte éditoriale</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
