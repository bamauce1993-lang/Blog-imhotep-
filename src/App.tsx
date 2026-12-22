import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { getDefaultSitePages, mergeSitePages } from './data/defaultSitePages';
import { EXAMPLE_ARTICLES, RUBRIQUES } from './data/editorialContent';
import { fr } from './i18n/fr';
import { fetchPublicBundle } from './lib/articlesService';
import type { AppRoute, Article, LocalAudioTrack } from './types/editorial';
import type { SitePagesContent } from './types/siteContent';
import { pathToRoute, routeToPath } from './utils/routes';
import { loadBookmarks, saveBookmarks } from './utils/storage';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SearchOverlay } from './components/SearchOverlay';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { HomeView } from './views/HomeView';
import { RubriquesIndexView } from './views/RubriquesIndexView';
import { RubriqueView } from './views/RubriqueView';
import { ArticleView } from './views/ArticleView';
import { AuthorView } from './views/AuthorView';
import { AudioPreviewView } from './views/AudioPreviewView';
import { CerclePreviewView } from './views/CerclePreviewView';
import { BookmarksView } from './views/BookmarksView';
import { CharterView } from './views/CharterView';
import { AdminView } from './views/AdminView';

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? pathToRoute(window.location.pathname) : { view: 'home' }
  );
  const [articles, setArticles] = useState<Article[]>(EXAMPLE_ARTICLES);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [sitePages, setSitePages] = useState<SitePagesContent>(() => getDefaultSitePages());
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(() => loadBookmarks());
  const [activeAudio, setActiveAudio] = useState<LocalAudioTrack | null>(null);
  const [imageOverrides, setImageOverrides] = useState<Record<string, string>>({});

  const reloadPublicData = useCallback(async () => {
    try {
      const bundle = await fetchPublicBundle();
      if (bundle) {
        if (bundle.articles.length > 0) {
          setArticles(bundle.articles);
        } else {
          setArticles(EXAMPLE_ARTICLES);
        }
        setSitePages(mergeSitePages(bundle.pages));
      } else {
        setArticles(EXAMPLE_ARTICLES);
      }
    } catch {
      setArticles(EXAMPLE_ARTICLES);
    } finally {
      setArticlesLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadPublicData();
  }, [reloadPublicData]);

  useEffect(() => {
    const onPopState = () => setRoute(pathToRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Mise à jour dynamique du titre et de la description (navigation client)
  useEffect(() => {
    let pageTitle = `${fr.site.name} — Maurice BATCHO`;
    let pageDesc =
      'Magazine numérique international et bibliothèque vivante du savoir, fondée par Maurice BATCHO. La nature enseigne. L’homme apprend à écouter.';

    if (route.view === 'rubriques') {
      pageTitle = `Rubriques — ${fr.site.name}`;
    } else if (route.view === 'rubrique') {
      const r = RUBRIQUES.find((x) => x.slug === route.slug);
      if (r) {
        pageTitle = `${r.title} — ${fr.site.name}`;
        pageDesc = r.description;
      }
    } else if (route.view === 'article') {
      const a = articles.find((x) => x.slug === route.slug);
      if (a) {
        pageTitle = `${a.title} — ${fr.site.name}`;
        pageDesc = a.subtitle;
      } else if (articlesLoading) {
        pageTitle = `Chargement… — ${fr.site.name}`;
      } else {
        pageTitle = `Article introuvable — ${fr.site.name}`;
      }
    } else if (route.view === 'auteur') {
      pageTitle = `À propos de Maurice BATCHO — ${fr.site.name}`;
    } else if (route.view === 'audio') {
      pageTitle = `${fr.audio.title} — ${fr.site.name}`;
    } else if (route.view === 'cercle') {
      pageTitle = `${fr.cercle.title} — ${fr.site.name}`;
    } else if (route.view === 'favoris') {
      pageTitle = `Mes favoris — ${fr.site.name}`;
    } else if (route.view === 'charte') {
      pageTitle = `Charte & confidentialité — ${fr.site.name}`;
    } else if (route.view === 'admin') {
      pageTitle = `Administration — ${fr.site.name}`;
    } else if (route.view === 'not-found') {
      pageTitle = `Page introuvable — ${fr.site.name}`;
    }

    document.title = pageTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', pageDesc);
  }, [route, articles, articlesLoading]);

  const navigate = (next: AppRoute) => {
    const targetPath = routeToPath(next);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleBookmark = (articleId: string) => {
    setBookmarks((prev) => {
      const exists = prev.includes(articleId);
      const updated = exists ? prev.filter((id) => id !== articleId) : [...prev, articleId];
      saveBookmarks(updated);
      return updated;
    });
  };

  const handleOverrideImage = (key: string, file: File) => {
    const url = URL.createObjectURL(file);
    setImageOverrides((prev) => {
      if (prev[key]) URL.revokeObjectURL(prev[key]);
      return { ...prev, [key]: url };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#1C241E]">
      <Header
        route={route}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
        bookmarkCount={bookmarks.length}
        hasActiveAudio={Boolean(activeAudio)}
      />

      <main className={`flex-1 ${activeAudio ? 'pb-20' : ''}`}>
        {route.view === 'home' && (
          <HomeView
            articles={articles}
            onNavigate={navigate}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
            sitePages={sitePages}
          />
        )}

        {route.view === 'rubriques' && (
          <RubriquesIndexView
            articles={articles}
            onNavigate={navigate}
            imageOverrides={imageOverrides}
            sitePages={sitePages}
          />
        )}

        {route.view === 'rubrique' && (
          <RubriqueView
            articles={articles}
            slug={route.slug}
            onNavigate={navigate}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
            sitePages={sitePages}
          />
        )}

        {route.view === 'article' && (
          <ArticleView
            articles={articles}
            loading={articlesLoading}
            slug={route.slug}
            onNavigate={navigate}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
          />
        )}

        {route.view === 'auteur' && (
          <AuthorView
            imageOverrides={imageOverrides}
            onOverrideImage={handleOverrideImage}
            content={sitePages.auteur}
            motto={sitePages.home.motto}
          />
        )}

        {route.view === 'audio' && (
          <AudioPreviewView
            activeTrack={activeAudio}
            onPlayLocalTrack={setActiveAudio}
            content={sitePages.audio}
          />
        )}

        {route.view === 'cercle' && (
          <CerclePreviewView onNavigate={navigate} content={sitePages.cercle} />
        )}

        {route.view === 'favoris' && (
          <BookmarksView
            articles={articles}
            bookmarks={bookmarks}
            onToggleBookmark={toggleBookmark}
            onNavigate={navigate}
          />
        )}

        {route.view === 'charte' && <CharterView content={sitePages.charte} />}

        {route.view === 'admin' && (
          <AdminView
            onNavigate={navigate}
            sitePages={sitePages}
            onDataChanged={() => {
              void reloadPublicData();
            }}
          />
        )}

        {route.view === 'not-found' && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 text-center space-y-6">
            <p className="text-[12px] tracking-[0.14em] uppercase text-[#6B4A33]">Erreur 404</p>
            <h1 className="font-serif text-[40px] sm:text-[48px] leading-tight text-[#1F3D2B]">
              Page introuvable
            </h1>
            <p className="text-[16px] text-[#4A544C] leading-relaxed">
              L’adresse demandée ne correspond à aucune page du magazine.
            </p>
            <div className="pt-2">
              <a
                href="/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigate({ view: 'home' });
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#1F3D2B] text-[#FAF7F0] text-[13px] font-medium hover:bg-[#152A1D] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Retour à l’accueil</span>
              </a>
            </div>
          </div>
        )}
      </main>

      <Footer
        onNavigate={navigate}
        bookmarkCount={bookmarks.length}
        footerText={sitePages.footer}
      />

      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
        articles={articles}
      />

      <AudioPlayerBar track={activeAudio} onClose={() => setActiveAudio(null)} />
    </div>
  );
}
